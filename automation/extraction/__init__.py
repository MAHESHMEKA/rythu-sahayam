"""Deterministic HTML/RSS/JSON, PDF, and optional schema-validated AI extractors."""

from automation.extraction.ai_extractor import AIExtractor, AIExtractionError
from automation.extraction.html_parser import (
    build_candidate_from_text,
    extract_from_document,
    parse_html_document,
    parse_json_document,
    parse_rss_document,
)
from automation.extraction.pdf_parser import PdfExtractionResult, extract_pdf_text, parse_pdf_document

__all__ = [
    "AIExtractionError",
    "AIExtractor",
    "PdfExtractionResult",
    "build_candidate_from_text",
    "extract_from_document",
    "extract_pdf_text",
    "parse_html_document",
    "parse_json_document",
    "parse_pdf_document",
    "parse_rss_document",
]
