// ===== CATEGORY PAGE =====
// Uses Data and normLevel from data.js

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

document.addEventListener('DOMContentLoaded', async () => {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => mainNav.classList.toggle('open'));
  }

  const ok = await Data.load();
  if (!ok || !Data.categories.length) {
    if (document.getElementById('categoryGrid').children.length) return;
    document.getElementById('categoryCount').textContent = 'Unavailable';
    document.getElementById('categoryGrid').innerHTML =
      '<div class="empty"><h2>Could not load opportunities</h2><p>Please refresh the page.</p></div>';
    return;
  }

  const params = new URLSearchParams(window.location.search);
  let type = params.get('type');

  // Clean URL support: read slug from "/scholarships/" or "/scholarships"
  if (!type) {
    const segments = window.location.pathname
      .split('/')
      .filter(seg => seg && seg.toLowerCase() !== 'index.html' && seg.toLowerCase() !== 'category.html');
    type = segments[segments.length - 1] || 'scholarships';
  }

  const levelParam = params.get('level');

  const match = Data.categories.find(c => c.slug === type);
  const category = match || Data.categories[0];

  updateSEO(category, levelParam, Boolean(match));
  renderHero(category, levelParam);
  populateCountryFilter(category.slug);

  const levelSelect = document.getElementById('catFilterLevel');
  if (levelParam) levelSelect.value = levelParam;

  ['catFilterCountry', 'catFilterLevel', 'catFilterFunding', 'catSortBy'].forEach(id => {
    document.getElementById(id).addEventListener('change', () => renderResults(category.slug));
  });

  renderResults(category.slug);
  renderOtherCategories(category.slug);
});

// ===== SEO =====
function updateSEO(category, levelParam, isValid) {
  if (document.querySelector('link[rel="canonical"]')) return;
  const heading = levelParam ? `${levelParam} ${category.name}` : category.name;
  document.title = `${heading} for International Students | OpportunitiesOrbit`;
  document.querySelector('meta[name="description"]').content =
    category.description || `Browse ${heading} by country and funding on OpportunitiesOrbit.`;

  const hasListings = isValid && Data.opportunities.some(o => o.category === category.slug);
  const tag = document.createElement(hasListings ? 'link' : 'meta');

  if (hasListings) {
    tag.rel = 'canonical';
    tag.href = `https://opportunitiesorbit.com/${category.slug}/`;
  } else {
    tag.name = 'robots';
    tag.content = 'noindex';
  }
  document.head.appendChild(tag);
}

// ===== HERO =====
function renderHero(category, levelParam) {
  const iconName = CATEGORY_ICONS[category.slug] || 'folder-open';
  document.getElementById('categoryIcon').innerHTML =
    `<i data-lucide="${iconName}" style="width:36px;height:36px;"></i>`;

  const heading = levelParam ? `${levelParam} ${category.name}` : category.name;
  document.getElementById('categoryTitle').textContent = heading;
  document.getElementById('categoryDesc').textContent =
    category.description || `Browse all ${heading.toLowerCase()}.`;
  document.getElementById('crumbCurrent').textContent = heading;

  if (window.lucide) lucide.createIcons();
}

// ===== COUNTRY FILTER =====
function populateCountryFilter(slug) {
  const select = document.getElementById('catFilterCountry');
  const countries = [...new Set(
    Data.opportunities.filter(o => o.category === slug).map(o => o.country).filter(Boolean)
  )].sort();

  countries.forEach(name => select.add(new Option(name, name)));
}

// ===== RESULTS =====
function renderResults(slug) {
  const country = document.getElementById('catFilterCountry').value;
  const level = document.getElementById('catFilterLevel').value;
  const funding = document.getElementById('catFilterFunding').value;
  const sortBy = document.getElementById('catSortBy').value;

  let results = Data.opportunities.filter(o => o.category === slug);

  if (country) results = results.filter(o => o.country === country);
  if (level) results = results.filter(o => normLevel(o.studyLevel).includes(normLevel(level)));
  if (funding) results = results.filter(o => o.funding === funding);

  if (sortBy === 'latest') {
    results.sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded));
  } else if (sortBy === 'deadline') {
    results.sort((a, b) => deadlineRank(a.deadline) - deadlineRank(b.deadline));
  } else if (sortBy === 'title') {
    results.sort((a, b) => a.title.localeCompare(b.title));
  }

  document.getElementById('categoryCount').textContent =
    `${results.length} opportunit${results.length === 1 ? 'y' : 'ies'} available`;

  const grid = document.getElementById('categoryGrid');
  grid.innerHTML = results.length
    ? results.map(cardHTML).join('')
    : '<div class="empty"><h2>No opportunities match your filters</h2><p>Try clearing the filters above.</p></div>';

  if (window.lucide) lucide.createIcons();
}

// Upcoming deadlines first, then open/blank, then expired
function deadlineRank(value) {
  const time = Date.parse(value);
  if (isNaN(time)) return 1e14;
  const today = new Date().setHours(0, 0, 0, 0);
  return time < today ? 2e14 + time : time;
}

// ===== CARD =====
function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])
  );
}

function cardHTML(op) {
  const url = `/opportunity/${encodeURIComponent(op.id)}/`;
  const image = op.image
    ? `<img src="${escapeHTML(op.image)}" alt="${escapeHTML(op.title)}" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">`
    : '';

  return `
    <article class="pro-card">
      <a href="${url}" class="pro-card-thumb">
        ${image}
        <div class="pro-card-thumb-fallback" style="display:${op.image ? 'none' : 'flex'};">
          <span>OpportunitiesOrbit</span>
        </div>
      </a>
      <div class="pro-card-body">
        <h3 class="pro-card-title"><a href="${url}">${escapeHTML(op.title)}</a></h3>
      </div>
    </article>
  `;
}

// ===== OTHER CATEGORIES =====
function renderOtherCategories(currentSlug) {
  const grid = document.getElementById('otherCategoriesGrid');
  const others = Data.categories.filter(c => c.slug !== currentSlug).slice(0, 8);

  grid.style.display = 'grid';
  grid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(230px, 1fr))';
  grid.style.gap = '16px';

  grid.innerHTML = others.map(c => {
    const count = Data.opportunities.filter(o => o.category === c.slug).length;
    return `
      <a href="/${c.slug}/" class="pro-cat-card">
        <div class="pro-cat-icon"><i data-lucide="${CATEGORY_ICONS[c.slug] || 'folder-open'}"></i></div>
        <div class="pro-cat-info">
          <div class="pro-cat-name">${escapeHTML(c.name)}</div>
          <div class="pro-cat-count">${count} ${count === 1 ? 'Listing' : 'Listings'}</div>
        </div>
        <span class="pro-cat-arrow">&rsaquo;</span>
      </a>
    `;
  }).join('');

  if (window.lucide) lucide.createIcons();
}