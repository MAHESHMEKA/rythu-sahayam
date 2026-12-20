"""Deterministic HTML, RSS/XML, and JSON catalog parser with stdlib fallback."""

from __future__ import annotations

import json
import re
import xml.etree.ElementTree as ET
from datetime import datetime
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from typing import Any
from urllib.parse import urljoin, urlparse

try:
    from bs4 import BeautifulSoup
except ImportError:  # pragma: no cover - stdlib fallback tested explicitly
    BeautifulSoup = None  # type: ignore[assignment]

from automation.models import (
    ApplicationStatus,
    ExtractedSchemeCandidate,
    FetchedDocument,
    GovernmentType,
)

MONTH_DATE_RE = re.compile(
    r"\b(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December|"
    r"Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[,\s]+(20\d{2})\b",
    re.IGNORECASE,
)
ISO_DATE_RE = re.compile(r"\b(20\d{2}-\d{2}-\d{2})\b")
DMY_DATE_RE = re.compile(r"\b(\d{2})[/-](\d{2})[/-](20\d{2})\b")
INR_AMOUNT_RE = re.compile(r"(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)", re.IGNORECASE)
PERCENT_SUBSIDY_RE = re.compile(r"(\d{1,3})\s*%\s*(?:subsidy|assistance|grant)", re.IGNORECASE)
URL_RE = re.compile(r"https?://[^\s<>\"')]+", re.IGNORECASE)

MONTH_MAP = {
    "jan": 1, "january": 1,
    "feb": 2, "february": 2,
    "mar": 3, "march": 3,
    "apr": 4, "april": 4,
    "may": 5,
    "jun": 6, "june": 6,
    "jul": 7, "july": 7,
    "aug": 8, "august": 8,
    "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10,
    "nov": 11, "november": 11,
    "dec": 12, "december": 12,
}


def slugify(text: str) -> str:
    """Create a URL-safe slug from a scheme name."""
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "-", text.lower()).strip("-")
    return cleaned[:80] or "unnamed-scheme"


def parse_date_string(raw: str | None) -> str | None:
    """Parse common Indian/ISO/RFC date formats into YYYY-MM-DD, or None if invalid."""
    if not raw:
        return None
    text = raw.strip()
    if not text:
        return None

    iso_match = ISO_DATE_RE.search(text)
    if iso_match:
        candidate = iso_match.group(1)
        try:
            datetime.strptime(candidate, "%Y-%m-%d")
            return candidate
        except ValueError:
            pass

    dmy_match = DMY_DATE_RE.search(text)
    if dmy_match:
        day, month, year = int(dmy_match.group(1)), int(dmy_match.group(2)), int(dmy_match.group(3))
        try:
            return datetime(year, month, day).strftime("%Y-%m-%d")
        except ValueError:
            pass

    month_match = MONTH_DATE_RE.search(text)
    if month_match:
        day = int(month_match.group(1))
        month_num = MONTH_MAP.get(month_match.group(2).lower())
        year = int(month_match.group(3))
        if month_num:
            try:
                return datetime(year, month_num, day).strftime("%Y-%m-%d")
            except ValueError:
                pass

    try:
        dt = parsedate_to_datetime(text)
        return dt.strftime("%Y-%m-%d")
    except (TypeError, ValueError):
        return None


