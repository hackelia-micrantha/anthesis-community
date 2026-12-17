#!/usr/bin/env python3
"""Validate the static Anthesis public-site content contract."""

from __future__ import annotations

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit


REPO_ROOT = Path(__file__).resolve().parents[1]
WEB_ROOT = REPO_ROOT / "web"
INDEX_PATH = WEB_ROOT / "index.html"
BRIEF_PATH = WEB_ROOT / "project-brief.html"
APP_PATH = WEB_ROOT / "app.js"
PROOF_CSS_PATH = WEB_ROOT / "proof.css"

INTEGRATION_MODES = (
    "Tool wrapper / invoke",
    "MCP mediation",
    "Gateway / sidecar",
    "Capability tokens",
    "SDK wrapper",
    "Sandboxed runtime",
)

MATURITY_LABELS = (
    "Runnable now",
    "Reference integration",
    "In development",
)

PROOF_MARKERS = (
    "7 canonical governance scenarios",
    "9 packs 27 general synthetic scenarios",
    "24 inference-integrity scenarios",
)


class DocumentParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: list[str] = []
        self.references: list[str] = []
        self.main_depth = 0
        self.main_sections = 0
        self.text_parts: list[str] = []

    def handle_starttag(
        self,
        tag: str,
        attrs: list[tuple[str, str | None]],
    ) -> None:
        attributes = dict(attrs)
        element_id = attributes.get("id")
        if element_id:
            self.ids.append(element_id)

        for name in ("href", "src"):
            value = attributes.get(name)
            if value:
                self.references.append(value)

        if tag == "main":
            self.main_depth += 1
        elif tag == "section" and self.main_depth == 1:
            self.main_sections += 1

    def handle_endtag(self, tag: str) -> None:
        if tag == "main":
            self.main_depth -= 1

    def handle_data(self, data: str) -> None:
        text = " ".join(data.split())
        if text:
            self.text_parts.append(text)

    @property
    def text(self) -> str:
        return " ".join(self.text_parts)


def parse_document(path: Path) -> DocumentParser:
    parser = DocumentParser()
    parser.feed(path.read_text(encoding="utf-8"))
    parser.close()
    return parser


def require(condition: bool, message: str) -> None:
    if not condition:
        raise AssertionError(message)


def validate_local_references(path: Path, parser: DocumentParser) -> None:
    ids = set(parser.ids)
    require(len(ids) == len(parser.ids), f"duplicate id in {path}: {parser.ids}")

    for reference in parser.references:
        parsed = urlsplit(reference)
        if parsed.scheme or parsed.netloc or reference.startswith("mailto:"):
            continue
        if reference.startswith("#"):
            require(reference[1:] in ids, f"missing anchor {reference} in {path}")
            continue

        relative_path = parsed.path
        if not relative_path:
            continue
        target = (path.parent / relative_path).resolve()
        require(
            target == WEB_ROOT.resolve() or WEB_ROOT.resolve() in target.parents,
            f"local reference escapes web root in {path}: {reference}",
        )
        require(target.exists(), f"missing local asset in {path}: {reference}")

        if parsed.fragment and target.suffix == ".html":
            target_parser = parse_document(target)
            require(
                parsed.fragment in set(target_parser.ids),
                f"missing anchor #{parsed.fragment} in {target}",
            )


def require_public_proof_model(text: str, surface: str) -> None:
    text = text.casefold()
    for marker in PROOF_MARKERS:
        require(marker in text, f"{surface} proof model missing: {marker}")
    require(
        "24 inference-integrity" in text and "27" in text and "separate" in text,
        f"{surface} does not distinguish the 24-case and 27-case surfaces",
    )


