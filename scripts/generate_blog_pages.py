
import json
import re
from pathlib import Path
from html import escape

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "data" / "blog.json"
TEMPLATE_FILE = ROOT / "blog-post.html"
OUTPUT_DIR = ROOT / "blog"
SITE_URL = "https://opportunitiesorbit.com"


def load_posts():
    with open(DATA_FILE, "r", encoding="utf-8") as file:
        posts = json.load(file)

    if not isinstance(posts, list):
        raise ValueError("data/blog.json must contain a JSON array.")

    return posts


def validate_slug(slug):
    slug = str(slug).strip()

    if not slug:
        return False

    return bool(re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug))


def main():
    if not TEMPLATE_FILE.exists():
        raise FileNotFoundError(f"Missing template: {TEMPLATE_FILE}")

    posts = load_posts()
    template = TEMPLATE_FILE.read_text(encoding="utf-8")

    seen_slugs = set()
    generated = 0
    skipped = 0

    for post in posts:
        post_id = post.get("id")
        slug = post.get("slug")

        if not slug:
            print(f"Skipping blog ID {post_id}: slug is missing.")
            skipped += 1
            continue

        slug = str(slug).strip()

        if not validate_slug(slug):
            raise ValueError(
                f"Invalid slug for blog ID {post_id}: {slug}"
            )

        if slug in seen_slugs:
            raise ValueError(f"Duplicate blog slug: {slug}")

        seen_slugs.add(slug)

        title = escape(str(post.get("title", "Article")))
        description = escape(
            str(post.get("excerpt", "Read this article on OpportunitiesOrbit."))
        )
        canonical_url = f"{SITE_URL}/blog/{slug}/"

        # Add a root base URL so CSS, JS, images and JSON load correctly.
        page = template.replace(
            "<head>",
            '<head>\n  <base href="/">',
            1
        )

        page = re.sub(
            r"<title>.*?</title>",
            f"<title>{title} — OpportunitiesOrbit</title>",
            page,
            count=1,
            flags=re.IGNORECASE | re.DOTALL
        )

        page = re.sub(
            r'<meta name="description" content="[^"]*">',
            f'<meta name="description" content="{description}">',
            page,
            count=1,
            flags=re.IGNORECASE
        )

        seo_tags = f"""
  <link rel="canonical" href="{canonical_url}">
  <meta property="og:title" content="{title} — OpportunitiesOrbit">
  <meta property="og:description" content="{description}">
  <meta property="og:url" content="{canonical_url}">
"""

        page = page.replace("</head>", seo_tags + "\n</head>", 1)

        # Tell blog-post.js which article to load.
        page = page.replace(
            "</body>",
            f'<script>window.BLOG_POST_SLUG = "{slug}";</script>\n</body>',
            1
        )

        output_folder = OUTPUT_DIR / slug
        output_folder.mkdir(parents=True, exist_ok=True)

        output_file = output_folder / "index.html"
        output_file.write_text(page, encoding="utf-8")

        print(f"Generated: /blog/{slug}/")
        generated += 1

    print("\nBlog pages generated successfully!")
    print(f"Generated: {generated}")
    print(f"Skipped (missing slug): {skipped}")
    print(f"Output folder: {OUTPUT_DIR}")


if __name__ == "__main__":
    main()
