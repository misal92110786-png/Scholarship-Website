// ===== OPPORTUNITY DETAIL PAGE =====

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

  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

  const op = Data.opportunities.find(o => String(o.id) === String(id));

  if (!op) {
    document.getElementById('detailNotFound').style.display = 'block';
    if (window.lucide) lucide.createIcons();
    return;
  }

  renderDetail(op);
  renderRelated(op);
  initScrollSpy();
});

function renderDetail(op) {
  document.title = `${op.title} — OpportunitiesOrbit`;
  document.getElementById('detailContent').style.display = 'grid';

  const catObj = Data.categories.find(c => c.slug === op.category);
  const catName = catObj ? catObj.name : (op.category || 'Opportunities');

  // Breadcrumb & Badges
  const crumbCat = document.getElementById('crumbCat');
  crumbCat.textContent = catName;
  crumbCat.href = `category.html?type=${op.category || 'scholarships'}`;
  document.getElementById('crumbTitle').textContent = op.title;

  document.getElementById('detailCatBadge').textContent = catName;

  const fundingBadge = document.getElementById('detailFundingBadge');
  if (op.funding === 'fully-funded') {
    fundingBadge.textContent = 'Fully Funded';
    fundingBadge.className = 'pro-badge pro-badge-funded';
  } else {
    fundingBadge.textContent = formatFundingLabel(op.funding);
    fundingBadge.className = 'pro-badge pro-badge-neutral';
  }

  // Title & Meta
  document.getElementById('detailTitle').textContent = op.title;
  document.getElementById('detailOrg').textContent = op.organization || 'Official Host';
  const orgLink = document.getElementById('detailOrgLink');
  const cleanOfficialUrl = (op.officialWebsite || '').trim();
  const cleanApplyUrl = (op.applicationLink || '').trim();

  if (orgLink) {
    if (cleanOfficialUrl) {
      orgLink.href = cleanOfficialUrl;
    } else {
      orgLink.removeAttribute('href');
    }
  }
  document.getElementById('detailDate').textContent = formatDate(op.dateAdded);

  // Cover Image Banner
  const bannerEl = document.getElementById('detailBanner');
  if (bannerEl) {
    bannerEl.innerHTML = op.image
      ? `<div class="oc-hero-banner">
           <img src="${op.image}" alt="${op.title}" onerror="this.parentElement.style.display='none'">
         </div>`
      : '';
  }

  // Right Rail Summary
  const locationText = op.city && op.country && !op.country.includes(op.city)
    ? `${op.city}, ${op.country}`
    : (op.country || 'Multiple');
  document.getElementById('hlCountry').textContent = locationText;
  document.getElementById('hlLevel').textContent = op.studyLevel || 'Any Level';
  document.getElementById('hlField').textContent = op.field || 'All Fields';
  document.getElementById('hlDuration').textContent = op.duration || 'Varies';

  const formattedDeadline = formatDate(op.deadline);
  document.getElementById('hlDeadline').textContent = formattedDeadline;
  document.getElementById('ctaDeadline').textContent = formattedDeadline;

  const deadlineHeading = document.getElementById('deadlineHeading');
  if (deadlineHeading) {
    deadlineHeading.textContent = `${op.title} Application Deadline:`;
  }

  // Editorial Body (supports [Label](https://url) inline links)
  const descEl = document.getElementById('detailDesc');
  descEl.innerHTML = renderInlineLinks(
    op.description || 'Details available on the official portal.',
    op
  );

  const benefitsIntro = document.getElementById('detailBenefitsIntro');
  if (benefitsIntro) {
    benefitsIntro.textContent = `Selected recipients of the ${op.title} receive financial support covering the following areas:`;
  }

  const benefitsEl = document.getElementById('detailBenefitsList');
  const benefitItems = splitItems(op.benefits, 'See official website for full financial coverage.');
  benefitsEl.innerHTML = benefitItems
    .map(item => `<li>${renderInlineLinks(capitalizeFirst(item), op)}</li>`)
    .join('');

  const eligEl = document.getElementById('detailEligibilityList');
  const eligItems = splitItems(op.eligibility, 'Check official eligibility guidelines.');
  eligEl.innerHTML = eligItems
    .map(item => `<li>${renderInlineLinks(capitalizeFirst(item), op)}</li>`)
    .join('');

  const processEl = document.getElementById('detailProcess');
  processEl.innerHTML = renderInlineLinks(
    op.applicationProcess || 'Submit your application online via the official portal.',
    op
  );

  // Action Buttons (auto-hide if URLs are missing)
  const officialBtn = document.getElementById('btnOfficial');
  const applyBtn = document.getElementById('btnApply');
  const sideApplyBtn = document.getElementById('sideBtnApply');
  const resolvedApplyUrl = cleanApplyUrl || cleanOfficialUrl;

  if (officialBtn) {
    if (cleanOfficialUrl) {
      officialBtn.href = cleanOfficialUrl;
      officialBtn.style.display = '';
    } else {
      officialBtn.style.display = 'none';
    }
  }

  if (resolvedApplyUrl) {
    if (applyBtn) {
      applyBtn.href = resolvedApplyUrl;
      applyBtn.style.display = '';
    }
    if (sideApplyBtn) {
      sideApplyBtn.href = resolvedApplyUrl;
      sideApplyBtn.style.display = '';
    }
  } else {
    if (applyBtn) applyBtn.style.display = 'none';
    if (sideApplyBtn) sideApplyBtn.style.display = 'none';
  }

  // Social Share Buttons
  const pageUrl = encodeURIComponent(window.location.href);
  const shareText = encodeURIComponent(`${op.title} — Apply before ${formattedDeadline}`);

  const shareFb = document.getElementById('shareFb');
  const shareTw = document.getElementById('shareTw');
  const shareLi = document.getElementById('shareLi');
  const shareWa = document.getElementById('shareWa');

  if (shareFb) shareFb.href = `https://www.facebook.com/sharer/sharer.php?u=${pageUrl}`;
  if (shareTw) shareTw.href = `https://twitter.com/intent/tweet?url=${pageUrl}&text=${shareText}`;
  if (shareLi) shareLi.href = `https://www.linkedin.com/sharing/share-offsite/?url=${pageUrl}`;
  if (shareWa) shareWa.href = `https://api.whatsapp.com/send?text=${shareText}%20${pageUrl}`;

  // Copy Page Link Button
  const copyBtn = document.getElementById('copyLinkBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(window.location.href);
      const label = document.getElementById('copyLinkText');
      if (label) {
        label.textContent = 'Link Copied';
        setTimeout(() => { label.textContent = 'Copy Page Link'; }, 2200);
      }
    });
  }

  if (window.lucide) lucide.createIcons();
}

