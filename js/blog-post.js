// ===== BLOG POST DETAIL (IBM-STYLE EDITORIAL LAYOUT) =====

document.addEventListener('DOMContentLoaded', async () => {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => mainNav.classList.toggle('open'));
  }

  let posts = [];
  try {
    const res = await fetch('data/blog.json');
    posts = await res.json();
  } catch (err) {
    console.error('Failed to load blog posts:', err);
    return;
  }

  const params = new URLSearchParams(window.location.search);

  let post;

  if (window.BLOG_POST_SLUG) {
    post = posts.find(p => p.slug === window.BLOG_POST_SLUG);
  } else {
    // Keep old blog-post.html?id=... links working.
    const id = Number(params.get('id'));
    post = posts.find(p => Number(p.id) === id);
  }
  const container = document.getElementById('postContainer');

  if (!post) {
    container.innerHTML = `
      <div class="blog-empty">
        <h2 style="color:#161616;margin-bottom:0.5rem;">Article Not Found</h2>
        <p>The article you're looking for doesn't exist.</p>
        <a href="blog.html" class="oc-btn-apply" style="margin-top:1rem;">Back to Blog</a>
      </div>`;
    return;
  }

  document.title = `${post.title} — OpportunitiesOrbit`;

  const parsed = renderEditorialContent(post.content);

  const pageUrl = encodeURIComponent(window.location.href);
  const shareText = encodeURIComponent(post.title);

  const railLinksHTML = parsed.headings.length
    ? parsed.headings.map((h, idx) =>
        `<a href="#${h.id}" class="${idx === 0 ? 'active' : ''}"><span>&#9656;</span> ${escapeHTML(h.text)}</a>`
      ).join('')
    : `<a href="#sec-overview" class="active"><span>&#9656;</span> Overview</a>`;

  const heroBannerHTML = post.image
    ? `<div class="oc-hero-banner" style="margin-bottom:26px;">
         <img src="${escapeHTML(post.image)}" alt="${escapeHTML(post.title)}" onerror="this.parentElement.style.display='none'">
       </div>`
    : '';

  container.innerHTML = `
    <div class="ibm-layout">

      <!-- LEFT RAIL: SECTION NAVIGATION -->
      <aside class="ibm-left-rail">
        <div class="ibm-rail-title">Sections</div>
        <nav class="ibm-rail-nav" id="railNav">
          ${railLinksHTML}
        </nav>
      </aside>

      <!-- CENTER: EDITORIAL ARTICLE -->
      <article class="ibm-article">
        <nav class="oc-breadcrumb">
          <a href="index.html">Home</a>
          <span>/</span>
          <div class="oc-dropdown">
            <a href="blog.html" class="oc-dropbtn">BLOG &#9662;</a>
            <div class="oc-dropdown-menu">
              <a href="blog.html">All Articles</a>
              <a href="blog.html?cat=Technology">Technology</a>
            </div>
          </div>
          <span>/</span>
          <span>${escapeHTML(post.category || 'Article')}</span>
        </nav>

        <div class="oc-badges">
          <span class="pro-card-cat">${escapeHTML(post.category || 'Scholarship Tips')}</span>
        </div>

        <h1 class="ibm-title">${escapeHTML(post.title)}</h1>

        <div class="ibm-meta">
          <span>By <strong>${escapeHTML(post.author || 'OpportunitiesOrbit Editorial')}</strong></span>
          <span>Published: ${formatDate(post.date)}</span>
          <span>${escapeHTML(post.readTime || '5 min read')}</span>
        </div>

        ${heroBannerHTML}

        <div class="ibm-body">
          <div class="ibm-section" id="sec-overview">
            ${parsed.html}
          </div>

          <section class="ibm-section ibm-submission-block">
            <h2>Explore Open Opportunities</h2>
            <p>Ready to apply these strategies? Browse active international <a href="category.html?type=scholarships">scholarships</a>, <a href="category.html?type=internships">internships</a>, and <a href="category.html?type=fellowships">fellowships</a> currently accepting applications.</p>
            <div class="oc-apply-actions">
              <a href="search.html" class="oc-btn-apply">Browse Opportunities &rarr;</a>
              <a href="blog.html" class="oc-btn-secondary">All Blog Articles</a>
            </div>

            <!-- SHARE THIS ROW -->
            <div class="oc-share-row">
              <span class="oc-share-label">SHARE THIS :</span>
              <div class="oc-share-buttons">
                <a href="https://www.facebook.com/sharer/sharer.php?u=${pageUrl}" target="_blank" rel="noopener noreferrer" class="oc-share-btn oc-share-fb" title="Share on Facebook" aria-label="Share on Facebook">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z"/></svg>
                </a>
                <a href="https://twitter.com/intent/tweet?url=${pageUrl}&text=${shareText}" target="_blank" rel="noopener noreferrer" class="oc-share-btn oc-share-tw" title="Share on X / Twitter" aria-label="Share on X">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                </a>
                <a href="https://www.linkedin.com/sharing/share-offsite/?url=${pageUrl}" target="_blank" rel="noopener noreferrer" class="oc-share-btn oc-share-li" title="Share on LinkedIn" aria-label="Share on LinkedIn">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z"/></svg>
                </a>
                <a href="https://api.whatsapp.com/send?text=${shareText}%20${pageUrl}" target="_blank" rel="noopener noreferrer" class="oc-share-btn oc-share-wa" title="Share on WhatsApp" aria-label="Share on WhatsApp">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.37-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.27-.29.58-.36.78-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.59.83 2.02.9 2.17.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.58.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.27.1 1.69.8 1.98.94.29.14.48.22.55.34.07.12.07.69-.17 1.37z"/></svg>
                </a>
              </div>
            </div>
          </section>
        </div>
      </article>

      <!-- RIGHT RAIL: ARTICLE SUMMARY CARD -->
      <aside class="ibm-right-rail">
        <div class="ibm-guide-card">
          <div class="ibm-guide-kicker">Editorial Article</div>
          <h3 class="ibm-guide-deadline" style="font-size:18px;color:#161616;">${escapeHTML(post.category || 'Application Advice')}</h3>

          <dl class="ibm-facts-dl">
            <div>
              <dt>Author</dt>
              <dd>${escapeHTML(post.author || 'OpportunitiesOrbit Team')}</dd>
            </div>
            <div>
              <dt>Published Date</dt>
              <dd>${formatDate(post.date)}</dd>
            </div>
            <div>
              <dt>Reading Time</dt>
              <dd>${escapeHTML(post.readTime || '5 min read')}</dd>
            </div>
          </dl>

          <div class="ibm-guide-actions">
            <a href="search.html" class="oc-btn-apply oc-btn-full">Find Scholarships &rarr;</a>
            <button type="button" id="sharePost" class="oc-btn-secondary oc-btn-full">
              <span id="sharePostText">Copy Article Link</span>
            </button>
          </div>
        </div>
      </aside>

    </div>
  `;

  if (window.lucide) lucide.createIcons();
  initScrollSpy();

  document.getElementById('sharePost').addEventListener('click', () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    const label = document.getElementById('sharePostText');
    if (label) {
      label.textContent = 'Link Copied';
      setTimeout(() => { label.textContent = 'Copy Article Link'; }, 2200);
    }
    if (window.Toast) Toast.success('Article link copied!');
  });
});

