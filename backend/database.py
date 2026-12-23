import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import URL, create_engine, text

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

required = ["DB_USER", "DB_PASSWORD", "DB_HOST", "DB_NAME"]
missing = [key for key in required if not os.getenv(key)]

if missing:
    raise RuntimeError(
        f"Missing environment variables: {', '.join(missing)}"
    )

database_url = URL.create(
    "mysql+pymysql",
    username=os.getenv("DB_USER"),
    password=os.getenv("DB_PASSWORD"),
    host=os.getenv("DB_HOST"),
    port=int(os.getenv("DB_PORT", "4000")),
    database=os.getenv("DB_NAME"),
    query={
        "ssl_verify_cert": "true",
        "ssl_verify_identity": "true",
    },
)

engine = create_engine(
    database_url,
    pool_pre_ping=True,
    pool_recycle=300,
)


def test_connection():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))

    return {"status": "connected"}