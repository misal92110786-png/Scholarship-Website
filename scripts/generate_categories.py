import html
import json
import re
from pathlib import Path

# Website root: the folder containing index.html
ROOT = Path(__file__).resolve().parent.parent
TEMPLATE = Path(__file__).resolve().parent / "category-template.html"
SITE = "https://opportunitiesorbit.com"


def esc(value):
    return html.escape(str(value or ""), quote=True)


def fill(page, pattern, text):
    """Replace what sits between group 1 and group 2 of the pattern."""
    page, count = re.subn(pattern, lambda m: m[1] + text + m[2], page, count=1, flags=re.S)
    if not count:
        raise ValueError(f"Template is missing: {pattern}")
    return page


def card(op):
    url = f"/opportunity/{esc(op['id'])}/"
    image = (f'<img src="{esc(op["image"])}" alt="{esc(op.get("title"))}" loading="lazy">'
             if op.get("image") else "")
    return (f'<article class="pro-card"><a href="{url}" class="pro-card-thumb">{image}</a>'
            f'<div class="pro-card-body"><h3 class="pro-card-title">'
            f'<a href="{url}">{esc(op.get("title"))}</a></h3></div></article>')


def main():
    load = lambda name: json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))
    categories, opportunities = load("categories.json"), load("opportunities.json")
    template = TEMPLATE.read_text(encoding="utf-8")

    for cat in categories:
        slug, name = cat["slug"], cat["name"]
        if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug):
            raise ValueError(f"Invalid category slug: {slug}")

        items = sorted((o for o in opportunities if o.get("category") == slug),
                       key=lambda o: str(o.get("dateAdded", "")), reverse=True)
        description = cat.get("description") or f"Browse {name.lower()} for international students."

        page = fill(template, r"(<title>).*?(</title>)",
                    esc(f"{name} for International Students | OpportunitiesOrbit"))
        page = fill(page, r'(<meta name="description" content=")[^"]*(")', esc(description))
        page = fill(page, r'(id="categoryTitle">).*?(</h1>)', esc(name))
        page = fill(page, r'(id="categoryDesc">).*?(</p>)', esc(description))
        page = fill(page, r'(id="crumbCurrent">).*?(</span>)', esc(name))
        page = fill(page, r'(id="categoryCount">).*?(</span>)', f"{len(items)} available")
        page = fill(page, r'(id="categoryGrid"[^>]*>).*?(</div>)', "".join(map(card, items)))

        tags = f'  <link rel="canonical" href="{SITE}/{slug}/">\n'
        if not items:
            tags += '  <meta name="robots" content="noindex">\n'
        page = page.replace("</head>", tags + "</head>", 1)
        page = page.replace("<body>", f'<body data-category="{slug}">', 1)

        folder = ROOT / slug
        folder.mkdir(exist_ok=True)
        (folder / "index.html").write_text(page, encoding="utf-8")
        print(f"/{slug}/  {len(items)} listings" + ("" if items else "  (noindex)"))


if __name__ == "__main__":
    main()