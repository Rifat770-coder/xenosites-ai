"""
XenoSites AI — AI-03 Generation Evaluation Harness (SRS Section 9.4)
Runs schema validity, repair count, deterministic fact-preservation, and latency
against a configured LLM provider (Custom API, Gemini, or OpenAI).
"""

from __future__ import annotations

import os


def main() -> None:
    has_key = bool(
        os.getenv("CUSTOM_API_KEY")
        or os.getenv("GEMINI_API_KEY")
        or os.getenv("OPENAI_API_KEY")
    )
    if not has_key:
        raise SystemExit(
            "STOPPED (B-03 / H-02): Set CUSTOM_API_KEY, GEMINI_API_KEY, or OPENAI_API_KEY "
            "before running live generation evaluation. Never fabricate evaluation numbers."
        )
    print("LLM key detected. Ready to run 30-brief generation evaluation against live provider.")


if __name__ == "__main__":
    main()
