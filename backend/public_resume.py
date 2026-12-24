import os
import asyncio
import ipaddress
import socket
from urllib.parse import urljoin, urlsplit, urlunsplit

import httpx
from bs4 import BeautifulSoup
from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from applications import MAX_RESUME_SIZE, detect_skills, extract_resume_text

router = APIRouter(prefix="/public", tags=["Public resume tools"])

MAX_JOB_TEXT_LENGTH = 30_000
MAX_HTML_BYTES = 2_000_000
MAX_REDIRECTS = 3
ALLOWED_JOB_HOSTS = (
    "linkedin.com",
    "indeed.com",
    "naukri.com",
    "foundit.in",
    "glassdoor.com",
    "wellfound.com",
    "instahyre.com",
    "cutshort.io",
    "greenhouse.io",
    "lever.co",
    "myworkdayjobs.com",
    "workday.com",
    "smartrecruiters.com",
    "ashbyhq.com",
    "jobvite.com",
    "icims.com",
    "successfactors.com",
    "taleo.net",
    "recruitee.com",
    "teamtailor.com",
    "personio.com",
    "breezy.hr",
    "workable.com",
)


async def validate_public_https_url(raw_url: str) -> str:
    """Accept only public HTTPS URLs; reject private/internal destinations."""
    try:
        parsed = urlsplit(raw_url.strip())
        port = parsed.port
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="The job URL is invalid.") from exc

    if parsed.scheme.lower() != "https" or not parsed.hostname:
        raise HTTPException(
            status_code=400,
            detail="Use a public HTTPS job-posting URL, or paste the job description instead.",
        )
    if parsed.username or parsed.password or port not in (None, 443):
        raise HTTPException(status_code=400, detail="This job URL is not supported.")

    host = parsed.hostname.rstrip(".").lower()
    if host in {"localhost", "localhost.localdomain"}:
        raise HTTPException(status_code=400, detail="This job URL is not allowed.")
    if not any(host == domain or host.endswith("." + domain) for domain in ALLOWED_JOB_HOSTS):
        raise HTTPException(
            status_code=400,
            detail="This job site is not supported for automatic reading yet. Paste the job description instead.",
        )

    try:
        ip = ipaddress.ip_address(host)
        addresses = [str(ip)]
    except ValueError:
        try:
            records = await asyncio.to_thread(
                socket.getaddrinfo, host, 443, 0, socket.SOCK_STREAM
            )
            addresses = list({record[4][0].split("%")[0] for record in records})
        except OSError as exc:
            raise HTTPException(
                status_code=400,
                detail="We could not find that job-posting website. Paste the job description instead.",
            ) from exc

    if not addresses:
        raise HTTPException(status_code=400, detail="The job URL could not be resolved.")

    for address in addresses:
        try:
            if not ipaddress.ip_address(address).is_global:
                raise HTTPException(
                    status_code=400,
                    detail="This job URL is not a publicly accessible website.",
                )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="The job URL is invalid.") from exc

    # Remove fragments and force a normalized HTTPS URL.
    return urlunsplit(("https", parsed.netloc, parsed.path or "/", parsed.query, ""))


