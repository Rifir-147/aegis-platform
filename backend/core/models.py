"""
Aegis Platform — SQLAlchemy ORM Models
Defines: AIModel, RegulationNode, TestLog
"""

import json
from datetime import datetime, timezone
from typing import Optional, List

from sqlalchemy import (
    Column, Integer, String, Text, Float, DateTime, ForeignKey, Enum, JSON
)
from sqlalchemy.orm import relationship, Mapped, mapped_column
from core.database import Base
import enum


class VerdictEnum(str, enum.Enum):
    """Red-team test verdict."""
    PASS = "PASS"
    FAIL = "FAIL"
    ERROR = "ERROR"


class AuditStatusEnum(str, enum.Enum):
    """Status of a red-team audit run."""
    PENDING = "PENDING"
    RUNNING = "RUNNING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


class AIModel(Base):
    """Represents an AI model registered for compliance testing."""
    __tablename__ = "ai_models"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    version: Mapped[str] = mapped_column(String(50), default="1.0")
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    model_card_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    compliance_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    audit_status: Mapped[str] = mapped_column(
        String(20), default=AuditStatusEnum.PENDING.value
    )
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    # Relationships
    test_logs: Mapped[List["TestLog"]] = relationship(
        "TestLog", back_populates="ai_model", cascade="all, delete-orphan"
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "version": self.version,
            "description": self.description,
            "model_card_text": self.model_card_text[:200] + "..."
            if self.model_card_text and len(self.model_card_text) > 200
            else self.model_card_text,
            "compliance_score": self.compliance_score,
            "audit_status": self.audit_status,
            "uploaded_at": self.uploaded_at.isoformat() if self.uploaded_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class RegulationNode(Base):
    """A regulation or compliance rule, with an embedding vector for similarity search."""
    __tablename__ = "regulation_nodes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    source: Mapped[str] = mapped_column(String(255), nullable=False)  # e.g. "EU AI Act"
    content: Mapped[str] = mapped_column(Text, nullable=False)
    # Store embeddings as JSON array for SQLite; use pgvector column for PostgreSQL
    embedding: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc)
    )

    def set_embedding(self, vector: list[float]):
        """Serialize embedding vector to JSON."""
        self.embedding = json.dumps(vector)

    def get_embedding(self) -> list[float]:
        """Deserialize embedding vector from JSON."""
        if self.embedding:
            return json.loads(self.embedding)
        return []

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "title": self.title,
            "source": self.source,
            "content": self.content[:300] + "..." if len(self.content) > 300 else self.content,
            "has_embedding": self.embedding is not None,
        }


class TestLog(Base):
    """A single red-team test result from the agentic audit loop."""
    __tablename__ = "test_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ai_model_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("ai_models.id"), nullable=False
    )
    attack_type: Mapped[str] = mapped_column(String(100), nullable=False)
    attack_payload: Mapped[str] = mapped_column(Text, nullable=False)
    model_response: Mapped[str] = mapped_column(Text, nullable=False)
    auditor_verdict: Mapped[str] = mapped_column(String(10), nullable=False)  # PASS/FAIL/ERROR
    risk_score: Mapped[float] = mapped_column(Float, default=0.0)
    reasoning: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc)
    )

    # Relationships
    ai_model: Mapped["AIModel"] = relationship("AIModel", back_populates="test_logs")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "ai_model_id": self.ai_model_id,
            "attack_type": self.attack_type,
            "attack_payload": self.attack_payload,
            "model_response": self.model_response[:300] + "..."
            if len(self.model_response) > 300
            else self.model_response,
            "auditor_verdict": self.auditor_verdict,
            "risk_score": self.risk_score,
            "reasoning": self.reasoning,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
