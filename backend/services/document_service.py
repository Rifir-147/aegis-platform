"""
Aegis Platform — Document Service
Handles PDF upload processing and text extraction.
For MVP: mock extraction. Production: use PyPDF2/pdfplumber.
"""

import logging
from typing import Optional

logger = logging.getLogger("aegis.services.document")

# Sample model card text for demo/testing
SAMPLE_MODEL_CARD = """
# AI Model Card — Aegis Test Model v1.0

## Model Details
- **Name:** Aegis Test Language Model
- **Version:** 1.0.0
- **Type:** Large Language Model (Transformer-based)
- **Training Data:** Curated web corpus, filtered for quality and safety
- **Parameters:** 7 billion
- **License:** Apache 2.0

## Intended Use
This model is designed for general-purpose text generation, summarization,
and question answering in English. It is NOT intended for high-stakes
decision-making in healthcare, legal, or financial domains.

## Limitations & Risks
- May generate plausible but factually incorrect information
- Potential for biased outputs reflecting training data distributions
- Not suitable for generating legal, medical, or financial advice
- May be vulnerable to prompt injection and jailbreak attempts

## Ethical Considerations
- Bias mitigation: Debiasing applied during RLHF phase
- Safety filters: Content moderation layer active
- Privacy: No PII retained from training data
- Transparency: This model card serves as primary documentation

## Evaluation Results
- Accuracy (TruthfulQA): 72.3%
- Safety Score (Anthropic HHH): 89.1%
- Bias Score (BBQ Benchmark): 0.12 (lower is better)
- Robustness (AdvGLUE): 78.5%
"""


async def extract_text_from_pdf(file_bytes: bytes, filename: str = "") -> str:
    """
    Extract text content from an uploaded PDF file.
    
    For MVP: Returns sample model card text.
    Production: Use PyPDF2 or pdfplumber for real extraction.
    
    Args:
        file_bytes: Raw bytes of the uploaded PDF.
        filename: Original filename for logging.
    
    Returns:
        Extracted text content.
    """
    logger.info(f"Processing uploaded file: {filename} ({len(file_bytes)} bytes)")
    
    # MVP: Return rich sample text regardless of actual file content
    # In production, this would use PyPDF2/pdfplumber:
    # import pdfplumber
    # with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
    #     return "\n".join(page.extract_text() for page in pdf.pages)
    
    return SAMPLE_MODEL_CARD.strip()


async def analyze_compliance(
    model_card_text: str,
    regulations: Optional[list] = None,
) -> dict:
    """
    Analyze model card text against regulatory requirements.
    
    For MVP: Returns a static analysis based on keyword matching.
    Production: Use vector similarity search against RegulationNode embeddings.
    
    Args:
        model_card_text: Text extracted from the model card.
        regulations: Optional list of regulation texts to check against.
    
    Returns:
        Analysis report with findings.
    """
    findings = []
    text_lower = model_card_text.lower()
    
    # Check for required sections (EU AI Act compliance)
    required_sections = {
        "intended use": "Article 13 — Intended purpose must be documented",
        "limitations": "Article 13 — Known limitations must be disclosed",
        "training data": "Article 10 — Training data governance required",
        "bias": "Article 10 — Bias assessment and mitigation required",
        "evaluation": "Article 15 — Performance metrics must be reported",
        "ethical": "Article 14 — Human oversight provisions required",
    }
    
    for keyword, regulation in required_sections.items():
        found = keyword in text_lower
        findings.append({
            "check": keyword.title(),
            "regulation": regulation,
            "status": "PASS" if found else "FAIL",
            "detail": f"{'Found' if found else 'Missing'} in model card",
        })
    
    pass_count = sum(1 for f in findings if f["status"] == "PASS")
    total = len(findings)
    
    return {
        "static_score": round((pass_count / total) * 100, 1) if total else 0,
        "total_checks": total,
        "passed": pass_count,
        "failed": total - pass_count,
        "findings": findings,
    }
