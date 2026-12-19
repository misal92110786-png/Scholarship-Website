// ===== SAVED PAGE (API) =====
document.addEventListener('DOMContentLoaded', async () => {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => mainNav.classList.toggle('open'));
  }

  if (!Auth.requireLogin()) return; // Force login to view this page

  const grid = document.getElementById('savedGrid');
  grid.innerHTML = '<p>Loading saved opportunities...</p>';

  try {
    // 1. Get saved IDs from API
    const savedRes = await fetch(`${API_URL}/saved/`, { headers: Auth.getHeaders() });
    if (!savedRes.ok) throw new Error('Failed to load saved list');
    const savedItems = await savedRes.json();

    if (savedItems.length === 0) {
      grid.innerHTML = `
        <div class="empty" style="grid-column:1/-1;">
          <h2 style="font-size:1.2rem;color:var(--text);margin-bottom:0.5rem;">No saved opportunities yet</h2>
          <p>Click the ❤️ heart on any opportunity to save it here.</p>
          <a href="search.html" class="btn btn-primary" style="margin-top:1rem;">Browse Opportunities</a>
        </div>`;
      return;
    }

    // 2. Fetch full details for each saved opportunity
    const promises = savedItems.map(item => 
      fetch(`${API_URL}/opportunities/${item.opportunity_id}`).then(r => r.json())
    );
    const opportunities = await Promise.all(promises);

    // 3. Render
    grid.innerHTML = opportunities.map(cardHTML).join('');

  } catch (err) {
    grid.innerHTML = `<div class="empty">Error: ${err.message}</div>`;
  }
});

function cardHTML(op) {
  return `
    <article class="card">
      <span class="tag">${op.category || 'General'}</span>
      <h3><a href="opportunity.html?id=${op.id}">${op.title}</a></h3>
      <p class="org">${op.organization || ''}</p>
      <div class="meta">
        <span>📍 ${op.country || 'Remote'}</span>
        <span>⏰ ${formatDate(op.deadline)}</span>
      </div>
    </article>
  `;
}

function formatDate(str) {
  if (!str) return 'N/A';
  const d = new Date(str);
  if (isNaN(d)) return str;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}