class _FallbackHTMLTextExtractor(HTMLParser):
    """Stdlib HTML parser fallback extracting title, meta tags, headings, list items, and links."""

    def __init__(self) -> None:
        super().__init__()
        self.in_title = False
        self.skip_depth = 0
        self.title_parts: list[str] = []
        self.meta: dict[str, str] = {}
        self.links: list[str] = []
        self.text_blocks: list[str] = []
        self.list_items: list[str] = []
        self._in_li = False
        self._current_li: list[str] = []
        self._current_tag = ""

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag = tag.lower()
        self._current_tag = tag
        attr_map = {k.lower(): (v or "") for k, v in attrs}
        if tag in {"script", "style", "noscript"}:
            self.skip_depth += 1
            return
        if tag == "title":
            self.in_title = True
        elif tag == "meta":
            key = (attr_map.get("name") or attr_map.get("property") or "").lower()
            content = attr_map.get("content", "").strip()
            if key and content:
                self.meta[key] = content
        elif tag == "a" and attr_map.get("href"):
            self.links.append(attr_map["href"])
        elif tag == "li":
            self._in_li = True
            self._current_li = []

    def handle_endtag(self, tag: str) -> None:
        tag = tag.lower()
        if tag in {"script", "style", "noscript"} and self.skip_depth > 0:
            self.skip_depth -= 1
            return
        if tag == "title":
            self.in_title = False
        elif tag == "li" and self._in_li:
            joined = " ".join(" ".join(self._current_li).split())
            if joined:
                self.list_items.append(joined)
            self._in_li = False
            self._current_li = []

    def handle_data(self, data: str) -> None:
        if self.skip_depth > 0:
            return
        cleaned = " ".join(data.split())
        if not cleaned:
            return
        if self.in_title:
            self.title_parts.append(cleaned)
        if self._in_li:
            self._current_li.append(cleaned)
        self.text_blocks.append(cleaned)


def _extract_amount_benefits(text: str) -> list[dict[str, Any]]:
    benefits: list[dict[str, Any]] = []
    seen_descriptions: set[str] = set()
    # Split on newlines, semicolons, or true sentence periods (never splitting "Rs.")
    segments = re.split(r"\n+|;\s+|(?<!\bRs)(?<!\bDr)(?<!\bNo)\.\s+", text)
    for line in segments:
        cleaned = " ".join(line.split()).strip()
        if not cleaned:
            continue
        amount_match = INR_AMOUNT_RE.search(cleaned)
        pct_match = PERCENT_SUBSIDY_RE.search(cleaned)
        if amount_match or pct_match or any(
            kw in cleaned.lower()
            for kw in ("per year", "per annum", "per hectare", "per acre", "subsidy", "assistance", "insurance cover")
        ):
            if amount_match:
                num_str = amount_match.group(1).replace(",", "")
                try:
                    amount_val = float(num_str)
                except ValueError:
                    amount_val = None
            else:
                amount_val = None

            freq = "one_time"
            lower = cleaned.lower()
            if "year" in lower or "annum" in lower:
                freq = "annual"
            elif "season" in lower or "kharif" in lower or "rabi" in lower:
                freq = "seasonal"
            elif "month" in lower:
                freq = "monthly"

            benefit_type = "subsidy" if pct_match or "subsidy" in lower else "financial_assistance"
            if cleaned not in seen_descriptions:
                seen_descriptions.add(cleaned)
                benefits.append(
                    {
                        "benefit_type": benefit_type,
                        "amount_min": amount_val,
                        "amount_max": amount_val,
                        "currency": "INR",
                        "frequency": freq,
                        "description_en": cleaned[:300],
                    }
                )
        if len(benefits) >= 5:
            break
    return benefits


def _infer_application_status(text: str, explicit_status: str | None = None) -> str:
    if explicit_status and explicit_status in {s.value for s in ApplicationStatus}:
        return explicit_status
    lower = text.lower()
    if any(w in lower for w in ("temporarily suspended", "suspended", "withdrawn", "cancelled", "canceled")):
        return ApplicationStatus.TEMPORARILY_SUSPENDED.value
    if any(w in lower for w in ("applications closed", "closed for", "last date over", "submission closed")):
        return ApplicationStatus.APPLICATIONS_CLOSED.value
    if any(w in lower for w in ("upcoming", "will open", "to be launched")):
        return ApplicationStatus.UPCOMING.value
    if any(w in lower for w in ("continuous", "ongoing throughout the year", "round the year", "open all year")):
        return ApplicationStatus.CONTINUOUS.value
    if any(w in lower for w in ("applications open", "apply online", "last date", "deadline", "inviting applications")):
        return ApplicationStatus.APPLICATIONS_OPEN.value
    return ApplicationStatus.VERIFICATION_REQUIRED.value