// Automatically highlights the active left-rail section as the user scrolls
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

    // If scrolled to the very bottom of the page, activate the last item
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

function renderInlineLinks(text, op) {
  let html = escapeHTML(text);

  html = html.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );

  const portalUrl = (op.applicationLink || op.officialWebsite || '').trim();
  if (portalUrl && !html.includes('<a ')) {
    html = html.replace(
      /\b(official portal|official website|application portal)\b/gi,
      `<a href="${escapeHTML(portalUrl)}" target="_blank" rel="noopener noreferrer">$1</a>`
    );
  }

  return html;
}

function splitItems(raw, fallback) {
  if (!raw) return [fallback];
  const parts = String(raw)
    .split(/,(?![^(]*\))|\n|;/)
    .map(s => s.trim())
    .filter(Boolean);
  return parts.length ? parts : [fallback];
}

function capitalizeFirst(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function renderRelated(currentOp) {
  const related = Data.opportunities
    .filter(o => o.category === currentOp.category && String(o.id) !== String(currentOp.id))
    .slice(0, 3);

  if (related.length === 0) return;

  const section = document.getElementById('relatedSection');
  section.style.display = 'block';

  const viewAll = document.getElementById('relatedViewAll');
  if (viewAll) viewAll.href = `category.html?type=${currentOp.category}`;

  document.getElementById('relatedGrid').innerHTML = related.map(cardHTML).join('');
  if (window.lucide) lucide.createIcons();
}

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

function escapeHTML(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}