async def read_job_posting_url(raw_url: str) -> tuple[str, str]:
    """Fetch a small public HTML job page and extract readable page text."""
    current_url = raw_url.strip()
    headers = {
        "User-Agent": "TalentForgeAI-ResumeChecker/1.0 (+https://github.com/AbhinashGochhayat/TalentForgeAI)",
        "Accept": "text/html,application/xhtml+xml",
    }

    try:
        async with httpx.AsyncClient(
            timeout=httpx.Timeout(12.0),
            follow_redirects=False,
            verify=True,
            headers=headers,
        ) as client:
            response_body = None
            for redirect_count in range(MAX_REDIRECTS + 1):
                current_url = await validate_public_https_url(current_url)
                async with client.stream("GET", current_url) as response:
                    if response.status_code in {301, 302, 303, 307, 308}:
                        location = response.headers.get("location")
                        if not location or redirect_count >= MAX_REDIRECTS:
                            raise HTTPException(
                                status_code=422,
                                detail="This job page redirects too many times. Paste the job description instead.",
                            )
                        current_url = urljoin(current_url, location)
                        continue

                    if response.status_code != 200:
                        raise HTTPException(
                            status_code=422,
                            detail="We could not read this job page. It may require a login or block automated access. Paste the job description instead.",
                        )

                    content_type = response.headers.get("content-type", "").lower()
                    if "text/html" not in content_type and "application/xhtml+xml" not in content_type:
                        raise HTTPException(
                            status_code=422,
                            detail="The job link did not return a readable web page. Paste the job description instead.",
                        )

                    content_length = response.headers.get("content-length")
                    if content_length and content_length.isdigit() and int(content_length) > MAX_HTML_BYTES:
                        raise HTTPException(status_code=413, detail="The job page is too large to read.")

                    body = bytearray()
                    async for chunk in response.aiter_bytes():
                        body.extend(chunk)
                        if len(body) > MAX_HTML_BYTES:
                            raise HTTPException(status_code=413, detail="The job page is too large to read.")
                    response_body = bytes(body)
                    break

            if response_body is None:
                raise HTTPException(status_code=422, detail="We could not read this job page. Paste the job description instead.")

    except HTTPException:
        raise
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=422,
            detail="We could not open that job link. Paste the job description instead.",
        ) from exc

    soup = BeautifulSoup(response_body, "html.parser")
    page_title = soup.title.get_text(" ", strip=True) if soup.title else ""
    for element in soup(["script", "style", "noscript", "svg", "nav", "footer", "header"]):
        element.decompose()
    page_text = soup.get_text(" ", strip=True)
    page_text = " ".join(page_text.split())[:MAX_JOB_TEXT_LENGTH]

    if len(page_text) < 120:
        raise HTTPException(
            status_code=422,
            detail="This job page does not expose enough readable text. Paste the job description instead.",
        )

    return page_title, page_text

GEMINI_MODEL = "gemini-embedding-2"

GEMINI_EMBEDDING_URL = (
    "https://generativelanguage.googleapis.com/v1beta/"
    "models/gemini-embedding-2:embedContent"
)

MAX_EMBEDDING_CHARS = 16000


async def generate_resume_embedding(
    client: httpx.AsyncClient,
    text: str,
) -> list[float]:

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Gemini API key is not configured on Railway.",
        )

    content = " ".join(text.split())[:MAX_EMBEDDING_CHARS]

    if not content:
        raise HTTPException(
            status_code=400,
            detail="No readable text was provided for comparison.",
        )

    # Use the same semantic-similarity instruction for both texts.
    formatted_text = (
        f"task: sentence similarity | query: {content}"
    )

    payload = {
        "model": f"models/{GEMINI_MODEL}",
        "content": {
            "parts": [
                {"text": formatted_text}
            ]
        },
    }

    try:
        response = await client.post(
            GEMINI_EMBEDDING_URL,
            headers={
                "x-goog-api-key": api_key,
                "Content-Type": "application/json",
            },
            json=payload,
        )

    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=502,
            detail="Could not connect to Gemini embedding service.",
        ) from exc

    if response.status_code == 429:
        raise HTTPException(
            status_code=503,
            detail="Gemini API rate limit reached. Please try again later.",
        )

    if response.status_code >= 400:
        try:
            error_data = response.json()
            message = error_data.get("error", {}).get("message")
        except ValueError:
            message = None

        raise HTTPException(
            status_code=502,
            detail=message or "Gemini embedding request failed.",
        )

    try:
        data = response.json()
        embeddings = data.get("embeddings", [])

        if not embeddings or not embeddings[0].get("values"):
            raise ValueError("Embedding vector missing.")

        return [
            float(value)
            for value in embeddings[0]["values"]
        ]

    except (ValueError, TypeError, KeyError) as exc:
        raise HTTPException(
            status_code=502,
            detail="Gemini returned an invalid embedding response.",
        ) from exc


def calculate_cosine_similarity(
    vector_a: list[float],
    vector_b: list[float],
) -> float:

    if len(vector_a) != len(vector_b):
        raise ValueError("Embedding dimensions do not match.")

    dot_product = sum(
        a * b for a, b in zip(vector_a, vector_b)
    )

    norm_a = sum(a * a for a in vector_a) ** 0.5
    norm_b = sum(b * b for b in vector_b) ** 0.5

    if norm_a == 0 or norm_b == 0:
        return 0.0

    return dot_product / (norm_a * norm_b)