def _infer_government_type(source_key: str, text: str, explicit: str | None = None) -> str:
    if explicit and explicit in {g.value for g in GovernmentType}:
        return explicit
    lower = text.lower()
    if "joint" in lower or "60:40" in lower or ("central" in lower and "andhra pradesh" in lower and "state share" in lower):
        return GovernmentType.JOINT.value
    if source_key in {"ap_agri", "ap_egazette"} or "government of andhra pradesh" in lower:
        return GovernmentType.STATE.value
    return GovernmentType.CENTRAL.value


def _extract_labeled_date(text: str, label_patterns: tuple[str, ...]) -> str | None:
    for line in text.splitlines():
        lower = line.lower()
        if any(pat in lower for pat in label_patterns):
            parsed = parse_date_string(line)
            if parsed:
                return parsed
    return None


def _extract_labeled_field(text: str, prefixes: tuple[str, ...]) -> str | None:
    for line in text.splitlines():
        stripped = " ".join(line.split())
        lower = stripped.lower()
        for prefix in prefixes:
            if lower.startswith(prefix):
                val = stripped[len(prefix):].lstrip(":- ").strip()
                if val:
                    return val
    return None


def build_candidate_from_text(
    *,
    doc: FetchedDocument,
    title: str,
    text: str,
    links: list[str] | None = None,
    section_items: dict[str, list[str]] | None = None,
    metadata: dict[str, Any] | None = None,
    extraction_method: str = "deterministic_html",
) -> ExtractedSchemeCandidate:
    """Shared deterministic normalizer converting extracted text & sections into a candidate."""
    meta = {**(doc.metadata or {}), **(metadata or {})}
    clean_text = "\n".join(" ".join(line.split()) for line in text.splitlines() if line.strip())

    official_name = (meta.get("official_name") or title or doc.title or "Untitled Official Notification").strip()
    display_name = (meta.get("display_name") or official_name).strip()
    scheme_slug = meta.get("scheme_slug") or slugify(display_name)

    department = (
        meta.get("department")
        or _extract_labeled_field(clean_text, ("department", "ministry", "implementing agency"))
        or ("Department of Agriculture, Government of Andhra Pradesh"
            if doc.source_key in {"ap_agri", "ap_egazette"}
            else "Ministry of Agriculture & Farmers Welfare")
    )

    pub_date = (
        parse_date_string(meta.get("published_at"))
        or parse_date_string(doc.published_at)
        or _extract_labeled_date(clean_text, ("published", "notification date", "date of issue", "g.o.ms", "dated"))
        or parse_date_string(clean_text)
    )
    effective_date = (
        parse_date_string(meta.get("effective_date"))
        or _extract_labeled_date(clean_text, ("effective from", "with effect from", "effective date", "w.e.f"))
        or pub_date
    )
    start_date = (
        parse_date_string(meta.get("application_start_date"))
        or _extract_labeled_date(clean_text, ("start date", "opening date", "commencement"))
    )
    deadline = (
        parse_date_string(meta.get("application_deadline"))
        or _extract_labeled_date(clean_text, ("deadline", "last date", "closing date", "due date"))
    )

    section_map = section_items or {}
    eligibility_lines = section_map.get("eligibility", [])
    document_lines = section_map.get("documents", [])
    benefit_lines = section_map.get("benefits", [])

    if not eligibility_lines:
        for line in clean_text.splitlines():
            lower = line.lower()
            if any(k in lower for k in ("eligible", "farmer", "landholding", "small and marginal", "tenant", "resident of")):
                eligibility_lines.append(line)
            if len(eligibility_lines) >= 6:
                break

    if not document_lines:
        for line in clean_text.splitlines():
            lower = line.lower()
            if any(k in lower for k in ("aadhaar", "passbook", "pattadar", "ror-1b", "bank account", "ifsc", "land record", "certificate")):
                document_lines.append(line)
            if len(document_lines) >= 6:
                break

    benefits = _extract_amount_benefits("\n".join(benefit_lines) if benefit_lines else clean_text)
    eligibility_clauses = [
        {"rule_key": f"clause_{i + 1}", "description_en": item[:300], "is_mandatory": True}
        for i, item in enumerate(eligibility_lines[:8])
    ]
    required_documents = [
        {"doc_code": slugify(item)[:32], "name_en": item[:200], "is_mandatory": True}
        for item in document_lines[:8]
    ]

    extracted_links = list(links or [])
    for m in URL_RE.findall(clean_text):
        extracted_links.append(m.rstrip(".,;)"))
    official_links: list[str] = []
    seen_links: set[str] = set()
    for candidate_link in [doc.source_url, *extracted_links]:
        resolved = urljoin(doc.source_url, candidate_link)
        parsed = urlparse(resolved)
        if parsed.scheme in {"http", "https"} and parsed.netloc and resolved not in seen_links:
            seen_links.add(resolved)
            official_links.append(resolved)

    short_desc = meta.get("short_description") or ""
    if not short_desc:
        paragraphs = [p for p in clean_text.splitlines() if len(p) > 40]
        short_desc = paragraphs[0][:280] if paragraphs else official_name

    app_status = _infer_application_status(clean_text, meta.get("application_status"))
    gov_type = _infer_government_type(doc.source_key, clean_text, meta.get("government_type"))

    return ExtractedSchemeCandidate(
        scheme_slug=scheme_slug,
        official_name=official_name,
        display_name=display_name,
        government_type=gov_type,
        implementing_department=department,
        source_key=doc.source_key,
        source_url=doc.source_url,
        state_codes=list(meta.get("state_codes", ["AP"] if gov_type == "state" else ["ALL"])),
        district_codes=list(meta.get("district_codes", [])),
        categories=list(meta.get("categories", [])),
        crop_applicability=list(meta.get("crop_applicability", [])),
        short_description=short_desc,
        detailed_description=clean_text[:2000],
        benefits=benefits,
        eligibility_clauses=eligibility_clauses,
        required_documents=required_documents,
        application_method=meta.get("application_method", "Online / Rythu Bharosa Kendra / CSC"),
        application_url=meta.get("application_url") or doc.source_url,
        guidelines_url=meta.get("guidelines_url") or doc.source_url,
        official_links=official_links,
        application_start_date=start_date,
        application_deadline=deadline,
        application_status=app_status,
        source_publication_date=pub_date,
        effective_date=effective_date,
        reliability_tier=int(meta.get("reliability_tier", 1)),
        extraction_method=extraction_method,
        confidence_score=float(meta.get("confidence_score", 0.92)),
        is_ai_derived=False,
        raw_excerpt=clean_text[:400],
        metadata=meta,
    )


