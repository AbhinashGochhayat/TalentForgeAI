from datetime import date, datetime
from io import BytesIO
from pathlib import Path
from typing import Literal, Optional
from uuid import uuid4
import json
import re

from docx import Document
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel, Field
from pypdf import PdfReader
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from auth import get_current_user
from database import engine


router = APIRouter(prefix="/applications", tags=["Applications"])

# Keep uploaded resumes in the backend folder, independent of the terminal's
# current working directory.
RESUME_DIR = Path(__file__).resolve().parent / "uploads" / "resumes"
RESUME_DIR.mkdir(parents=True, exist_ok=True)

MAX_RESUME_SIZE = 5 * 1024 * 1024  # 5 MB

SKILLS_DATABASE = [
    "python",
    "java",
    "javascript",
    "typescript",
    "react",
    "angular",
    "html",
    "css",
    "node.js",
    "express.js",
    "fastapi",
    "django",
    "flask",
    "spring boot",
    "sql",
    "mysql",
    "postgresql",
    "mongodb",
    "machine learning",
    "deep learning",
    "artificial intelligence",
    "natural language processing",
    "nlp",
    "pandas",
    "numpy",
    "scikit-learn",
    "tensorflow",
    "pytorch",
    "git",
    "github",
    "docker",
    "aws",
    "azure",
    "data analysis",
    "power bi",
    "tableau",
    "rest api",
]


class ApplicationCreate(BaseModel):
    job_id: int = Field(gt=0)
    cover_letter: Optional[str] = Field(default=None, max_length=5000)


class ApplicationStatusUpdate(BaseModel):
    status: Literal["under_review", "shortlisted", "rejected", "hired"]


def require_job_seeker(user: dict):
    if user.get("role") != "job_seeker":
        raise HTTPException(
            status_code=403,
            detail="Only job seekers can perform this action.",
        )


def require_recruiter(user: dict):
    if user.get("role") != "recruiter":
        raise HTTPException(
            status_code=403,
            detail="Only recruiters can perform this action.",
        )


def serialize_date(value):
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    return value


def extract_resume_text(contents: bytes, extension: str) -> str:
    """Extract text from a PDF or DOCX resume."""
    if extension == ".pdf":
        reader = PdfReader(BytesIO(contents))
        if reader.is_encrypted:
            try:
                reader.decrypt("")
            except Exception as exc:
                raise ValueError("The PDF is password-protected.") from exc

        return "\n".join(page.extract_text() or "" for page in reader.pages)

    if extension == ".docx":
        document = Document(BytesIO(contents))
        paragraphs = [paragraph.text for paragraph in document.paragraphs]

        # Include text in tables, which are common in resumes.
        for table in document.tables:
            for row in table.rows:
                paragraphs.append(" ".join(cell.text for cell in row.cells))

        return "\n".join(paragraphs)

    raise ValueError("Unsupported resume format.")


def detect_skills(resume_text: str) -> list[str]:
    """Find known skills using case-insensitive whole-word matching."""
    normalized_text = resume_text.lower()
    detected = []

    for skill in SKILLS_DATABASE:
        pattern = r"(?<![a-z0-9])" + re.escape(skill.lower()) + r"(?![a-z0-9])"
        if re.search(pattern, normalized_text):
            detected.append(skill)

    return detected


def parse_required_skills(raw_skills) -> list[str]:
    """Accept the required_skills column as JSON, comma-separated text, or a list."""
    if raw_skills is None:
        return []

    if isinstance(raw_skills, str):
        try:
            parsed = json.loads(raw_skills)
        except json.JSONDecodeError:
            parsed = [part.strip() for part in raw_skills.split(",")]
    else:
        parsed = raw_skills

    if not isinstance(parsed, list):
        parsed = [str(parsed)]

    # Remove duplicates while preserving the original display spelling.
    result = []
    seen = set()
    for item in parsed:
        skill = str(item).strip()
        key = skill.casefold()
        if skill and key not in seen:
            result.append(skill)
            seen.add(key)

    return result


