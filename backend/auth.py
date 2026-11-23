
import os
from datetime import datetime, timedelta, timezone
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
import jwt
from pwdlib import PasswordHash
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from database import engine

load_dotenv()

JWT_SECRET = os.getenv("JWT_SECRET")
if not JWT_SECRET:
    raise RuntimeError("JWT_SECRET is missing from backend/.env")

JWT_ALGORITHM = "HS256"
TOKEN_EXPIRE_MINUTES = 60

router = APIRouter(prefix="/auth", tags=["Authentication"])
password_hash = PasswordHash.recommended()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/token")


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: str = "job_seeker"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


def create_access_token(user_id: int, role: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "role": role,
        "iat": now,
        "exp": now + timedelta(minutes=TOKEN_EXPIRE_MINUTES),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


@router.post("/register", status_code=201)
def register(data: RegisterRequest):
    if data.role not in ("job_seeker", "recruiter"):
        raise HTTPException(
            status_code=422,
            detail="Role must be job_seeker or recruiter",
        )

    email = str(data.email).lower()

    try:
        with engine.begin() as connection:
            result = connection.execute(
                text("""
                    INSERT INTO users
                        (full_name, email, password_hash, role)
                    VALUES
                        (:full_name, :email, :password_hash, :role)
                """),
                {
                    "full_name": data.full_name.strip(),
                    "email": email,
                    "password_hash": password_hash.hash(data.password),
                    "role": data.role,
                },
            )
            user_id = result.lastrowid

        return {
            "message": "Account created successfully",
            "user_id": user_id,
        }

    except IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists",
        )


@router.post("/login")
def login(data: LoginRequest):
    email = str(data.email).lower()

    with engine.connect() as connection:
        user = connection.execute(
            text("""
                SELECT id, full_name, email, password_hash, role
                FROM users
                WHERE email = :email
            """),
            {"email": email},
        ).mappings().first()

    if not user or not password_hash.verify(
        data.password, user["password_hash"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password",
        )

    token = create_access_token(user["id"], user["role"])

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "full_name": user["full_name"],
            "email": user["email"],
            "role": user["role"],
        },
    }


def get_current_user(token: str = Depends(oauth2_scheme)):
    try:
        payload = jwt.decode(
            token, JWT_SECRET, algorithms=[JWT_ALGORITHM]
        )
        user_id = int(payload["sub"])
    except (jwt.InvalidTokenError, KeyError, ValueError, TypeError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    with engine.connect() as connection:
        user = connection.execute(
            text("""
                SELECT id, full_name, email, role
                FROM users
                WHERE id = :user_id
            """),
            {"user_id": user_id},
        ).mappings().first()

    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    return dict(user)


@router.get("/me")
def me(current_user: dict = Depends(get_current_user)):
    return current_user

def require_recruiter(
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "recruiter":
        raise HTTPException(
            status_code=403,
            detail="Only recruiters can perform this action"
        )

    return current_user

@router.post("/token")
def token(form_data: OAuth2PasswordRequestForm = Depends()):
    email = form_data.username.lower()

    with engine.connect() as connection:
        user = connection.execute(
            text("""
                SELECT id, full_name, email, password_hash, role
                FROM users
                WHERE email = :email
            """),
            {"email": email},
        ).mappings().first()

    if not user or not password_hash.verify(
        form_data.password, user["password_hash"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password",
        )

    access_token = create_access_token(user["id"], user["role"])

    return {
        "access_token": access_token,
        "token_type": "bearer",
    }