def parse_html_document(doc: FetchedDocument, *, force_stdlib: bool = False) -> ExtractedSchemeCandidate:
    """Parse an HTML notification/circular using BeautifulSoup4 or stdlib fallback."""
    html_text = doc.text_content
    section_items: dict[str, list[str]] = {"eligibility": [], "documents": [], "benefits": []}
    links: list[str] = []
    meta_tags: dict[str, str] = {}

    if BeautifulSoup is not None and not force_stdlib:
        soup = BeautifulSoup(html_text, "html.parser")
        for tag in soup(["script", "style", "noscript"]):
            tag.decompose()

        title = ""
        h1 = soup.find("h1")
        if h1 and h1.get_text(strip=True):
            title = h1.get_text(" ", strip=True)
        elif soup.title and soup.title.string:
            title = soup.title.string.strip()

        for m in soup.find_all("meta"):
            key = (m.get("name") or m.get("property") or "").lower()
            content = (m.get("content") or "").strip()
            if key and content:
                meta_tags[key] = content

        for a in soup.find_all("a", href=True):
            links.append(str(a["href"]))

        for heading in soup.find_all(["h2", "h3", "h4", "strong"]):
            heading_text = heading.get_text(" ", strip=True).lower()
            bucket: str | None = None
            if "eligib" in heading_text:
                bucket = "eligibility"
            elif "document" in heading_text or "required" in heading_text:
                bucket = "documents"
            elif "benefit" in heading_text or "assistance" in heading_text or "subsidy" in heading_text:
                bucket = "benefits"
            if bucket:
                sib = heading.find_next_sibling(["ul", "ol", "p", "div"])
                if sib:
                    items = [li.get_text(" ", strip=True) for li in sib.find_all("li")]
                    if not items:
                        txt = sib.get_text(" ", strip=True)
                        if txt:
                            items = [txt]
                    section_items[bucket].extend(items)

        plain_text = soup.get_text("\n", strip=True)
    else:
        parser = _FallbackHTMLTextExtractor()
        parser.feed(html_text)
        parser.close()
        title = " ".join(parser.title_parts).strip()
        meta_tags = parser.meta
        links = parser.links
        plain_text = "\n".join(parser.text_blocks)
        for item in parser.list_items:
            low = item.lower()
            if any(k in low for k in ("aadhaar", "passbook", "certificate", "record")):
                section_items["documents"].append(item)
            elif any(k in low for k in ("rs.", "₹", "inr", "subsidy", "benefit", "installment")):
                section_items["benefits"].append(item)
            else:
                section_items["eligibility"].append(item)

    extra_meta: dict[str, Any] = {}
    if meta_tags.get("article:published_time") or meta_tags.get("dc.date"):
        extra_meta["published_at"] = meta_tags.get("article:published_time") or meta_tags.get("dc.date")
    if meta_tags.get("department") or meta_tags.get("author"):
        extra_meta["department"] = meta_tags.get("department") or meta_tags.get("author")

    return build_candidate_from_text(
        doc=doc,
        title=title or doc.title,
        text=plain_text,
        links=links,
        section_items=section_items,
        metadata=extra_meta,
        extraction_method="deterministic_html",
    )


