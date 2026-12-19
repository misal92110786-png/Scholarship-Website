// ===== GUIDES LISTING PAGE CONTROLLER =====

document.addEventListener('DOMContentLoaded', async () => {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => mainNav.classList.toggle('open'));
  }

  let guides = [];
  try {
    const res = await fetch('data/guides.json');
    const data = await res.json();
    guides = Array.isArray(data) ? data : [];
  } catch (err) {
    console.error('Failed to load data/guides.json:', err);
    return;
  }

  const grid = document.getElementById('guidesGrid');
  if (!grid) return;

  if (!guides.length) {
    grid.innerHTML = `
      <div class="blog-empty">
        <h2 style="color:#161616;margin-bottom:0.4rem;">No Guides Available</h2>
        <p>Step-by-step application guides will appear here soon.</p>
      </div>`;
    return;
  }

  grid.innerHTML = guides.map(guide => {
    const imageHTML = guide.image
      ? `<a href="guide.html?id=${guide.id}" class="guide-card-thumb">
           <img src="${escapeHTML(guide.image)}" alt="${escapeHTML(guide.title)}" loading="lazy" onerror="this.parentElement.style.display='none'">
         </a>`
      : '';

    return `
      <article class="guide-card">
        ${imageHTML}
        <span class="blog-card-tag" style="margin-bottom: 10px;">Application Guide</span>
        <h3><a href="guide.html?id=${guide.id}">${escapeHTML(guide.title)}</a></h3>
        <p class="excerpt">${escapeHTML(guide.excerpt || guide.summary || '')}</p>
        <div class="meta">
          <span>Updated ${formatDate(guide.updated)}</span>
          <span>${escapeHTML(guide.readTime || '6 min read')}</span>
        </div>
      </article>
    `;
  }).join('');

  if (window.lucide) lucide.createIcons();
});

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