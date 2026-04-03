"""
Aegis Platform — Database Engine & Session Management
Async SQLAlchemy setup supporting SQLite (dev) and PostgreSQL (prod).
"""

from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase
from core.config import settings

# Create async engine
engine = create_async_engine(
    settings.database_url,
    echo=False,
    # SQLite requires check_same_thread=False for async
    connect_args={"check_same_thread": False}
    if "sqlite" in settings.database_url
    else {},
)

# Session factory
async_session = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    """Declarative base for all ORM models."""
    pass


async def get_db():
    """FastAPI dependency that yields an async DB session."""
    async with async_session() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db():
    """Create all tables. Called on application startup."""
    async with engine.begin() as conn:
        from core.models import AIModel, RegulationNode, TestLog  # noqa: F401
        await conn.run_sync(Base.metadata.create_all)
