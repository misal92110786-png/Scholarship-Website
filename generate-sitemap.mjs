
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SITE_URL = "https://opportunitiesorbit.com";

const DATA_DIR = path.join(ROOT, "data");

function readJson(filename) {
    const filePath = path.join(DATA_DIR, filename);

    if (!fs.existsSync(filePath)) {
        throw new Error(`Missing data file: ${filePath}`);
    }

    return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function asArray(data, filename) {
    if (Array.isArray(data)) return data;

    if (data && typeof data === "object") {
        return [data];
    }

    throw new Error(`${filename} must contain an array or object.`);
}

function escapeXml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&apos;");
}

function validDate(value) {
    if (!value) return null;

    const date = String(value).slice(0, 10);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;

    const parsed = new Date(`${date}T00:00:00Z`);

    if (Number.isNaN(parsed.getTime())) return null;

    return parsed.toISOString().slice(0, 10);
}

function getLastModified(item) {
    return validDate(
        item.lastmod ||
        item.updated ||
        item.dateAdded ||
        item.date ||
        item.lastModified
    );
}

function safeId(value) {
    const id = String(value ?? "").trim();

    if (!/^[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/.test(id)) {
        throw new Error(`Invalid opportunity ID: ${id}`);
    }

    return id;
}

function addUrl(urls, location, lastmod = null) {
    if (urls.some(item => item.loc === location)) return;

    urls.push({ loc: location, lastmod });
}

function addDataUrls(urls, records, urlBuilder, label) {
    for (const item of records) {
        if (!item || item.id === undefined || item.id === null) {
            console.warn(`Skipping ${label} without an ID.`);
            continue;
        }

        const location = urlBuilder(item);
        addUrl(urls, location, getLastModified(item));
    }
}

function main() {
    const opportunities = asArray(
        readJson("opportunities.json"),
        "opportunities.json"
    );

    const categories = asArray(
        readJson("categories.json"),
        "categories.json"
    );

    const blogs = asArray(
        readJson("blog.json"),
        "blog.json"
    );

    const guides = asArray(
        readJson("guides.json"),
        "guides.json"
    );

    const urls = [];

    // Main website pages.
    const staticPages = [
        "/",
        "/about.html",
        "/blog.html",
        "/contact.html",
        "/faq.html",
        "/guides.html",
        "/privacy-policy.html",
        "/terms.html"
    ];

    for (const page of staticPages) {
        addUrl(urls, `${SITE_URL}${page}`);
    }

    // Category pages retain their existing URL format.
    for (const category of categories) {
        if (!category.slug) continue;

        const categoryUrl =
            `${SITE_URL}/category.html?type=${encodeURIComponent(category.slug)}`;

        addUrl(urls, categoryUrl);
    }

    // Opportunities use clean URLs.
    addDataUrls(
        urls,
        opportunities,
        item => {
            const id = safeId(item.id);
            return `${SITE_URL}/opportunity/${id}/`;
        },
        "opportunity"
    );

    // Blog posts retain their existing URL format.
    addDataUrls(
        urls,
        blogs,
        item => `${SITE_URL}/blog-post.html?id=${encodeURIComponent(item.id)}`,
        "blog post"
    );

    // Guides retain their existing URL format.
    addDataUrls(
        urls,
        guides,
        item => `${SITE_URL}/guide.html?id=${encodeURIComponent(item.id)}`,
        "guide"
    );

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(item => {
    const lastmod = item.lastmod
        ? `\n    <lastmod>${escapeXml(item.lastmod)}</lastmod>`
        : "";

    return `  <url>
    <loc>${escapeXml(item.loc)}</loc>${lastmod}
  </url>`;
}).join("\n")}
</urlset>
`;

    fs.writeFileSync(
        path.join(ROOT, "sitemap.xml"),
        xml,
        "utf8"
    );

    console.log(`Sitemap generated successfully: ${urls.length} URLs.`);
    console.log(`Opportunities: ${opportunities.length}`);
    console.log(`Blog posts: ${blogs.length}`);
    console.log(`Guides: ${guides.length}`);
}

main();