def latest_resume_for_user(user_id: int) -> Path:
    """Return the newest supported resume belonging to this user only."""
    candidates = [
        path
        for path in RESUME_DIR.glob(f"{user_id}_*")
        if path.is_file() and path.suffix.lower() in {".pdf", ".docx"}
    ]

    if not candidates:
        raise HTTPException(
            status_code=404,
            detail="Please upload your resume before requesting a job match.",
        )

    return max(candidates, key=lambda path: path.stat().st_mtime)


# ---------------------------------------------------------------------------
# JOB SEEKER: Apply for a job
# ---------------------------------------------------------------------------

@router.post("/", status_code=201)
def apply_for_job(
    data: ApplicationCreate,
    user: dict = Depends(get_current_user),
):
    require_job_seeker(user)

    try:
        with engine.begin() as connection:
            job = connection.execute(
                text("SELECT id FROM jobs WHERE id = :job_id"),
                {"job_id": data.job_id},
            ).first()

            if not job:
                raise HTTPException(status_code=404, detail="Job not found.")

            result = connection.execute(
                text(
                    """
                    INSERT INTO applications
                        (user_id, job_id, cover_letter)
                    VALUES
                        (:user_id, :job_id, :cover_letter)
                    """
                ),
                {
                    "user_id": user["id"],
                    "job_id": data.job_id,
                    "cover_letter": data.cover_letter,
                },
            )
            application_id = result.lastrowid

        return {
            "message": "Application submitted successfully.",
            "application_id": application_id,
            "job_id": data.job_id,
            "status": "applied",
        }

    except IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="You have already applied for this job.",
        )


# ---------------------------------------------------------------------------
# JOB SEEKER: View own applications
# ---------------------------------------------------------------------------

@router.get("/")
def get_my_applications(user: dict = Depends(get_current_user)):
    require_job_seeker(user)

    with engine.connect() as connection:
        result = connection.execute(
            text(
                """
                SELECT
                    a.id AS application_id,
                    a.job_id,
                    j.title,
                    j.company,
                    j.location,
                    a.cover_letter,
                    a.status,
                    a.applied_at
                FROM applications a
                JOIN jobs j ON j.id = a.job_id
                WHERE a.user_id = :user_id
                ORDER BY a.applied_at DESC
                """
            ),
            {"user_id": user["id"]},
        )

        applications = []
        for row in result.mappings().all():
            item = dict(row)
            item["applied_at"] = serialize_date(item["applied_at"])
            applications.append(item)

    return applications


# ---------------------------------------------------------------------------
# RECRUITER: View jobs posted by this recruiter
# ---------------------------------------------------------------------------

@router.get("/recruiter/jobs")
def get_recruiter_jobs(user: dict = Depends(get_current_user)):
    require_recruiter(user)

    with engine.connect() as connection:
        result = connection.execute(
            text(
                """
                SELECT
                    j.id,
                    j.title,
                    j.company,
                    j.description,
                    j.required_skills,
                    j.location,
                    j.created_at,
                    COUNT(a.id) AS applicant_count
                FROM jobs j
                LEFT JOIN applications a ON a.job_id = j.id
                WHERE j.recruiter_id = :recruiter_id
                GROUP BY
                    j.id, j.title, j.company, j.description,
                    j.required_skills, j.location, j.created_at
                ORDER BY j.created_at DESC
                """
            ),
            {"recruiter_id": user["id"]},
        )

        jobs = []
        for row in result.mappings().all():
            item = dict(row)
            item["created_at"] = serialize_date(item["created_at"])
            jobs.append(item)

    return jobs


# ---------------------------------------------------------------------------
# RECRUITER: View applicants for a job owned by this recruiter
# ---------------------------------------------------------------------------

