// ===== CATEGORY PAGE =====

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
  // Set year
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Mobile menu
  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => mainNav.classList.toggle('open'));
  }

  // Load data
  const ok = await Data.load();
  if (!ok) return;

  // Read ?type= and ?level= from URL
  const params = new URLSearchParams(window.location.search);
  const type = params.get('type');
  const levelParam = params.get('level');

  // Find category — if not found, default to scholarships
  const category = Data.categories.find(c => c.slug === type) || Data.categories[0];

  // Update page title
  document.title = levelParam
    ? `${levelParam} ${category.name} — OpportunitiesOrbit`
    : `${category.name} — OpportunitiesOrbit`;

  // Render hero
  renderHero(category, levelParam);

  // Populate country filter
  populateCountryFilter(category.slug);

  // Pre-select level if passed in URL
  const levelSelect = document.getElementById('catFilterLevel');
  if (levelSelect && levelParam) {
    levelSelect.value = levelParam;
  }

  // Attach listeners
  document.getElementById('catFilterCountry').addEventListener('change', () => renderResults(category.slug));
  if (levelSelect) levelSelect.addEventListener('change', () => renderResults(category.slug));
  document.getElementById('catFilterFunding').addEventListener('change', () => renderResults(category.slug));
  document.getElementById('catSortBy').addEventListener('change', () => renderResults(category.slug));

  // Initial render
  renderResults(category.slug);

  // Other categories
  renderOtherCategories(category.slug);
});

// ===== RENDER HERO =====
function renderHero(category, levelParam) {
  let matching = Data.opportunities.filter(o => o.category === category.slug);
  if (levelParam) {
    matching = matching.filter(o => (o.studyLevel || '').toLowerCase().includes(levelParam.toLowerCase()));
  }

  const count = matching.length;
  const iconName = CATEGORY_ICONS[category.slug] || 'folder-open';

  const iconEl = document.getElementById('categoryIcon');
  iconEl.innerHTML = `<i data-lucide="${iconName}" style="width:36px;height:36px;"></i>`;

  const heading = levelParam ? `${levelParam} ${category.name}` : category.name;
  document.getElementById('categoryTitle').textContent = heading;
  document.getElementById('categoryDesc').textContent = category.description || `Browse all ${heading.toLowerCase()} opportunities.`;
  document.getElementById('categoryCount').textContent = `${count} opportunit${count === 1 ? 'y' : 'ies'} available`;
  document.getElementById('crumbCurrent').textContent = heading;

  if (window.lucide) lucide.createIcons();
}

// ===== POPULATE COUNTRY FILTER =====
function populateCountryFilter(slug) {
  const select = document.getElementById('catFilterCountry');
  const opportunities = Data.opportunities.filter(o => o.category === slug);
  const countries = [...new Set(opportunities.map(o => o.country))].sort();

  countries.forEach(name => {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    select.appendChild(opt);
  });
}

// ===== RENDER RESULTS =====
function renderResults(slug) {
  const countryFilter = document.getElementById('catFilterCountry').value;
  const levelEl = document.getElementById('catFilterLevel');
  const levelFilter = levelEl ? levelEl.value : '';
  const fundingFilter = document.getElementById('catFilterFunding').value;
  const sortBy = document.getElementById('catSortBy').value;

  let results = Data.opportunities.filter(o => o.category === slug);

  if (countryFilter) results = results.filter(o => o.country === countryFilter);
  if (levelFilter) {
    results = results.filter(o => (o.studyLevel || '').toLowerCase().includes(levelFilter.toLowerCase()));
  }
  if (fundingFilter) results = results.filter(o => o.funding === fundingFilter);

  if (sortBy === 'latest') {
    results.sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded));
  } else if (sortBy === 'deadline') {
    results.sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
  } else if (sortBy === 'title') {
    results.sort((a, b) => a.title.localeCompare(b.title));
  }

  // Update count badge dynamically when filters change
  const countEl = document.getElementById('categoryCount');
  if (countEl) {
    countEl.textContent = `${results.length} opportunit${results.length === 1 ? 'y' : 'ies'} available`;
  }

  const grid = document.getElementById('categoryGrid');

  if (results.length === 0) {
    grid.innerHTML = `
      <div class="empty">
        <h2>No opportunities match your filters</h2>
        <p>Try selecting "All Levels" or clearing the filters above.</p>
      </div>`;
    return;
  }

  grid.innerHTML = results.map(cardHTML).join('');
  if (window.lucide) lucide.createIcons();
}

// ===== PROFESSIONAL CARD TEMPLATE =====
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
// ===== OTHER CATEGORIES =====
function renderOtherCategories(currentSlug) {
  const grid = document.getElementById('otherCategoriesGrid');
  const others = Data.categories.filter(c => c.slug !== currentSlug).slice(0, 8);

  grid.style.display = 'grid';
  grid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(230px, 1fr))';
  grid.style.gap = '16px';

  grid.innerHTML = others.map(c => {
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

// ===== UTILS =====
function formatDate(str) {
  if (!str) return 'Open';
  const d = new Date(str);
  if (isNaN(d)) return str;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatFundingLabel(val) {
  if (!val) return 'Funded';
  return val.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}