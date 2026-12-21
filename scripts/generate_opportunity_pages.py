
import json
import re
import html
from pathlib import Path


# Website root: the folder containing index.html
ROOT = Path(__file__).resolve().parent.parent

DATA_FILE = ROOT / "data" / "opportunities.json"
TEMPLATE_FILE = ROOT / "opportunity.html"
OUTPUT_DIR = ROOT / "opportunity"


def safe_id(value):
    """Allow URL-friendly IDs and prevent unsafe folder names."""
    value = str(value).strip()

    if not re.fullmatch(r"[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*", value):
        raise ValueError(f"Invalid opportunity ID: {value}")

    return value


def replace_meta(html_text, attribute, key, content):
    """Replace an existing meta tag or add a new one."""
    pattern = (
        rf'<meta\b(?=[^>]*\b{attribute}\s*=\s*["\']{re.escape(key)}["\'])'
        rf'[^>]*>'
    )

    escaped_content = html.escape(str(content), quote=True)
    replacement = (
        f'<meta {attribute}="{html.escape(key, quote=True)}" '
        f'content="{escaped_content}">'
    )

    if re.search(pattern, html_text, flags=re.IGNORECASE):
        return re.sub(
            pattern,
            lambda _: replacement,
            html_text,
            count=1,
            flags=re.IGNORECASE
        )

    return html_text.replace("</head>", f"    {replacement}\n</head>", 1)


def generate_page(template, opportunity):
    opportunity_id = safe_id(opportunity["id"])

    seo = opportunity.get("seo") or {}

    title = seo.get("title") or (
        f'{opportunity.get("title", "Opportunity")} | OpportunitiesOrbit'
    )

    description = seo.get("description") or (
        opportunity.get("description", "")
    )

    # Keep the description suitable for search snippets.
    description = re.sub(r"\s+", " ", description).strip()
    description = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", description)

    if len(description) > 300:
        description = description[:297].rsplit(" ", 1)[0] + "..."

    canonical_url = (
        "https://opportunitiesorbit.com/"
        f"opportunity/{opportunity_id}/"
    )

    page = template

    # Make relative CSS, JS, image and data paths resolve from website root.
    if not re.search(r"<base\b", page, flags=re.IGNORECASE):
        page = re.sub(
            r"(<head\b[^>]*>)",
            r'\1\n    <base href="/">',
            page,
            count=1,
            flags=re.IGNORECASE
        )

    # Set the page title.
    title_tag = f"<title>{html.escape(title)}</title>"

    if re.search(r"<title\b[^>]*>.*?</title>", page, flags=re.IGNORECASE | re.DOTALL):
        page = re.sub(
            r"<title\b[^>]*>.*?</title>",
            lambda _: title_tag,
            page,
            count=1,
            flags=re.IGNORECASE | re.DOTALL
        )
    else:
        page = page.replace("</head>", f"    {title_tag}\n</head>", 1)

    # Set search and social metadata.
    page = replace_meta(page, "name", "description", description)
    page = replace_meta(page, "property", "og:title", title)
    page = replace_meta(page, "property", "og:description", description)
    page = replace_meta(page, "property", "og:type", "article")
    page = replace_meta(page, "property", "og:url", canonical_url)

    if seo.get("keywords"):
        page = replace_meta(page, "name", "keywords", seo["keywords"])

    # Remove any old canonical link and insert the correct one.
    page = re.sub(
        r'<link\b(?=[^>]*\brel\s*=\s*["\']canonical["\'])[^>]*>',
        "",
        page,
        flags=re.IGNORECASE
    )

    canonical_tag = (
        f'<link rel="canonical" href="{html.escape(canonical_url, quote=True)}">'
    )
    page = page.replace("</head>", f"    {canonical_tag}\n</head>", 1)

    # Pass the opportunity ID to opportunity.js.
    js_id = json.dumps(opportunity_id).replace("<", "\\u003c")
    page_id_script = (
        f"<script>window.OPPORTUNITY_PAGE_ID = {js_id};</script>"
    )

    page = page.replace("</head>", f"    {page_id_script}\n</head>", 1)

    return page


def main():
    if not DATA_FILE.exists():
        raise FileNotFoundError(f"Missing data file: {DATA_FILE}")

    if not TEMPLATE_FILE.exists():
        raise FileNotFoundError(f"Missing template: {TEMPLATE_FILE}")

    with DATA_FILE.open("r", encoding="utf-8") as file:
        opportunities = json.load(file)

    if not isinstance(opportunities, list):
        raise ValueError("opportunities.json must contain a JSON array.")

    template = TEMPLATE_FILE.read_text(encoding="utf-8")

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    generated = 0
    seen_ids = set()

    for opportunity in opportunities:
        if not isinstance(opportunity, dict) or not opportunity.get("id"):
            print("Skipping record without a valid ID.")
            continue

        opportunity_id = safe_id(opportunity["id"])

        if opportunity_id in seen_ids:
            raise ValueError(f"Duplicate opportunity ID: {opportunity_id}")

        seen_ids.add(opportunity_id)

        page = generate_page(template, opportunity)

        page_dir = OUTPUT_DIR / opportunity_id
        page_dir.mkdir(parents=True, exist_ok=True)

        output_file = page_dir / "index.html"
        output_file.write_text(page, encoding="utf-8")

        print(f"Generated: /opportunity/{opportunity_id}/")
        generated += 1

    print()
    print(f"Successfully generated {generated} opportunity pages.")


if __name__ == "__main__":
    main()