function initScrollSpy() {
  const navLinks = Array.from(document.querySelectorAll('#railNav a'));
  if (!navLinks.length) return;

  const sections = navLinks
    .map(link => {
      const id = link.getAttribute('href')?.replace('#', '');
      const el = id ? document.getElementById(id) : null;
      return el ? { link, el } : null;
    })
    .filter(Boolean);

  if (!sections.length) return;

  function setActive(activeLink) {
    navLinks.forEach(l => l.classList.remove('active'));
    if (activeLink) activeLink.classList.add('active');
  }

  function updateOnScroll() {
    const triggerOffset = 150;
    let current = sections[0].link;

    for (const item of sections) {
      const rect = item.el.getBoundingClientRect();
      if (rect.top <= triggerOffset) {
        current = item.link;
      }
    }

    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
      current = sections[sections.length - 1].link;
    }

    setActive(current);
  }

  navLinks.forEach(link => {
    link.addEventListener('click', () => setActive(link));
  });

  window.addEventListener('scroll', updateOnScroll, { passive: true });
  updateOnScroll();
}

function renderEditorialContent(text) {
  if (!text) return { html: '', headings: [] };
  const lines = text.split('\n');
  let html = '';
  let inList = false;
  const headings = [];

  for (let raw of lines) {
    const line = raw.trim();
    if (!line) {
      if (inList) { html += '</ul>'; inList = false; }
      continue;
    }
    if (line.startsWith('## ')) {
      if (inList) { html += '</ul>'; inList = false; }
      const title = line.slice(3).trim();
      const id = 'sec-' + (headings.length + 1);
      headings.push({ id, text: title });
      html += `<h2 id="${id}">${escapeHTML(title)}</h2>`;
    } else if (line.startsWith('### ')) {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<h3>${escapeHTML(line.slice(4).trim())}</h3>`;
    } else if (line.startsWith('- ')) {
      if (!inList) { html += '<ul class="ibm-list">'; inList = true; }
      html += `<li>${formatRichText(line.slice(2))}</li>`;
    } else if (/^\d+\.\s/.test(line)) {
      if (!inList) { html += '<ul class="ibm-list">'; inList = true; }
      html += `<li>${formatRichText(line.replace(/^\d+\.\s/, ''))}</li>`;
    } else {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<p>${formatRichText(line)}</p>`;
    }
  }
  if (inList) html += '</ul>';
  return { html, headings };
}

function formatRichText(str) {
  let escaped = escapeHTML(str);
  escaped = escaped.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+|[^\s)]+\.html[^\s)]*)\)/g,
    '<a href="$2">$1</a>'
  );
  // Convert **bold** markdown to <strong> tags
  escaped = escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  // Fallback: bold leading labels ending in a colon if not already wrapped in HTML
  escaped = escaped.replace(/^([^:<]{2,45}:)/, '<strong>$1</strong>');
  return escaped;
}

function formatDate(str) {
  if (!str) return '';
  const d = new Date(str);
  if (isNaN(d)) return str;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function escapeHTML(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}