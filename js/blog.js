// ===== BLOG LISTING PAGE CONTROLLER =====

let allBlogPosts = [];
let activeBlogCategory = '';

document.addEventListener('DOMContentLoaded', async () => {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => mainNav.classList.toggle('open'));
  }

  try {
    const res = await fetch('data/blog.json');
    const data = await res.json();
    allBlogPosts = Array.isArray(data) ? data : [];
  } catch (err) {
    console.error('Failed to load data/blog.json:', err);
    return;
  }

  const params = new URLSearchParams(window.location.search);
  activeBlogCategory = (params.get('cat') || '').trim();

  renderCategoryChips();
  updatePageHeaderState();
  renderBlogGrid();
});

function renderCategoryChips() {
  const container = document.getElementById('blogFilters');
  if (!container) return;

  const categories = [...new Set(
    allBlogPosts.map(p => (p.category || '').trim()).filter(Boolean)
  )];

  if (!categories.some(c => c.toLowerCase() === 'technology')) {
    categories.unshift('Technology');
  }

  const allChip = container.querySelector('.blog-chip[data-cat=""]');
  if (allChip) {
    allChip.classList.toggle('active', !activeBlogCategory);
  }

  categories.forEach(cat => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'blog-chip';
    if (activeBlogCategory.toLowerCase() === cat.toLowerCase()) {
      btn.classList.add('active');
    }
    btn.dataset.cat = cat;
    btn.textContent = cat;
    container.appendChild(btn);
  });

  container.querySelectorAll('.blog-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      container.querySelectorAll('.blog-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      activeBlogCategory = chip.dataset.cat || '';

      const url = new URL(window.location);
      if (activeBlogCategory) {
        url.searchParams.set('cat', activeBlogCategory);
      } else {
        url.searchParams.delete('cat');
      }
      window.history.pushState({}, '', url);

      updatePageHeaderState();
      renderBlogGrid();
    });
  });
}

function updatePageHeaderState() {
  const isTech = activeBlogCategory.toLowerCase() === 'technology';

  const navBlog = document.getElementById('navBlogLink');
  if (navBlog) {
    navBlog.classList.add('active');
  }

  const heroTitle = document.getElementById('blogHeroTitle');
  const heroDesc = document.getElementById('blogHeroDesc');
  const crumbBlog = document.getElementById('crumbBlog');
  const crumbSep = document.getElementById('crumbSubSeparator');
  const crumbSub = document.getElementById('crumbSubCat');

  if (isTech) {
    if (heroTitle) heroTitle.textContent = 'Technology & Digital Skills';
    if (heroDesc) heroDesc.textContent = 'AI research tools, student developer packs, online certifications, and digital skills for global applicants.';
    if (crumbBlog) crumbBlog.innerHTML = '<a href="blog.html">Blog</a>';
    if (crumbSep) crumbSep.style.display = 'inline';
    if (crumbSub) {
      crumbSub.style.display = 'inline';
      crumbSub.textContent = 'Technology';
    }
  } else {
    if (heroTitle) heroTitle.textContent = 'Scholarship Blog & Advice';
    if (heroDesc) heroDesc.textContent = 'Practical tips on winning fully funded scholarships, writing standout essays, technology guides, and international applications.';
    if (crumbBlog) crumbBlog.textContent = 'Blog';
    if (crumbSep) crumbSep.style.display = 'none';
    if (crumbSub) crumbSub.style.display = 'none';
  }
}

function renderBlogGrid() {
  const grid = document.getElementById('blogGrid');
  if (!grid) return;

  const list = activeBlogCategory
    ? allBlogPosts.filter(p => (p.category || '').toLowerCase() === activeBlogCategory.toLowerCase())
    : allBlogPosts;

  if (!list.length) {
    grid.innerHTML = `
      <div class="blog-empty">
        <h2 style="color:#161616;margin-bottom:0.4rem;">No Articles Found</h2>
        <p>Check back soon for new ${escapeHTML(activeBlogCategory || 'scholarship')} articles and guides.</p>
      </div>`;
    return;
  }

  grid.innerHTML = list.map(post => {
    const imageHTML = post.image
      ? `<a href="/blog/${encodeURIComponent(post.slug)}/" class="blog-card-thumb">
           <img src="${escapeHTML(post.image)}" alt="${escapeHTML(post.title)}" loading="lazy" onerror="this.parentElement.style.display='none'">
         </a>`
      : '';

    return `
      <article class="blog-card">
        ${imageHTML}
        <span class="blog-card-tag">${escapeHTML(post.category || 'Scholarship Tips')}</span>
        <h3><a href="/blog/${encodeURIComponent(post.slug)}/">${escapeHTML(post.title)}</a></h3>
        <p class="excerpt">${escapeHTML(post.excerpt || '')}</p>
        <div class="meta">
          <span>${formatDate(post.date)}</span>
          <span>${escapeHTML(post.readTime || '5 min read')}</span>
        </div>
      </article>
    `;
  }).join('');

  if (window.lucide) lucide.createIcons();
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