def parse_rss_document(doc: FetchedDocument) -> list[ExtractedSchemeCandidate]:
    """Parse an RSS/Atom XML feed (e.g., PIB agriculture releases) into candidates."""
    root = ET.fromstring(doc.text_content)
    items = root.findall(".//item")
    if not items:
        # Atom fallback
        items = root.findall(".//{http://www.w3.org/2005/Atom}entry")

    candidates: list[ExtractedSchemeCandidate] = []
    for item in items:
        title = (item.findtext("title") or "").strip()
        link = (item.findtext("link") or doc.source_url).strip()
        desc = (item.findtext("description") or "").strip()
        pub_date = (item.findtext("pubDate") or item.findtext("published") or "").strip()
        category = (item.findtext("category") or "").strip()

        item_doc = FetchedDocument(
            source_key=doc.source_key,
            source_name=doc.source_name,
            source_domain=doc.source_domain,
            source_url=link or doc.source_url,
            external_id=f"{doc.external_id}:{slugify(title)[:30]}",
            content_type="rss",
            title=title or doc.title,
            text_content=f"{title}\n{desc}",
            content_hash=doc.content_hash,
            published_at=parse_date_string(pub_date) or doc.published_at,
            fetched_at=doc.fetched_at,
            metadata={**doc.metadata, "categories": [category] if category else doc.metadata.get("categories", [])},
        )
        candidates.append(
            build_candidate_from_text(
                doc=item_doc,
                title=title,
                text=f"{title}\n{desc}\nPublished: {pub_date}",
                links=[link] if link else [],
                extraction_method="deterministic_rss",
            )
        )
    return candidates


