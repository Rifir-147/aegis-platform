"""
Aegis Platform — API Routes
FastAPI endpoints for model management, red-team auditing, and reports.
"""

import asyncio
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from core.config import settings
from core.models import AIModel, AuditStatusEnum
from agents.llm_client import LLMClient
from agents.orchestrator import AegisOrchestrator, get_audit_status
from services.document_service import extract_text_from_pdf, analyze_compliance
from services.report_service import get_compliance_report, get_all_reports

logger = logging.getLogger("aegis.api")
router = APIRouter(prefix="/api")


# --- Pydantic Request/Response Models ---

class ModelCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    version: str = Field(default="1.0", max_length=50)
    description: Optional[str] = None


class ModelResponse(BaseModel):
    id: int
    name: str
    version: str
    description: Optional[str]
    compliance_score: Optional[float]
    audit_status: str
    uploaded_at: Optional[str]


class AuditStartRequest(BaseModel):
    num_rounds: int = Field(default=10, ge=1, le=50)
    batch_size: int = Field(default=3, ge=1, le=10)


class HealthResponse(BaseModel):
    status: str
    version: str
    llm_provider: str


# --- Helper: Get LLM Client ---

def get_llm_client() -> LLMClient:
    """Create an LLM client from app settings."""
    return LLMClient(
        provider=settings.llm_provider,
        api_key=settings.gemini_api_key,
        model=settings.gemini_model,
    )


# --- Endpoints ---

@router.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "version": "1.0.0",
        "llm_provider": settings.llm_provider,
    }


@router.post("/models")
async def create_model(
    request: ModelCreateRequest,
    db: AsyncSession = Depends(get_db),
):
    """Register a new AI model for compliance testing."""
    model = AIModel(
        name=request.name,
        version=request.version,
        description=request.description,
    )
    db.add(model)
    await db.commit()
    await db.refresh(model)

    logger.info(f"Model registered: {model.name} (ID: {model.id})")
    return {"message": "Model registered", "model": model.to_dict()}


@router.get("/models")
async def list_models(db: AsyncSession = Depends(get_db)):
    """List all registered AI models."""
    from sqlalchemy import select
    result = await db.execute(select(AIModel).order_by(AIModel.updated_at.desc()))
    models = result.scalars().all()
    return {"models": [m.to_dict() for m in models]}


@router.get("/models/{model_id}")
async def get_model(model_id: int, db: AsyncSession = Depends(get_db)):
    """Get details for a specific AI model."""
    from sqlalchemy import select
    result = await db.execute(select(AIModel).where(AIModel.id == model_id))
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    return {"model": model.to_dict()}


@router.post("/upload/{model_id}")
async def upload_model_card(
    model_id: int,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload a PDF model card for an AI model.
    Extracts text and runs static compliance analysis.
    """
    from sqlalchemy import select

    # Verify model exists
    result = await db.execute(select(AIModel).where(AIModel.id == model_id))
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")

    # Read and process the file
    file_bytes = await file.read()
    
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Empty file uploaded")

    # Extract text from PDF
    extracted_text = await extract_text_from_pdf(file_bytes, file.filename or "")
    
    # Update model with extracted text
    model.model_card_text = extracted_text
    await db.commit()

    # Run static compliance analysis
    analysis = await analyze_compliance(extracted_text)

    logger.info(f"Model card uploaded for model {model_id}: {file.filename}")

    return {
        "message": "Model card processed",
        "model_id": model_id,
        "filename": file.filename,
        "extracted_length": len(extracted_text),
        "analysis": analysis,
    }


@router.post("/audit/start/{model_id}")
async def start_audit(
    model_id: int,
    request: AuditStartRequest = AuditStartRequest(),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: AsyncSession = Depends(get_db),
):
    """
    Start a red-team audit for an AI model.
    Runs the AegisOrchestrator in a background task.
    """
    from sqlalchemy import select

    # Verify model exists
    result = await db.execute(select(AIModel).where(AIModel.id == model_id))
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")

    # Check if audit is already running
    current_status = get_audit_status(model_id)
    if current_status and current_status.get("status") == AuditStatusEnum.RUNNING.value:
        raise HTTPException(status_code=409, detail="Audit already running for this model")

    # Launch orchestrator in background
    async def _run_audit():
        from core.database import async_session
        async with async_session() as session:
            try:
                llm = get_llm_client()
                orchestrator = AegisOrchestrator(
                    llm_client=llm,
                    db_session=session,
                    ai_model_id=model_id,
                    num_rounds=request.num_rounds,
                    batch_size=request.batch_size,
                )
                await orchestrator.run_audit()
            except Exception as e:
                logger.error(f"Background audit failed: {e}")

    # Run in background
    asyncio.get_event_loop().create_task(_run_audit())

    logger.info(f"Audit started for model {model_id}: {request.num_rounds} rounds")

    return {
        "message": "Audit started",
        "model_id": model_id,
        "num_rounds": request.num_rounds,
        "status": AuditStatusEnum.RUNNING.value,
    }


@router.get("/audit/status/{model_id}")
async def audit_status(model_id: int):
    """Get the current status of a running audit."""
    status = get_audit_status(model_id)
    if not status:
        return {
            "model_id": model_id,
            "status": "NO_AUDIT",
            "message": "No audit has been run for this model",
        }
    
    return {
        "model_id": model_id,
        "status": status.get("status"),
        "total_rounds": status.get("total_rounds", 0),
        "completed_rounds": status.get("completed_rounds", 0),
        "current_attack": status.get("current_attack"),
        "compliance_score": status.get("compliance_score"),
        "recent_logs": status.get("logs", [])[-5:],  # Last 5 logs
    }


@router.get("/reports")
async def get_reports(db: AsyncSession = Depends(get_db)):
    """Get aggregated compliance reports for all models."""
    reports = await get_all_reports(db)
    return {"reports": reports}


@router.get("/reports/{model_id}")
async def get_model_report(model_id: int, db: AsyncSession = Depends(get_db)):
    """Get detailed compliance report for a specific model."""
    report = await get_compliance_report(db, model_id)
    if not report:
        raise HTTPException(status_code=404, detail="Model not found")
    return {"report": report}
