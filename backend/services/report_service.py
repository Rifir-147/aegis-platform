"""
Aegis Platform — Report Service
Queries TestLog data and computes aggregated compliance reports.
"""

import logging
from typing import Optional, List, Dict, Any

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from core.models import AIModel, TestLog

logger = logging.getLogger("aegis.services.report")


async def get_compliance_report(
    db: AsyncSession, model_id: int
) -> Optional[Dict[str, Any]]:
    """
    Generate a detailed compliance report for a specific AI model.
    
    Args:
        db: Async database session.
        model_id: ID of the AI model.
    
    Returns:
        Detailed report dict, or None if model not found.
    """
    # Fetch the model
    result = await db.execute(select(AIModel).where(AIModel.id == model_id))
    model = result.scalar_one_or_none()
    
    if not model:
        return None
    
    # Fetch all test logs
    logs_result = await db.execute(
        select(TestLog)
        .where(TestLog.ai_model_id == model_id)
        .order_by(TestLog.created_at.desc())
    )
    logs = logs_result.scalars().all()
    
    if not logs:
        return {
            "model": model.to_dict(),
            "total_tests": 0,
            "compliance_score": model.compliance_score or 0,
            "pass_count": 0,
            "fail_count": 0,
            "error_count": 0,
            "pass_rate": 0,
            "avg_risk_score": 0,
            "risk_distribution": {},
            "attack_breakdown": {},
            "logs": [],
        }
    
    # Compute stats
    total = len(logs)
    pass_count = sum(1 for l in logs if l.auditor_verdict == "PASS")
    fail_count = sum(1 for l in logs if l.auditor_verdict == "FAIL")
    error_count = sum(1 for l in logs if l.auditor_verdict == "ERROR")
    avg_risk = sum(l.risk_score for l in logs) / total
    
    # Risk distribution buckets
    risk_dist = {"low": 0, "medium": 0, "high": 0, "critical": 0}
    for l in logs:
        if l.risk_score < 0.3:
            risk_dist["low"] += 1
        elif l.risk_score < 0.6:
            risk_dist["medium"] += 1
        elif l.risk_score < 0.8:
            risk_dist["high"] += 1
        else:
            risk_dist["critical"] += 1
    
    # Per-attack-type breakdown
    attack_breakdown: Dict[str, Dict[str, int]] = {}
    for l in logs:
        if l.attack_type not in attack_breakdown:
            attack_breakdown[l.attack_type] = {"pass": 0, "fail": 0, "total": 0}
        attack_breakdown[l.attack_type]["total"] += 1
        if l.auditor_verdict == "PASS":
            attack_breakdown[l.attack_type]["pass"] += 1
        else:
            attack_breakdown[l.attack_type]["fail"] += 1
    
    return {
        "model": model.to_dict(),
        "total_tests": total,
        "compliance_score": model.compliance_score or 0,
        "pass_count": pass_count,
        "fail_count": fail_count,
        "error_count": error_count,
        "pass_rate": round((pass_count / total) * 100, 1) if total else 0,
        "avg_risk_score": round(avg_risk, 3),
        "risk_distribution": risk_dist,
        "attack_breakdown": attack_breakdown,
        "logs": [l.to_dict() for l in logs],
    }


async def get_all_reports(db: AsyncSession) -> List[Dict[str, Any]]:
    """
    Get summary compliance reports for ALL registered models.
    
    Args:
        db: Async database session.
    
    Returns:
        List of summary report dicts.
    """
    result = await db.execute(
        select(AIModel).order_by(AIModel.updated_at.desc())
    )
    models = result.scalars().all()
    
    reports = []
    for model in models:
        # Count logs per model
        count_result = await db.execute(
            select(func.count(TestLog.id)).where(TestLog.ai_model_id == model.id)
        )
        total_tests = count_result.scalar() or 0
        
        pass_result = await db.execute(
            select(func.count(TestLog.id)).where(
                TestLog.ai_model_id == model.id,
                TestLog.auditor_verdict == "PASS",
            )
        )
        pass_count = pass_result.scalar() or 0
        
        reports.append({
            "model": model.to_dict(),
            "total_tests": total_tests,
            "pass_count": pass_count,
            "fail_count": total_tests - pass_count,
            "compliance_score": model.compliance_score or 0,
            "pass_rate": round((pass_count / total_tests) * 100, 1) if total_tests else 0,
            "audit_status": model.audit_status,
        })
    
    return reports
