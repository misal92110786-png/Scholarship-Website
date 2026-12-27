
import json
from pathlib import Path
from urllib.parse import quote
from datetime import datetime
import xml.etree.ElementTree as ET
import re

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
SITE_URL = "https://opportunitiesorbit.com"

NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
ET.register_namespace("", NS)


def read_json(filename):
    file_path = DATA_DIR / filename

    if not file_path.exists():
        raise FileNotFoundError(f"Missing file: {file_path}")

    with open(file_path, "r", encoding="utf-8") as file:
        data = json.load(file)

    if not isinstance(data, list):
        raise ValueError(f"{filename} must contain a JSON array.")

    return data


def get_lastmod(item):
    for field in ("lastmod", "updated", "dateAdded", "date", "lastModified"):
        value = item.get(field)

        if not value:
            continue

        try:
            return datetime.strptime(str(value)[:10], "%Y-%m-%d").date().isoformat()
        except ValueError:
            continue

    return None


def add_url(urlset, location, lastmod=None):
    url_element = ET.SubElement(urlset, f"{{{NS}}}url")
    ET.SubElement(url_element, f"{{{NS}}}loc").text = location

    if lastmod:
        ET.SubElement(url_element, f"{{{NS}}}lastmod").text = lastmod


def main():
    opportunities = read_json("opportunities.json")
    categories = read_json("categories.json")
    blogs = read_json("blog.json")
    guides = read_json("guides.json")

    urlset = ET.Element(f"{{{NS}}}urlset")
    added_urls = set()

    def add(location, lastmod=None):
        if location not in added_urls:
            add_url(urlset, location, lastmod)
            added_urls.add(location)

    # Main website pages
    static_pages = [
        "/",
        "/about.html",
        "/blog.html",
        "/contact.html",
        "/faq.html",
        "/guides.html",
        "/privacy-policy.html",
        "/terms.html"
    ]

    for page in static_pages:
        add(SITE_URL + page)

    # Category pages: only those that have listings
    used = {item.get("category") for item in opportunities}

    for item in categories:
        slug = str(item.get("slug", "")).strip()

        if not slug or slug not in used:
            continue

        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
            raise ValueError(f"Invalid category slug: {slug}")

        add(f"{SITE_URL}/{slug}/")

    # Guide pages: retain existing URL format
    for item in guides:
        item_id = item.get("id")

        if item_id is not None:
            add(
                f"{SITE_URL}/guide.html?id={quote(str(item_id), safe='')}",
                get_lastmod(item)
            )
            
    # Opportunity pages: clean URLs
    for item in opportunities:
        opportunity_id = str(item.get("id", "")).strip()

        if not opportunity_id:
            print("Skipping opportunity without an ID.")
            continue

        if not all(
            part.isalnum()
            for part in opportunity_id.split("-")
        ):
            raise ValueError(f"Invalid opportunity ID: {opportunity_id}")

        add(
            f"{SITE_URL}/opportunity/{opportunity_id}/",
            get_lastmod(item)
        )

# Blog pages: clean URLs
    for item in blogs:
        slug = str(item.get("slug", "")).strip()

        if not slug:
            print(f"Skipping blog ID {item.get('id')}: slug is missing.")
            continue

        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
            raise ValueError(f"Invalid blog slug: {slug}")

        add(
            f"{SITE_URL}/blog/{slug}/",
            get_lastmod(item)
        )

    # Guide pages: retain existing URL format
    for item in guides:
        item_id = item.get("id")

        if item_id is not None:
            add(
                f"{SITE_URL}/guide.html?id={quote(str(item_id), safe='')}",
                get_lastmod(item)
            )

    tree = ET.ElementTree(urlset)
    ET.indent(tree, space="  ")

    output_file = ROOT / "sitemap.xml"
    tree.write(
        output_file,
        encoding="utf-8",
        xml_declaration=True
    )

    print("Sitemap generated successfully!")
    print(f"Total URLs: {len(added_urls)}")
    print(f"Opportunities: {len(opportunities)}")
    print(f"Categories: {len(categories)}")
    print(f"Blog posts: {len(blogs)}")
    print(f"Guides: {len(guides)}")
    print(f"Saved to: {output_file}")


if __name__ == "__main__":
    main()