@router.get("/recruiter/jobs/{job_id}/applicants")
def get_job_applicants(
    job_id: int,
    user: dict = Depends(get_current_user),
):
    require_recruiter(user)

    with engine.connect() as connection:
        job = connection.execute(
            text(
                """
                SELECT id, title
                FROM jobs
                WHERE id = :job_id
                  AND recruiter_id = :recruiter_id
                """
            ),
            {"job_id": job_id, "recruiter_id": user["id"]},
        ).mappings().first()

        if not job:
            raise HTTPException(
                status_code=404,
                detail="Job not found or you do not own this job.",
            )

        result = connection.execute(
            text(
                """
                SELECT
                    a.id AS application_id,
                    a.job_id,
                    u.id AS candidate_id,
                    u.full_name,
                    u.email,
                    a.cover_letter,
                    a.status,
                    a.applied_at
                FROM applications a
                JOIN users u ON u.id = a.user_id
                WHERE a.job_id = :job_id
                ORDER BY a.applied_at DESC
                """
            ),
            {"job_id": job_id},
        )

        applicants = []
        for row in result.mappings().all():
            item = dict(row)
            item["applied_at"] = serialize_date(item["applied_at"])
            applicants.append(item)

    return {
        "job_id": job["id"],
        "job_title": job["title"],
        "total_applicants": len(applicants),
        "applicants": applicants,
    }


# ---------------------------------------------------------------------------
# RECRUITER: Update an applicant's status
# ---------------------------------------------------------------------------

@router.patch("/{application_id}/status")
def update_application_status(
    application_id: int,
    data: ApplicationStatusUpdate,
    user: dict = Depends(get_current_user),
):
    require_recruiter(user)

    with engine.begin() as connection:
        application = connection.execute(
            text(
                """
                SELECT a.id
                FROM applications a
                JOIN jobs j ON j.id = a.job_id
                WHERE a.id = :application_id
                  AND j.recruiter_id = :recruiter_id
                """
            ),
            {
                "application_id": application_id,
                "recruiter_id": user["id"],
            },
        ).first()

        if not application:
            raise HTTPException(
                status_code=404,
                detail="Application not found or you do not own its job.",
            )

        connection.execute(
            text(
                """
                UPDATE applications
                SET status = :status
                WHERE id = :application_id
                """
            ),
            {"status": data.status, "application_id": application_id},
        )

    return {
        "message": "Application status updated successfully.",
        "application_id": application_id,
        "status": data.status,
    }


# ---------------------------------------------------------------------------
# RECRUITER: Recruitment analytics
# ---------------------------------------------------------------------------

@router.get("/recruiter/analytics")
def get_recruiter_analytics(user: dict = Depends(get_current_user)):
    require_recruiter(user)

    # Scalar subqueries always return one row, even when the recruiter has
    # not posted any jobs yet.
    analytics_query = text(
        """
        SELECT
            (
                SELECT COUNT(*)
                FROM jobs
                WHERE recruiter_id = :recruiter_id
            ) AS total_jobs,

            (
                SELECT COUNT(*)
                FROM applications a
                JOIN jobs j ON j.id = a.job_id
                WHERE j.recruiter_id = :recruiter_id
            ) AS total_applicants,

            (
                SELECT COUNT(*)
                FROM applications a
                JOIN jobs j ON j.id = a.job_id
                WHERE j.recruiter_id = :recruiter_id
                  AND a.status = 'applied'
            ) AS applied,

            (
                SELECT COUNT(*)
                FROM applications a
                JOIN jobs j ON j.id = a.job_id
                WHERE j.recruiter_id = :recruiter_id
                  AND a.status = 'under_review'
            ) AS under_review,

            (
                SELECT COUNT(*)
                FROM applications a
                JOIN jobs j ON j.id = a.job_id
                WHERE j.recruiter_id = :recruiter_id
                  AND a.status = 'shortlisted'
            ) AS shortlisted,

            (
                SELECT COUNT(*)
                FROM applications a
                JOIN jobs j ON j.id = a.job_id
                WHERE j.recruiter_id = :recruiter_id
                  AND a.status = 'rejected'
            ) AS rejected,

            (
                SELECT COUNT(*)
                FROM applications a
                JOIN jobs j ON j.id = a.job_id
                WHERE j.recruiter_id = :recruiter_id
                  AND a.status = 'hired'
            ) AS hired
        """
    )

    with engine.connect() as connection:
        row = connection.execute(
            analytics_query,
            {"recruiter_id": user["id"]},
        ).mappings().one()

    return {
        "recruiter_id": user["id"],
        "analytics": dict(row),
    }


