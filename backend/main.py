import json
import uuid
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from redis import Redis
from sqlalchemy.orm import Session

from auth import verify_clerk_token
from storage import (
    Base,
    QUEUE_NAME,
    REDIS_URL,
    S3_BUCKET_NAME,
    SessionLocal,
    Video,
    engine,
    ensure_bucket,
    get_s3_client,
)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


app = FastAPI(title="StreamTube API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/api/videos")
def list_videos(q: str | None = None, db: Session = Depends(get_db)):
    query = db.query(Video).filter(Video.visibility == "public")
    if q:
        query = query.filter(Video.title.ilike(f"%{q.strip()}%"))
    return query.order_by(Video.created_at.desc()).all()


@app.post("/api/videos/upload", status_code=201)
async def upload_video(
    file: UploadFile = File(...),
    title: str = Form(...),
    description: str = Form(""),
    category: str = Form("برمجة وتقنية"),
    visibility: str = Form("public"),
    user: dict = Depends(verify_clerk_token),
    db: Session = Depends(get_db),
):
    if not file.content_type or not file.content_type.startswith("video/"):
        raise HTTPException(status_code=415, detail="نوع ملف الفيديو غير مدعوم.")

    owner_id = str(user["sub"])
    video_id = str(uuid.uuid4())
    ext = (file.filename or "source.mp4").rsplit(".", 1)[-1].lower()
    source_key = f"raw/{video_id}/source.{ext}"

    ensure_bucket()
    s3 = get_s3_client()
    s3.put_object(
        Bucket=S3_BUCKET_NAME,
        Key=source_key,
        Body=await file.read(),
        ContentType=file.content_type,
    )

    record = Video(
        id=video_id,
        owner_id=owner_id,
        title=title.strip(),
        description=description.strip(),
        category=category.strip() or "برمجة وتقنية",
        visibility="unlisted" if visibility == "unlisted" else "public",
        status="processing",
        source_key=source_key,
    )
    db.add(record)
    db.commit()

    redis_client = Redis.from_url(REDIS_URL, decode_responses=True)
    redis_client.rpush(
        QUEUE_NAME,
        json.dumps(
            {
                "video_id": video_id,
                "source_key": source_key,
                "uploaded_by": owner_id,
            }
        ),
    )

    return {"id": video_id, "status": "processing", "source_key": source_key}


@app.delete("/api/videos/{video_id}", status_code=status.HTTP_200_OK)
def delete_video(
    video_id: str,
    user: dict = Depends(verify_clerk_token),
    db: Session = Depends(get_db),
):
    video = db.query(Video).filter(Video.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="الفيديو غير موجود.")

    if video.owner_id != user.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="لا تملك صلاحية حذف هذا الفيديو.",
        )

    s3 = get_s3_client()
    keys_to_delete = [k for k in [video.source_key, video.hls_manifest_key] if k]
    if keys_to_delete:
        s3.delete_objects(
            Bucket=S3_BUCKET_NAME,
            Delete={"Objects": [{"Key": k} for k in keys_to_delete]},
        )

    db.delete(video)
    db.commit()
    return {"deleted": True, "id": video_id}
