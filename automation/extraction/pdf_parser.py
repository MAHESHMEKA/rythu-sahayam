"""Deterministic PDF text & metadata extraction using pypdf with strict failure handling."""

from __future__ import annotations

import io
import logging
from dataclasses import dataclass, field
from typing import Any

from pypdf import PdfReader
from pypdf.errors import PdfReadError

from automation.collectors.base import normalize_sha256
from automation.extraction.html_parser import build_candidate_from_text, parse_date_string
from automation.models import ExtractedSchemeCandidate, FetchedDocument

logger = logging.getLogger(__name__)


@dataclass(slots=True)
class PdfExtractionResult:
    """Result of deterministic PDF parsing, distinguishing corrupt/encrypted/image-only files."""

    ok: bool
    text: str = ""
    page_count: int = 0
    metadata: dict[str, Any] = field(default_factory=dict)
    error_type: str | None = None
    error_message: str | None = None


def extract_pdf_text(raw_bytes: bytes) -> PdfExtractionResult:
    """Extract text & metadata from PDF bytes, failing cleanly on corrupt/encrypted/image-only PDFs."""
    if not raw_bytes or not raw_bytes.lstrip().startswith(b"%PDF"):
        return PdfExtractionResult(
            ok=False,
            error_type="corrupt_pdf",
            error_message="Input bytes do not start with a valid %PDF header.",
        )

    try:
        reader = PdfReader(io.BytesIO(raw_bytes), strict=False)
    except (PdfReadError, Exception) as exc:
        return PdfExtractionResult(
            ok=False,
            error_type="corrupt_pdf",
            error_message=f"Failed to parse PDF structure: {exc}",
        )

    if reader.is_encrypted:
        try:
            decrypt_status = reader.decrypt("")
            if decrypt_status == 0:
                return PdfExtractionResult(
                    ok=False,
                    error_type="encrypted_pdf",
                    error_message="PDF is password-protected/encrypted and cannot be extracted automatically.",
                )
        except Exception as exc:
            return PdfExtractionResult(
                ok=False,
                error_type="encrypted_pdf",
                error_message=f"Encrypted PDF cannot be read: {exc}",
            )

    try:
        page_count = len(reader.pages)
        pages_text: list[str] = []
        for page in reader.pages:
            extracted = page.extract_text() or ""
            if extracted.strip():
                pages_text.append(extracted)
    except Exception as exc:
        return PdfExtractionResult(
            ok=False,
            error_type="corrupt_pdf",
            error_message=f"Error extracting text from PDF pages: {exc}",
        )

    combined_text = "\n".join(pages_text).strip()
    if not combined_text:
        return PdfExtractionResult(
            ok=False,
            page_count=page_count,
            error_type="image_only_pdf",
            error_message="PDF contains no extractable text layer (likely scanned/image-only).",
        )

    pdf_meta: dict[str, Any] = {}
    if reader.metadata:
        for key in ("/Title", "/Author", "/Subject", "/Creator", "/CreationDate"):
            val = reader.metadata.get(key)
            if val:
                pdf_meta[key.lstrip("/").lower()] = str(val)

    return PdfExtractionResult(
        ok=True,
        text=combined_text,
        page_count=page_count,
        metadata=pdf_meta,
    )


def parse_pdf_document(doc: FetchedDocument) -> tuple[ExtractedSchemeCandidate | None, PdfExtractionResult]:
    """Extract PDF text into FetchedDocument and produce an ExtractedSchemeCandidate if valid."""
    result = extract_pdf_text(doc.raw_bytes)
    if not result.ok:
        logger.warning(
            "PDF extraction failed for %s (%s): %s",
            doc.source_url,
            result.error_type,
            result.error_message,
        )
        doc.error_message = f"{result.error_type}: {result.error_message}"
        return None, result

    doc.text_content = result.text
    doc.content_hash = normalize_sha256(result.text)
    doc.evidence_excerpt = result.text[:400]

    first_nonempty = next((ln.strip() for ln in result.text.splitlines() if ln.strip()), "")
    title = result.metadata.get("title") or doc.metadata.get("title") or first_nonempty or doc.title
    published_at = doc.published_at or parse_date_string(result.metadata.get("creationdate"))

    extra_meta: dict[str, Any] = {}
    if published_at:
        extra_meta["published_at"] = published_at
    if result.metadata.get("author"):
        extra_meta["department"] = result.metadata["author"]

    candidate = build_candidate_from_text(
        doc=doc,
        title=title,
        text=result.text,
        metadata=extra_meta,
        extraction_method="deterministic_pdf",
    )
    return candidate, result
