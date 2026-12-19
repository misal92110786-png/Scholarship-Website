// ===== EXPLORE / SEARCH PAGE CONTROLLER =====

let featuredOnly = false;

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

  populateDropdowns();

  // Read URL query parameters (?q=..., ?featured=true, ?type=..., ?level=...)
  const params = new URLSearchParams(window.location.search);
  const initialQuery = params.get('q') || '';
  const initialCat = params.get('type') || '';
  const initialLevel = params.get('level') || '';
  featuredOnly = params.get('featured') === 'true';

  const searchInput = document.getElementById('searchInput');
  const catSelect = document.getElementById('filterCategory');
  const levelSelect = document.getElementById('filterLevel');
  const titleEl = document.getElementById('exploreTitle');

  if (searchInput && initialQuery) searchInput.value = initialQuery;
  if (catSelect && initialCat) catSelect.value = initialCat;
  if (levelSelect && initialLevel) levelSelect.value = initialLevel;
  if (titleEl && featuredOnly) titleEl.textContent = 'Featured Opportunities';

  // Form submit & live input
  const form = document.getElementById('searchForm');
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      applySearchFilters();
    });
  }
  if (searchInput) {
    searchInput.addEventListener('input', applySearchFilters);
  }

  // Dropdown change listeners
  ['filterCategory', 'filterCountry', 'filterLevel', 'filterFunding', 'sortBy'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', applySearchFilters);
  });

  // Reset button
  const resetBtn = document.getElementById('resetFilters');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      if (catSelect) catSelect.value = '';
      const countrySelect = document.getElementById('filterCountry');
      if (countrySelect) countrySelect.value = '';
      if (levelSelect) levelSelect.value = '';
      const fundingSelect = document.getElementById('filterFunding');
      if (fundingSelect) fundingSelect.value = '';
      const sortSelect = document.getElementById('sortBy');
      if (sortSelect) sortSelect.value = 'latest';
      featuredOnly = false;
      if (titleEl) titleEl.textContent = 'Explore All Opportunities';
      applySearchFilters();
    });
  }

  applySearchFilters();
});

function populateDropdowns() {
  const catSelect = document.getElementById('filterCategory');
  if (catSelect) {
    Data.categories.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.slug;
      opt.textContent = c.name;
      catSelect.appendChild(opt);
    });
  }

  const countrySelect = document.getElementById('filterCountry');
  if (countrySelect) {
    const countries = [...new Set(
      Data.opportunities.map(o => (o.country || '').trim()).filter(Boolean)
    )].sort();

    countries.forEach(country => {
      const opt = document.createElement('option');
      opt.value = country;
      opt.textContent = country;
      countrySelect.appendChild(opt);
    });
  }
}

function applySearchFilters() {
  const query = (document.getElementById('searchInput')?.value || '').trim().toLowerCase();
  const category = document.getElementById('filterCategory')?.value || '';
  const country = document.getElementById('filterCountry')?.value || '';
  const level = document.getElementById('filterLevel')?.value || '';
  const funding = document.getElementById('filterFunding')?.value || '';
  const sortBy = document.getElementById('sortBy')?.value || 'latest';

  let list = [...Data.opportunities];

  if (featuredOnly) {
    list = list.filter(o => o.featured === true);
  }
  if (query) {
    list = list.filter(o => {
      const haystack = [
        o.title,
        o.organization,
        o.country,
        o.city,
        o.field,
        o.studyLevel,
        o.category,
        o.description
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }
  if (category) {
    list = list.filter(o => (o.category || '').toLowerCase() === category.toLowerCase());
  }
  if (country) {
    list = list.filter(o => (o.country || '').toLowerCase() === country.toLowerCase());
  }
  if (level) {
    list = list.filter(o => (o.studyLevel || '').toLowerCase().includes(level.toLowerCase()));
  }
  if (funding) {
    list = list.filter(o => (o.funding || '').toLowerCase() === funding.toLowerCase());
  }

  if (sortBy === 'deadline') {
    list.sort((a, b) => new Date(a.deadline || '2099-12-31') - new Date(b.deadline || '2099-12-31'));
  } else if (sortBy === 'title') {
    list.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
  } else {
    list.sort((a, b) => new Date(b.dateAdded || 0) - new Date(a.dateAdded || 0));
  }

  const countEl = document.getElementById('resultsCount');
  if (countEl) {
    countEl.textContent = `${list.length} ${list.length === 1 ? 'opportunity' : 'opportunities'} found`;
  }

  const grid = document.getElementById('searchResultsGrid');
  if (grid) {
    grid.innerHTML = list.length
      ? list.map(cardHTML).join('')
      : `<div class="empty"><h2>No matching opportunities</h2><p>Try adjusting your search keywords or clicking Reset above.</p></div>`;
  }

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