def validate_homepage(parser: DocumentParser) -> None:
    text = parser.text
    normalized = text.casefold()
    refs = set(parser.references)
    require(parser.main_sections == 8, "homepage must contain the hero and seven research sections")
    for anchor in (
        "top", "main", "nav-links", "trial", "components", "use-cases", "proof",
        "integrations", "platforms", "status", "learn-more", "collaborate",
        "approach", "architecture", "experiments", "publications", "community",
    ):
        require(anchor in parser.ids, f"homepage missing research or legacy anchor: {anchor}")
    for marker in (
        "Researching authorization in agentic systems",
        "portable, self-hostable governance for data sovereignty",
        "access, modify and transmit",
        "surrounding execution environment must enforce each decision",
        "Exact-effect decision",
        "Enforcing adapter / execution boundary",
        "source of truth",
        "approval-required and deny stop dispatch",
        "approval must be bound and validated",
        "unmediated effect path",
        "decision correctness from actual enforcement",
        "Ollama on a MacBook",
        "no turnkey laptop sandbox or released cross-platform adapters are implied",
        "A local policy decision does not guarantee local data handling",
        "responsibility map, not a security ranking",
        "Data sovereignty is an end-to-end property",
        "disposable Git repository",
        "two hard-denied attempts (raw writer and out-of-scope write)",
        "leaving repository state unchanged",
        "constrained tool registry",
        "Neither establishes universal containment",
        "evaluates declared attempts and recorded evidence",
        "not live provider execution",
        "not executions of those declared effects",
        "correct policy decisions alone do not establish containment",
        "personal self-hosted AI system",
        "not a generally available distribution",
        "does not define policy authority",
        "not in the runtime critical path",
        "What prevents bypass",
        "Integration location is not an assurance rating",
        "enforceability, attribution, least privilege, human approval, auditability and bypass resistance",
        "bounded integration trials",
        "negative findings",
        "discussion draft, not an accepted standard or foundation deliverable",
    ):
        require(marker.casefold() in normalized, f"homepage research boundary missing: {marker}")
    for marker in (*INTEGRATION_MODES, *MATURITY_LABELS):
        require(marker in text, f"homepage contract missing: {marker}")
    require_public_proof_model(text, "homepage")
    for target in (
        "https://github.com/hackelia-micrantha/anthesis-community",
        "https://github.com/hackelia-micrantha/anthesis-community/blob/main/docs/product/try-anthesis.md",
        "https://github.com/hackelia-micrantha/anthesis-community/blob/main/docs/product/where-anthesis-fits.md",
        "https://github.com/hackelia-micrantha/anthesis-community/blob/main/docs/product/integrations/README.md",
        "https://github.com/hackelia-micrantha/anthesis-community/blob/main/docs/product/trial-criteria.md",
        "https://github.com/hackelia-micrantha/anthesis-community/blob/main/CONTRIBUTING.md",
        "https://github.com/hackelia-micrantha/.github/blob/main/profile/README.md#looking-for-collaborators",
        "https://github.com/ryjen/anthesis-governance-lab/blob/main/docs/runbooks/governance-lab-demo.md",
        "https://github.com/ryjen/anthesis-governance-lab/blob/main/docs/scenarios/demo-packs.md",
        "https://github.com/ryjen/anthesis-governance-lab/blob/main/docs/runbooks/inference-integrity-demo.md",
        "https://github.com/ryjen/anthesis-governance-lab/blob/main/docs/runbooks/full-verification.md",
        "https://github.com/hackelia-micrantha/dubnium-community/blob/main/docs/governed-agent-integration.md",
        "mailto:services@micrantha.com?subject=Anthesis%20agentic%20system%20trial",
        "project-brief.html", "anthesis.pdf", "security-policy.html",
    ):
        require(target in refs, f"homepage reference missing: {target}")
    for command in ("bash scripts/acquire-anthesis-lab.sh", "bash scripts/run-reference-trial.sh"):
        require(command in text, f"reference trial command missing: {command}")

    # The detailed comparison is maintained in its existing authoritative document.
    comparison = (REPO_ROOT / "docs/product/where-anthesis-fits.md").read_text(encoding="utf-8")
    for platform in ("Ollama", "Dubnium", "Bedrock", "SageMaker", "Copilot Studio", "UiPath", "Power Platform"):
        require(platform in comparison, f"linked platform responsibility map missing: {platform}")
    for caveat in ("not a ranking", "not a list of shipped adapters", "Data sovereignty requires more than local authorization"):
        require(caveat in comparison.replace("**", ""), f"linked platform responsibility boundary missing: {caveat}")


