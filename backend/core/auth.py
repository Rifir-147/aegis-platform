"""
Aegis Platform — Authentication (Placeholder)
Stub middleware for future API key / JWT authentication.
"""

from fastapi import Request, HTTPException
from starlette.middleware.base import BaseHTTPMiddleware


class AuthMiddleware(BaseHTTPMiddleware):
    """
    Placeholder auth middleware.
    Currently allows all requests through.
    In production, validate API keys or JWT tokens here.
    """

    async def dispatch(self, request: Request, call_next):
        # TODO: Implement API key validation
        # api_key = request.headers.get("X-API-Key")
        # if not api_key or not await validate_key(api_key):
        #     raise HTTPException(status_code=401, detail="Invalid API key")

        response = await call_next(request)
        return response
