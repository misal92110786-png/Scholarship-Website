// ===== HOMEPAGE CONTROLLER =====

const CATEGORY_ICONS = {
  scholarships: 'graduation-cap',
  internships: 'briefcase',
  fellowships: 'award',
  'exchange-programs': 'globe',
  competitions: 'trophy',
  conferences: 'mic',
  'online-courses': 'laptop',
  research: 'microscope',
  jobs: 'building-2',
  volunteering: 'heart-handshake',
  grants: 'banknote',
  awards: 'medal'
};

let activeStudyLevel = '';
let latestVisibleCount = 8;
const LATEST_STEP = 8;

document.addEventListener('DOMContentLoaded', async () => {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => mainNav.classList.toggle('open'));
  }

  const ok = await Data.load();
  if (!ok) return;

  setupHeroSearch();
  setupDegreeFilters();
  renderHomeListings();
  renderLatestTech();
  renderCategories();
  setupNewsletter();
});

// ===== HERO SEARCH =====
function setupHeroSearch() {
  const form = document.getElementById('heroSearchForm');
  const input = document.getElementById('heroSearchInput');
  if (!form || !input) return;

  form.addEventListener('submit', e => {
    e.preventDefault();
    const q = input.value.trim();
    window.location.href = q
      ? `search.html?q=${encodeURIComponent(q)}`
      : 'search.html';
  });
}

// ===== DEGREE LEVEL QUICK-FILTER PILLS =====
function setupDegreeFilters() {
  const container = document.getElementById('homeDegreeFilters');
  if (!container) return;

  const pills = container.querySelectorAll('.degree-pill');
  pills.forEach(pill => {
    pill.addEventListener('click', () => {
      pills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      activeStudyLevel = pill.dataset.level || '';
      latestVisibleCount = LATEST_STEP; // Reset pagination on filter change
      renderHomeListings();
    });
  });
}

// ===== FEATURED & LATEST LISTINGS =====
function renderHomeListings() {
  const featuredGrid = document.getElementById('featuredGrid');
  const latestGrid = document.getElementById('latestGrid');
  const featuredHeading = document.getElementById('featuredHeading');
  const latestHeading = document.getElementById('latestHeading');

  if (featuredHeading) {
    featuredHeading.textContent = activeStudyLevel
      ? `Featured ${activeStudyLevel} Opportunities`
      : 'Featured Opportunities';
  }
  if (latestHeading) {
    latestHeading.textContent = activeStudyLevel
      ? `Latest ${activeStudyLevel} Opportunities`
      : 'Latest Opportunities';
  }

  const featured = Data.getFeatured(6, activeStudyLevel);
  // Request a large cap so we can paginate all matching listings client-side
  const allLatest = Data.getLatest(9999, activeStudyLevel);
  const visibleLatest = allLatest.slice(0, latestVisibleCount);

  if (featuredGrid) {
    featuredGrid.innerHTML = featured.length
      ? featured.map(cardHTML).join('')
      : `<div class="empty"><h2>No featured opportunities for this level</h2><p>Select "All Levels" above to view all featured listings.</p></div>`;
  }

  if (latestGrid) {
    latestGrid.innerHTML = visibleLatest.length
      ? visibleLatest.map(cardHTML).join('')
      : `<div class="empty"><h2>No opportunities found for this level</h2><p>Try selecting another study level above.</p></div>`;

    updateLoadMoreButton(latestGrid, allLatest.length);
  }

  if (window.lucide) lucide.createIcons();
}

// ===== LOAD MORE BUTTON FOR LATEST GRID =====
function updateLoadMoreButton(latestGrid, totalCount) {
  let wrapper = document.getElementById('latestLoadMoreWrapper');
  const remaining = totalCount - latestVisibleCount;

  if (remaining <= 0) {
    if (wrapper) wrapper.style.display = 'none';
    return;
  }

  if (!wrapper) {
    wrapper = document.createElement('div');
    wrapper.id = 'latestLoadMoreWrapper';
    wrapper.style.cssText = 'text-align: center; margin-top: 28px;';
    wrapper.innerHTML = `
      <button type="button" id="latestLoadMoreBtn" class="oc-btn-apply" style="cursor: pointer; padding: 12px 26px; font-size: 14px; font-weight: 600; border: none; border-radius: 6px;">
        Load More Opportunities (${remaining} remaining)
      </button>
    `;
    latestGrid.parentNode.insertBefore(wrapper, latestGrid.nextSibling);

    document.getElementById('latestLoadMoreBtn').addEventListener('click', () => {
      latestVisibleCount += LATEST_STEP;
      renderHomeListings();
    });
  } else {
    wrapper.style.display = 'block';
    const btn = document.getElementById('latestLoadMoreBtn');
    if (btn) {
      btn.textContent = `Load More Opportunities (${remaining} remaining)`;
    }
  }
}

