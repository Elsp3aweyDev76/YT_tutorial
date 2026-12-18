import os
import time
from typing import Any

import httpx
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient

security = HTTPBearer(auto_error=False)

_jwks_client: PyJWKClient | None = None
_jwks_client_created_at: float = 0.0
_JWKS_TTL_SECONDS = 3600.0


def _resolve_jwks_url() -> str:
    explicit = os.getenv("CLERK_JWKS_URL", "").strip()
    if explicit:
        return explicit

    issuer = os.getenv("CLERK_ISSUER", "").strip().rstrip("/")
    if issuer:
        return f"{issuer}/.well-known/jwks.json"

    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="إعداد CLERK_JWKS_URL أو CLERK_ISSUER مفقود في الباك إند.",
    )


def _get_jwks_client() -> PyJWKClient:
    global _jwks_client, _jwks_client_created_at
    now = time.monotonic()
    if _jwks_client is None or (now - _jwks_client_created_at) > _JWKS_TTL_SECONDS:
        jwks_url = _resolve_jwks_url()
        # تحقق من إمكانية الوصول عبر httpx عند الحاجة لتفادي تعليق الاتصال
        with httpx.Client(timeout=5.0) as client:
            resp = client.get(jwks_url)
            resp.raise_for_status()
        _jwks_client = PyJWKClient(jwks_url)
        _jwks_client_created_at = now
    return _jwks_client


def verify_clerk_token(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
) -> dict[str, Any]:
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="مطلوب توكن مصادقة صالح (Bearer).",
        )

    token = credentials.credentials.strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="التوكن فارغ.",
        )

    try:
        jwks_client = _get_jwks_client()
        signing_key = jwks_client.get_signing_key_from_jwt(token)

        issuer = os.getenv("CLERK_ISSUER", "").strip().rstrip("/") or None
        audience = os.getenv("CLERK_AUDIENCE", "").strip() or None

        payload = jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            issuer=issuer,
            audience=audience,
            options={
                "verify_signature": True,
                "verify_exp": True,
                "verify_iss": issuer is not None,
                "verify_aud": audience is not None,
            },
        )
        if not payload.get("sub"):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="التوكن لا يحتوي على معرّف مستخدم.",
            )
        return payload
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="فشل التحقق من توكن Clerk.",
        ) from exc