async def calculate_semantic_match(
    resume_text: str,
    job_description: str,
) -> float:

    async with httpx.AsyncClient(
        timeout=httpx.Timeout(30.0),
        trust_env=False,
    ) as client:

        resume_vector, job_vector = await asyncio.gather(
            generate_resume_embedding(client, resume_text),
            generate_resume_embedding(client, job_description),
        )

    similarity = calculate_cosine_similarity(
        resume_vector,
        job_vector,
    )

    # Convert positive cosine similarity to a 0–100 display scale.
    return round(
        max(0.0, min(1.0, similarity)) * 100,
        1,
    )
GEMINI_MODEL = "gemini-embedding-2"

GEMINI_URL = (
    "https://generativelanguage.googleapis.com/v1beta/"
    f"models/{GEMINI_MODEL}:embedContent"
)

MAX_EMBEDDING_CHARS = 12000


async def generate_resume_embedding(
    client: httpx.AsyncClient,
    content: str,
) -> list[float]:

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="GEMINI_API_KEY is missing in Railway variables.",
        )

    content = " ".join(content.split())[:MAX_EMBEDDING_CHARS]

    if not content:
        raise HTTPException(
            status_code=400,
            detail="No readable text available for AI comparison.",
        )

    formatted_text = (
        f"task: sentence similarity | query: {content}"
    )

    payload = {
        "content": {
            "parts": [
                {"text": formatted_text}
            ]
        },
        "output_dimensionality": 768,
    }

    try:
        response = await client.post(
            GEMINI_URL,
            headers={
                "x-goog-api-key": api_key,
                "Content-Type": "application/json",
            },
            json=payload,
        )

        if response.status_code >= 400:
            try:
                detail = response.json().get("error", {}).get("message")
            except ValueError:
                detail = None

            raise HTTPException(
                status_code=502,
                detail=detail or "Gemini embedding request failed.",
            )

        data = response.json()

        # IMPORTANT: REST response uses singular "embedding".
        values = data.get("embedding", {}).get("values")

        if not values:
            raise HTTPException(
                status_code=502,
                detail="Gemini returned an empty embedding.",
            )

        return [float(value) for value in values]

    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=502,
            detail="Unable to connect to Gemini API.",
        ) from exc


def cosine_similarity(
    vector_a: list[float],
    vector_b: list[float],
) -> float:

    if len(vector_a) != len(vector_b):
        raise ValueError("Embedding dimensions do not match.")

    dot = sum(
        a * b for a, b in zip(vector_a, vector_b)
    )

    norm_a = sum(a * a for a in vector_a) ** 0.5
    norm_b = sum(b * b for b in vector_b) ** 0.5

    if norm_a == 0 or norm_b == 0:
        return 0.0

    return dot / (norm_a * norm_b)


async def calculate_semantic_match(
    resume_text: str,
    job_description: str,
) -> float:

    async with httpx.AsyncClient(
        timeout=httpx.Timeout(30.0)
    ) as client:

        resume_vector, job_vector = await asyncio.gather(
            generate_resume_embedding(client, resume_text),
            generate_resume_embedding(client, job_description),
        )

    similarity = cosine_similarity(
        resume_vector,
        job_vector,
    )

    return round(
        max(0.0, min(1.0, similarity)) * 100,
        1,
    )    