# ---------------------------------------------------------------------------
# JOB SEEKER: Upload a PDF or DOCX resume and extract text/skills
# ---------------------------------------------------------------------------

@router.post("/resume/upload")
async def upload_resume(
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user),
):
    require_job_seeker(user)

    if not file.filename:
        raise HTTPException(status_code=400, detail="Please select a resume file.")

    extension = Path(file.filename).suffix.lower()
    if extension not in {".pdf", ".docx"}:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX resumes are supported.",
        )

    # Read one byte beyond the limit so oversized files can be rejected.
    contents = await file.read(MAX_RESUME_SIZE + 1)
    await file.close()

    if not contents:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")

    if len(contents) > MAX_RESUME_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Resume must be 5 MB or smaller.",
        )

    try:
        resume_text = extract_resume_text(contents, extension)
        if not resume_text.strip():
            raise HTTPException(
                status_code=400,
                detail=(
                    "No readable text was found. Please upload a text-based "
                    "PDF or DOCX file."
                ),
            )

        detected_skills = detect_skills(resume_text)

        # The generated name prevents path traversal and filename collisions.
        saved_filename = f"{user['id']}_{uuid4().hex}{extension}"
        file_path = RESUME_DIR / saved_filename
        file_path.write_bytes(contents)

        return {
            "message": "Resume uploaded successfully.",
            "filename": saved_filename,
            "extracted_skills": detected_skills,
            "skills_count": len(detected_skills),
            "text_preview": resume_text[:500],
        }

    except HTTPException:
        raise
    except Exception as error:
        print(f"Resume processing error: {error}")
        raise HTTPException(
            status_code=400,
            detail="Unable to read this resume. Check that the file is a valid PDF or DOCX.",
        )


# ---------------------------------------------------------------------------
# JOB SEEKER: Match the latest uploaded resume against a job's required skills
# ---------------------------------------------------------------------------

@router.post("/resume/match/{job_id}")
def match_resume_with_job(
    job_id: int,
    user: dict = Depends(get_current_user),
):
    require_job_seeker(user)

    resume_path = latest_resume_for_user(user["id"])

    try:
        resume_text = extract_resume_text(
            resume_path.read_bytes(),
            resume_path.suffix.lower(),
        )
    except Exception as error:
        print(f"Resume matching read error: {error}")
        raise HTTPException(
            status_code=400,
            detail="Could not read your saved resume. Please upload it again.",
        )

    with engine.connect() as connection:
        job = connection.execute(
            text(
                """
                SELECT id, title, company, required_skills
                FROM jobs
                WHERE id = :job_id
                """
            ),
            {"job_id": job_id},
        ).mappings().first()

    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")

    required_skills = parse_required_skills(job["required_skills"])

    if not required_skills:
        return {
            "job_id": job_id,
            "job_title": job["title"],
            "company": job["company"],
            "match_score": 0,
            "matched_skills": [],
            "missing_skills": [],
            "message": "This job does not have required skills listed.",
        }

    resume_lower = resume_text.lower()
    matched_skills = []
    missing_skills = []

    for skill in required_skills:
        pattern = (
            r"(?<![a-z0-9])"
            + re.escape(skill.lower())
            + r"(?![a-z0-9])"
        )
        if re.search(pattern, resume_lower):
            matched_skills.append(skill)
        else:
            missing_skills.append(skill)

    match_score = round(
        (len(matched_skills) / len(required_skills)) * 100,
        2,
    )

    return {
        "job_id": job_id,
        "job_title": job["title"],
        "company": job["company"],
        "match_score": match_score,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "matching_method": "keyword-based skill matching",
        "message": (
            "This score measures required-skill keyword overlap. "
            "It is not an AI/ML prediction or a hiring recommendation."
        ),
    }
