import os
import boto3
from botocore.client import Config
from sqlalchemy import Column, DateTime, Integer, String, Text, create_engine, func
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://yt_admin:yt_secret_pass@postgres:5432/yt_platform",
)
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)

REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379/0")
QUEUE_NAME = "video_transcode_jobs"

S3_ENDPOINT_URL = os.getenv("S3_ENDPOINT_URL", "http://rustfs:9000")
S3_ACCESS_KEY = os.getenv("S3_ACCESS_KEY", "rustfsadmin")
S3_SECRET_KEY = os.getenv("S3_SECRET_KEY", "rustfssecret")
S3_BUCKET_NAME = os.getenv("S3_BUCKET_NAME", "videos")

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class Video(Base):
    __tablename__ = "videos"

    id = Column(String(36), primary_key=True)
    owner_id = Column(String(255), index=True, nullable=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, default="", nullable=False)
    category = Column(String(100), default="برمجة وتقنية", nullable=False)
    visibility = Column(String(20), default="public", nullable=False)
    status = Column(String(32), default="processing", nullable=False)
    source_key = Column(String(512), nullable=False)
    hls_manifest_key = Column(String(512), nullable=True)
    views = Column(Integer, default=0, nullable=False)
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


def get_s3_client():
    return boto3.client(
        "s3",
        endpoint_url=S3_ENDPOINT_URL,
        aws_access_key_id=S3_ACCESS_KEY,
        aws_secret_access_key=S3_SECRET_KEY,
        region_name="us-east-1",
        config=Config(signature_version="s3v4"),
    )


def ensure_bucket():
    s3 = get_s3_client()
    buckets = [b["Name"] for b in s3.list_buckets().get("Buckets", [])]
    if S3_BUCKET_NAME not in buckets:
        s3.create_bucket(Bucket=S3_BUCKET_NAME)
