"""Command-line entry point for Rythu Sahayam government scheme intelligence pipeline."""

from __future__ import annotations

import argparse
import json
import logging
import sys
from pathlib import Path
from typing import Any

from automation.config import AutomationConfig
from automation.synchronization.pipeline import SchemeIntelligencePipeline
from automation.synchronization.supabase_sync import format_report_markdown


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="python -m automation.cli",
        description="Rythu Sahayam Government Scheme Intelligence & Synchronization Pipeline",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        default=False,
        help="Run pipeline without mutating Supabase database (default if --live-sync is omitted).",
    )
    parser.add_argument(
        "--live-sync",
        action="store_true",
        default=False,
        help="Write snapshots, diffs, evidence, and pending review rows to Supabase via SUPABASE_SECRET_KEY.",
    )
    parser.add_argument(
        "--fixtures",
        action="store_true",
        default=False,
        help="Run offline against local fixtures under automation/fixtures/.",
    )
    parser.add_argument(
        "--fixtures-dir",
        type=Path,
        default=None,
        help="Optional custom path to fixtures directory.",
    )
    parser.add_argument(
        "--baseline",
        type=Path,
        default=None,
        help="Optional JSON file of baseline scheme snapshots for diff comparison.",
    )
    parser.add_argument(
        "--sources",
        nargs="*",
        default=None,
        help="Optional list of source connector keys to run (e.g., myscheme central_agri ap_agri).",
    )
    parser.add_argument(
        "--write-reports",
        action="store_true",
        default=False,
        help="Write JSON and Markdown report files into automation/reports/.",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        default=False,
        help="Print full JSON report to stdout instead of Markdown summary.",
    )
    parser.add_argument(
        "--no-translations",
        action="store_true",
        default=False,
        help="Skip generating awaiting_review translation draft candidates.",
    )
    parser.add_argument(
        "--log-level",
        default="WARNING",
        choices=["DEBUG", "INFO", "WARNING", "ERROR"],
        help="Logging verbosity level.",
    )
    return parser


def _load_baseline_file(path: Path | None, fixtures_dir: Path, use_fixtures: bool) -> dict[str, Any]:
    if path is not None:
        return json.loads(path.read_text(encoding="utf-8"))
    if use_fixtures:
        default_baseline = fixtures_dir / "baseline_schemes.json"
        if default_baseline.exists():
            return json.loads(default_baseline.read_text(encoding="utf-8"))
    return {}


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    logging.basicConfig(
        level=getattr(logging, args.log_level),
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    )

    # Safe default: dry_run is True unless --live-sync is explicitly requested without --dry-run
    live_sync = bool(args.live_sync and not args.dry_run)
    dry_run = not live_sync

    try:
        config = AutomationConfig.from_env(
            dry_run=dry_run,
            use_fixtures=bool(args.fixtures),
            live_sync=live_sync,
            fixtures_dir=args.fixtures_dir,
        )
        config.validate()
    except Exception as exc:
        print(f"Configuration error: {exc}", file=sys.stderr)
        return 2

    baseline_snapshots = _load_baseline_file(
        args.baseline,
        config.fixtures_dir,
        config.use_fixtures,
    )

    pipeline = SchemeIntelligencePipeline(config)
    report = pipeline.run(
        source_keys=args.sources,
        baseline_snapshots=baseline_snapshots,
        generate_translations=not args.no_translations,
        write_report_files=bool(args.write_reports),
    )

    if args.json:
        print(json.dumps(report.to_dict(), indent=2, ensure_ascii=False))
    else:
        print(format_report_markdown(report))

    if report.status == "failed":
        return 1
    return 0


if __name__ == "__main__":  # pragma: no cover
    raise SystemExit(main())
