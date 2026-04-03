"""
Aegis Platform — FastAPI Application Entry Point
"""

import logging
import sys
from pathlib import Path

# Ensure backend directory is in Python path
sys.path.insert(0, str(Path(__file__).resolve().parent))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from core.config import settings
from core.database import init_db
from core.auth import AuthMiddleware
from api.routes import router

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(name)-25s | %(levelname)-7s | %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("aegis")


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    
    app = FastAPI(
        title="Aegis — AI Compliance Sentinel",
        description=(
            "An AI Governance and Red-Teaming platform that automates "
            "the compliance lifecycle for AI models through static analysis "
            "and dynamic adversarial testing."
        ),
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    # CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            settings.frontend_url,
            "http://localhost:5173",
            "http://localhost:5174",
            "http://localhost:3000",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Auth middleware (placeholder)
    app.add_middleware(AuthMiddleware)

    # Include API routes
    app.include_router(router)

    # Startup event: initialize database
    @app.on_event("startup")
    async def on_startup():
        logger.info("=" * 60)
        logger.info("  AEGIS — AI Compliance Sentinel  v1.0.0")
        logger.info("=" * 60)
        logger.info(f"LLM Provider: {settings.llm_provider}")
        logger.info(f"Database: {settings.database_url}")
        logger.info(f"Frontend CORS: {settings.frontend_url}")
        logger.info("Initializing database...")
        await init_db()
        logger.info("Database initialized successfully.")
        logger.info(f"API docs: http://{settings.api_host}:{settings.api_port}/docs")
        logger.info("=" * 60)

    # Root endpoint
    @app.get("/")
    async def root():
        return {
            "name": "Aegis — AI Compliance Sentinel",
            "version": "1.0.0",
            "docs": "/docs",
            "status": "operational",
        }

    return app


# Create app instance
app = create_app()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.api_host,
        port=settings.api_port,
        reload=True,
    )