// ===== LATEST IN TECHNOLOGY (FROM data/blog.json) =====
async function renderLatestTech() {
  const grid = document.getElementById('techGrid');
  if (!grid) return;

  try {
    const res = await fetch('data/blog.json');
    const data = await res.json();

    // Handles both [...] and { posts: [...] } / { articles: [...] }
    const posts = Array.isArray(data)
      ? data
      : (data.posts || data.articles || []);

    const techPosts = posts
      .filter(p => {
        const cat = (p.category || p.cat || p.type || '').trim().toLowerCase();
        return cat === 'technology' || cat === 'tech';
      })
      .slice(0, 4);

    if (!techPosts.length) {
      grid.innerHTML = `
        <div class="empty">
          <h2>No Technology Articles Yet</h2>
          <p>Check back soon for AI tools, student developer packs, and digital skill guides.</p>
        </div>`;
      return;
    }

    grid.innerHTML = techPosts.map(post => {
      const postKey = post.id ?? post.slug ?? '';
      const postUrl = postKey ? `blog-post.html?id=${encodeURIComponent(postKey)}` : 'blog.html';
      const imageHTML = post.image
        ? `<img src="${escapeHTML(post.image)}" alt="${escapeHTML(post.title)}" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">`
        : '';
      const fallbackDisplay = post.image ? 'none' : 'flex';

      return `
        <article class="pro-card">
          <a href="${postUrl}" class="pro-card-thumb">
            ${imageHTML}
            <div class="pro-card-thumb-fallback" style="display:${fallbackDisplay};">
              <span>OpportunitiesOrbit</span>
            </div>
          </a>
          <div class="pro-card-body">
            <h3 class="pro-card-title">
              <a href="${postUrl}">${escapeHTML(post.title)}</a>
            </h3>
          </div>
        </article>
      `;
    }).join('');

    if (window.lucide) lucide.createIcons();
  } catch (err) {
    console.error('Failed to load Technology posts from data/blog.json:', err);
  }
}

function escapeHTML(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ===== BROWSE BY CATEGORY =====
function renderCategories() {
  const grid = document.getElementById('categoryGrid');
  if (!grid) return;

  grid.innerHTML = Data.categories.map(c => {
    const iconName = CATEGORY_ICONS[c.slug] || 'folder-open';
    const count = Data.opportunities.filter(o => o.category === c.slug).length;

    return `
      <a href="category.html?type=${c.slug}" class="pro-cat-card">
        <div class="pro-cat-icon">
          <i data-lucide="${iconName}"></i>
        </div>
        <div class="pro-cat-info">
          <div class="pro-cat-name">${c.name}</div>
          <div class="pro-cat-count">${count} ${count === 1 ? 'Listing' : 'Listings'}</div>
        </div>
        <span class="pro-cat-arrow">&rsaquo;</span>
      </a>
    `;
  }).join('');

  if (window.lucide) lucide.createIcons();
}

// ===== MINIMAL IMAGE + TITLE OPPORTUNITY CARD =====
function cardHTML(op) {
  const imageHTML = op.image
    ? `<img src="${op.image}" alt="${op.title}" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">`
    : '';

  const fallbackDisplay = op.image ? 'none' : 'flex';

  return `
    <article class="pro-card">
      <a href="opportunity.html?id=${op.id}" class="pro-card-thumb">
        ${imageHTML}
        <div class="pro-card-thumb-fallback" style="display:${fallbackDisplay};">
          <span>OpportunitiesOrbit</span>
        </div>
      </a>
      <div class="pro-card-body">
        <h3 class="pro-card-title">
          <a href="opportunity.html?id=${op.id}">${op.title}</a>
        </h3>
      </div>
    </article>
  `;
}

// ===== NEWSLETTER FORM =====
function setupNewsletter() {
  const form = document.getElementById('newsletterForm');
  if (!form) return;

  form.addEventListener('submit', e => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    if (btn) {
      const original = btn.textContent;
      btn.textContent = 'Subscribed!';
      btn.style.background = '#047857';
      setTimeout(() => {
        btn.textContent = original;
        btn.style.background = '#1b75bc';
      }, 2500);
    }
    form.reset();
  });
}