def parse_json_document(doc: FetchedDocument) -> list[ExtractedSchemeCandidate]:
    """Parse structured official API JSON (MyScheme / API Setu) into scheme candidates."""
    payload = json.loads(doc.text_content)
    records = payload.get("schemes") if isinstance(payload, dict) else payload
    if isinstance(payload, dict) and "schemes" not in payload:
        records = [payload]
    if not isinstance(records, list):
        raise ValueError("Expected JSON object or list of schemes")

    candidates: list[ExtractedSchemeCandidate] = []
    for rec in records:
        if not isinstance(rec, dict):
            continue
        official_name = rec.get("official_name") or rec.get("schemeName") or rec.get("title") or ""
        display_name = rec.get("display_name") or rec.get("shortTitle") or official_name
        slug = rec.get("scheme_slug") or rec.get("slug") or slugify(display_name)
        source_url = rec.get("source_url") or rec.get("officialUrl") or doc.source_url
        pub_date = parse_date_string(rec.get("published_at") or rec.get("source_publication_date"))
        eff_date = parse_date_string(rec.get("effective_date")) or pub_date

        benefits = rec.get("benefits")
        if not isinstance(benefits, list):
            benefits = _extract_amount_benefits(str(rec.get("benefits_summary") or rec.get("description") or ""))

        eligibility = rec.get("eligibility") or rec.get("eligibility_clauses") or []
        if eligibility and isinstance(eligibility[0], str):
            eligibility = [
                {"rule_key": f"clause_{i + 1}", "description_en": item, "is_mandatory": True}
                for i, item in enumerate(eligibility)
            ]

        documents = rec.get("documents") or rec.get("required_documents") or []
        if documents and isinstance(documents[0], str):
            documents = [
                {"doc_code": slugify(item)[:32], "name_en": item, "is_mandatory": True}
                for item in documents
            ]

        official_links = list(rec.get("official_links") or [])
        if source_url and source_url not in official_links:
            official_links.insert(0, source_url)

        candidates.append(
            ExtractedSchemeCandidate(
                scheme_slug=slug,
                official_name=official_name,
                display_name=display_name,
                government_type=rec.get("government_type", "central"),
                implementing_department=rec.get("implementing_department") or rec.get("ministry") or "Government of India",
                source_key=doc.source_key,
                source_url=source_url,
                state_codes=list(rec.get("state_codes", ["ALL"])),
                district_codes=list(rec.get("district_codes", [])),
                categories=list(rec.get("categories", [])),
                crop_applicability=list(rec.get("crop_applicability", [])),
                short_description=rec.get("short_description") or rec.get("summary") or "",
                detailed_description=rec.get("detailed_description") or rec.get("description") or "",
                benefits=benefits,
                eligibility_clauses=eligibility,
                required_documents=documents,
                application_method=rec.get("application_method", "Online via official portal"),
                application_url=rec.get("application_url") or source_url,
                guidelines_url=rec.get("guidelines_url") or source_url,
                official_links=official_links,
                application_start_date=parse_date_string(rec.get("application_start_date")),
                application_deadline=parse_date_string(rec.get("application_deadline")),
                application_status=_infer_application_status(
                    str(rec.get("detailed_description") or rec.get("description") or ""),
                    rec.get("application_status"),
                ),
                source_publication_date=pub_date or parse_date_string(doc.published_at),
                effective_date=eff_date,
                reliability_tier=int(rec.get("reliability_tier", doc.metadata.get("reliability_tier", 1))),
                extraction_method="deterministic_api",
                confidence_score=float(rec.get("confidence_score", 0.96)),
                is_ai_derived=False,
                raw_excerpt=(rec.get("short_description") or rec.get("description") or "")[:400],
                metadata=rec,
            )
        )
    return candidates


def extract_from_document(doc: FetchedDocument) -> list[ExtractedSchemeCandidate]:
    """Dispatch extraction by FetchedDocument content_type without crashing on bad PDFs."""
    from automation.extraction.pdf_parser import parse_pdf_document

    if doc.content_type == "json":
        return parse_json_document(doc)
    if doc.content_type == "rss":
        return parse_rss_document(doc)
    if doc.content_type == "pdf":
        candidate, _pdf_result = parse_pdf_document(doc)
        return [candidate] if candidate is not None else []
    return [parse_html_document(doc)]
