import json
import subprocess
import tempfile
import time
from pathlib import Path
from redis import Redis

from storage import (
    QUEUE_NAME,
    REDIS_URL,
    S3_BUCKET_NAME,
    SessionLocal,
    Video,
    get_s3_client,
)


def process_job(video_id: str, source_key: str):
    s3 = get_s3_client()
    db = SessionLocal()
    try:
        video = db.query(Video).filter(Video.id == video_id).first()
        if not video:
            return

        with tempfile.TemporaryDirectory(dir="/tmp/media") as tmp:
            tmp_dir = Path(tmp)
            source_file = tmp_dir / "source.mp4"
            hls_dir = tmp_dir / "hls"
            hls_dir.mkdir(parents=True, exist_ok=True)

            s3.download_file(S3_BUCKET_NAME, source_key, str(source_file))

            manifest = hls_dir / "master.m3u8"
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-i",
                    str(source_file),
                    "-c:v",
                    "libx264",
                    "-c:a",
                    "aac",
                    "-hls_time",
                    "6",
                    "-hls_playlist_type",
                    "vod",
                    "-hls_segment_filename",
                    str(hls_dir / "segment_%03d.ts"),
                    str(manifest),
                ],
                check=True,
            )

            prefix = f"hls/{video_id}"
            for item in hls_dir.iterdir():
                if item.is_file():
                    key = f"{prefix}/{item.name}"
                    content_type = (
                        "application/vnd.apple.mpegurl"
                        if item.suffix == ".m3u8"
                        else "video/MP2T"
                    )
                    s3.upload_file(
                        str(item),
                        S3_BUCKET_NAME,
                        key,
                        ExtraArgs={"ContentType": content_type},
                    )

            video.hls_manifest_key = f"{prefix}/master.m3u8"
            video.status = "ready"
            db.commit()
    except Exception:
        db.rollback()
        video = db.query(Video).filter(Video.id == video_id).first()
        if video:
            video.status = "failed"
            db.commit()
        raise
    finally:
        db.close()


def main():
    redis_client = Redis.from_url(REDIS_URL, decode_responses=True)
    while True:
        job = redis_client.blpop(QUEUE_NAME, timeout=5)
        if not job:
            time.sleep(0.5)
            continue
        _, raw = job
        payload = json.loads(raw)
        process_job(payload["video_id"], payload["source_key"])


if __name__ == "__main__":
    main()
