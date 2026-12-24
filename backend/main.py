from applications import router as applications_router
from auth import router as auth_router, require_recruiter
from datetime import date, datetime
from pydantic import BaseModel, Field
from fastapi import FastAPI, HTTPException, Depends
from sqlalchemy import text
from fastapi.middleware.cors import CORSMiddleware
from database import engine, test_connection
from public_resume import router as public_resume_router


app = FastAPI(
    title="TalentForge AI",
    description="AI-powered recruitment platform",
    version="1.0.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://abhinashgochhayat.github.io",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_router)
app.include_router(applications_router)
app.include_router(public_resume_router)

@app.get("/")
def home():
    return {
        "message": "TalentForge AI API is running",
        "status": "success",
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.get("/db-test")
def db_test():
    return test_connection()


def serialize_job(job):
    """Convert a database row into JSON-friendly data."""
    data = dict(job)

    for key, value in data.items():
        if isinstance(value, (datetime, date)):
            data[key] = value.isoformat()

    return data


@app.get("/jobs")
def get_jobs():
    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("""
                    SELECT id, title, company, description,
                           required_skills, location, created_at
                    FROM jobs
                    ORDER BY created_at DESC
                """)
            )

            return [
                serialize_job(row)
                for row in result.mappings().all()
            ]

    except Exception as error:
        print(f"GET /jobs failed: {error}")
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve jobs. Check backend terminal.",
        )


@app.get("/jobs/{job_id}")
def get_job(job_id: int):
    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("""
                    SELECT id, title, company, description,
                           required_skills, location, created_at
                    FROM jobs
                    WHERE id = :job_id
                """),
                {"job_id": job_id},
            )

            job = result.mappings().first()

            if job is None:
                raise HTTPException(
                    status_code=404,
                    detail="Job not found",
                )

            return serialize_job(job)

    except HTTPException:
        raise
    except Exception as error:
        print(f"GET /jobs/{job_id} failed: {error}")
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve job. Check backend terminal.",
        )


from typing import Optional


class JobCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    company: str = Field(min_length=1, max_length=150)
    description: str = Field(min_length=1)
    required_skills: list[str] = []
    location: Optional[str] = Field(default=None, max_length=150)



@app.post("/jobs", status_code=201)
def create_job(
    job: JobCreate,
    recruiter: dict = Depends(require_recruiter)
):
    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("""
                    INSERT INTO jobs (
                        title,
                        company,
                        description,
                        required_skills,
                        location,
                        recruiter_id
                    )
                    VALUES (
                        :title,
                        :company,
                        :description,
                        :required_skills,
                        :location,
                        :recruiter_id
                    )
                """),
                {
                    "title": job.title,
                    "company": job.company,
                    "description": job.description,
                    "required_skills": __import__("json").dumps(
                        job.required_skills
                    ),
                    "location": job.location,
                    "recruiter_id": recruiter["id"],
                },
            )

            job_id = result.lastrowid

        return {
            "message": "Job created successfully",
            "job_id": job_id,
            "recruiter_id": recruiter["id"],
        }

    except Exception as error:
        print(f"POST /jobs failed: {error}")
        raise HTTPException(
            status_code=500,
            detail="Unable to create job. Check backend terminal.",
        )