def validate_project_brief(parser: DocumentParser) -> None:
    text = parser.text
    refs = " ".join(parser.references)
    require(parser.main_sections == 5, "project brief must have five focused sections")
    require(
        "Portable, self-hostable governance for data sovereignty in agentic AI." in text,
        "plain-language project definition missing",
    )
    require("does not make an AI model's reasoning deterministic" in text,
            "deterministic-decision distinction missing")
    require("the surrounding tool, gateway, credential boundary, or runtime" in text,
            "runtime enforcement distinction missing")
    require("hard-denied with repository state unchanged" in text,
            "reference trial blocked-bypass evidence missing")
    require("Bring one real workflow and test the boundary." in text,
            "agentic-system trial goals missing")
    require("Feedback sought:" in text and "Negative findings are useful evidence." in text,
            "agentic-system trial feedback model missing")
    require("services@micrantha.com?subject=Anthesis%20agentic%20system%20trial" in refs,
            "project brief agentic-system trial contact missing")
    require("personal self-hosted AI system" in text and "public release may follow later" in text,
            "project brief must distinguish Dubnium personal system from a public release")
    require("Product goal:" in text and "Evaluation request:" in text,
            "design-partner invitation missing")
    for goal in ("Authorization:", "Bypass resistance:", "Attribution:", "Human approval:", "Adoption:"):
        require(goal in text, f"project brief outcome missing: {goal}")
    require("docs/product/try-anthesis.md" in refs,
            "reference trial entry point missing")
    require("docs/product/integrations/README.md" in refs,
            "integration detail link missing")
    require("docs/product/trial-criteria.md" in refs,
            "trial criteria link missing")
    require("full-verification.md" in refs,
            "public proof verification link missing")
    require("anthesis-community" in refs,
            "community link missing")
    for label in MATURITY_LABELS:
        require(label in text, f"project brief maturity label missing: {label}")


def validate_supporting_assets(
    index_parser: DocumentParser,
    brief_parser: DocumentParser,
) -> None:
    require(PROOF_CSS_PATH.exists(), "governed-agent proof stylesheet missing")
    require((WEB_ROOT / "site-theme.css").exists(), "shared policy-site theme missing")
    app_text = APP_PATH.read_text(encoding="utf-8")
    css_text = PROOF_CSS_PATH.read_text(encoding="utf-8")

    # The research homepage uses released static CSS and optional theme controls; the unchanged brief retains the shared
    # stylesheet and progressive enhancement contract.
    require("proof.css" in brief_parser.references, "project brief proof stylesheet missing")
    require("app.js" in brief_parser.references, "project brief application script missing")
    require("site-theme.css" in brief_parser.references, "project brief must link shared theme")
    require("app.js" not in index_parser.references, "research homepage must not depend on app.js")
    for asset in ("theme.js", "assets/phyllotaxis/chroma.css", "assets/phyllotaxis/venation.css"):
        require(asset in index_parser.references, f"homepage missing released theme asset: {asset}")
    for control in ("theme-toggle", "theme-system", "theme-state"):
        require(control in index_parser.ids, f"homepage missing accessible theme control: {control}")
    require("proofStylesheet" not in app_text, "proof stylesheet must not depend on JavaScript injection")
    require(
        "document.documentElement.classList.add('js')" in app_text,
        "JavaScript enhancement marker must be set only after app.js loads",
    )
    require(".reveal {" in css_text, "no-script reveal fallback missing")
    require(".js .reveal" in css_text, "JavaScript-only reveal enhancement missing")
    require("@media (prefers-reduced-motion: reduce)" in css_text, "reduced-motion fallback missing")
    require("@media (max-width: 900px)" in css_text, "mobile proof layout missing")
    require("overflow-x: auto" in css_text, "responsive table overflow missing")
    require("@media print" in css_text, "project brief print rules missing")


def main() -> int:
    for path in (INDEX_PATH, BRIEF_PATH, APP_PATH, PROOF_CSS_PATH):
        require(path.exists(), f"required public-site file missing: {path}")

    index_parser = parse_document(INDEX_PATH)
    brief_parser = parse_document(BRIEF_PATH)

    validate_homepage(index_parser)
    validate_project_brief(brief_parser)
    validate_local_references(INDEX_PATH, index_parser)
    validate_local_references(BRIEF_PATH, brief_parser)
    validate_supporting_assets(index_parser, brief_parser)

    print("public site content contract validated")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