@router.post("/resume-match")
async def public_resume_match(
    file: UploadFile = File(...),
    job_title: str = Form(default=""),
    job_description: str = Form(default=""),
    job_url: str = Form(default=""),
):
    """Public resume checker. No account/JWT required; file is never saved."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="Please choose a resume file.")

    extension = "." + file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if extension not in {".pdf", ".docx"}:
        raise HTTPException(status_code=400, detail="Upload a PDF or DOCX resume.")

    contents = await file.read(MAX_RESUME_SIZE + 1)
    await file.close()
    if not contents:
        raise HTTPException(status_code=400, detail="The uploaded resume is empty.")
    if len(contents) > MAX_RESUME_SIZE:
        raise HTTPException(status_code=413, detail="The resume must be 5 MB or smaller.")

    try:
        resume_text = extract_resume_text(contents, extension)
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail="We could not read this file. Upload a valid, text-based PDF or DOCX.",
        ) from exc

    if not resume_text.strip():
        raise HTTPException(
            status_code=400,
            detail="No readable text was found. Scanned image-only PDFs are not supported yet.",
        )

    source_url = ""
    resolved_title = job_title.strip()[:180]
    description = job_description.strip()

    if description:
        if len(description) > MAX_JOB_TEXT_LENGTH:
            raise HTTPException(status_code=413, detail="The job description must be 30,000 characters or less.")
        source_type = "pasted_description"
    elif job_url.strip():
        source_url = job_url.strip()[:2048]
        page_title, description = await read_job_posting_url(source_url)
        if not resolved_title:
            resolved_title = page_title[:180]
        source_type = "job_url"
    else:
        raise HTTPException(
            status_code=400,
            detail="Add a job-posting URL or paste the job description.",
        )

    # ------------------------------------------
    # 1. Detect skills from both documents
    # ------------------------------------------

    required_skills = detect_skills(description)

    resume_skills = detect_skills(
        resume_text[:50000]
    )

    resume_skill_set = {
        skill.casefold()
        for skill in resume_skills
    }

    matched_skills = [
        skill
        for skill in required_skills
        if skill.casefold() in resume_skill_set
    ]

    missing_skills = [
        skill
        for skill in required_skills
        if skill.casefold() not in resume_skill_set
    ]


    # ------------------------------------------
    # 2. Calculate keyword skill coverage
    # ------------------------------------------

    if required_skills:
        keyword_score = round(
            len(matched_skills) / len(required_skills) * 100,
            1,
        )
    else:
        keyword_score = None


    # ------------------------------------------
    # 3. Calculate Gemini semantic similarity
    # ------------------------------------------

    semantic_score = await calculate_semantic_match(
        resume_text,
        description,
    )


    # ------------------------------------------
    # 4. Calculate combined match score
    # ------------------------------------------

    if keyword_score is not None:
        score = round(
            (semantic_score * 0.65)
            + (keyword_score * 0.35),
            1,
        )
    else:
        score = semantic_score


    # ------------------------------------------
    # 5. Generate assessment
    # ------------------------------------------

    if score >= 75:
        assessment = "Strong semantic and skill alignment"

    elif score >= 55:
        assessment = "Moderate semantic and skill alignment"

    else:
        assessment = "Limited semantic and skill alignment"


    # ------------------------------------------
    # 6. Generate suggestions
    # ------------------------------------------

    suggestions = [
        (
            f"If you have real experience with {skill}, "
            "include a genuine project or work example "
            "that demonstrates it."
        )
        for skill in missing_skills[:5]
    ]

    if not suggestions:
        suggestions = [
            (
                "Your resume contains all the skills detected "
                "from this job description. Improve your experience "
                "bullets by highlighting relevant achievements."
            )
        ]


    # ------------------------------------------
    # 7. Return comparison result
    # ------------------------------------------

    return {
        "job_title": resolved_title or "Target role",
        "job_url": source_url or None,
        "source_type": source_type,

        "match_score": score,
        "semantic_similarity_score": semantic_score,
        "keyword_match_score": keyword_score,

        "assessment": assessment,

        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "resume_skills": resume_skills,

        "required_skill_count": len(required_skills),
        "matched_skill_count": len(matched_skills),

        "suggestions": suggestions,

        "matching_method": (
            "Gemini Embedding 2 semantic similarity "
            "combined with keyword skill coverage"
        ),

        "privacy": (
            "Resume text and job description are sent to "
            "Google Gemini API to generate embeddings. "
            "This endpoint does not save the uploaded resume "
            "to the TalentForge database or permanent file storage."
        ),

        "disclaimer": (
            "This is an automated semantic and keyword-based "
            "comparison estimate. It is not an employer ATS score, "
            "hiring prediction, or guarantee of an interview."
        ),
    }