// ===== OPPORTUNITY DETAIL PAGE =====

document.addEventListener('DOMContentLoaded', async () => {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');

  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => {
      mainNav.classList.toggle('open');
    });
  }

  const ok = await Data.load();
  if (!ok) return;

  const params = new URLSearchParams(window.location.search);

  const id =
    window.OPPORTUNITY_PAGE_ID ||
    params.get('id');

  const op = Data.opportunities.find(
    o => String(o.id) === String(id)
  );

  if (!op) {
    document.getElementById('detailNotFound').style.display = 'block';
    if (window.lucide) lucide.createIcons();
    return;
  }

  renderDetail(op);
  renderRelated(op);
  buildSidebarNav();
  initScrollSpy();
});

function getOpportunityUrl(id) {
  return `${window.location.origin}/opportunity/${encodeURIComponent(id)}/`;
}
// ===== MAIN DETAIL RENDERER =====

function renderDetail(op) {
  document.title = `${op.title} — OpportunitiesOrbit`;

  document.getElementById('detailContent').style.display = 'grid';

  const catObj = Data.categories.find(c => c.slug === op.category);
  const catName = catObj
    ? catObj.name
    : (op.category || 'Opportunities');

  // Breadcrumbs and badges
  const crumbCat = document.getElementById('crumbCat');
  crumbCat.textContent = catName;
  crumbCat.href = `category.html?type=${encodeURIComponent(op.category || 'scholarships')}`;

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

  // Title and organization
  document.getElementById('detailTitle').textContent = op.title;
  document.getElementById('detailOrg').textContent =
    op.organization || 'Official Host';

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

  document.getElementById('detailDate').textContent =
    formatDate(op.dateAdded);

  // Cover image
  const bannerEl = document.getElementById('detailBanner');

  if (bannerEl) {
    bannerEl.innerHTML = '';

    if (op.image) {
      const banner = document.createElement('div');
      banner.className = 'oc-hero-banner';

      const img = document.createElement('img');
      img.src = op.image;
      img.alt = op.title || 'Opportunity image';

      img.onerror = function () {
        banner.innerHTML = `
          <div class="pro-card-thumb-fallback">
            <span>OpportunitiesOrbit</span>
          </div>
        `;
      };

      banner.appendChild(img);
      bannerEl.appendChild(banner);
    }
  }

  // Right-side summary
  const locationText =
    op.city && op.country && !op.country.includes(op.city)
      ? `${op.city}, ${op.country}`
      : (op.country || 'Multiple');

  document.getElementById('hlCountry').textContent = locationText;
  document.getElementById('hlLevel').textContent =
    op.studyLevel || 'Any Level';
  document.getElementById('hlField').textContent =
    op.field || 'All Fields';
  document.getElementById('hlDuration').textContent =
    op.duration || 'Varies';

  const formattedDeadline = formatDate(op.deadline);

  document.getElementById('hlDeadline').textContent =
    formattedDeadline;

  document.getElementById('ctaDeadline').textContent =
    formattedDeadline;

  const deadlineHeading = document.getElementById('deadlineHeading');

  if (deadlineHeading) {
    deadlineHeading.textContent =
      `${op.title} Application Deadline:`;
  }

  // Program description
  const descEl = document.getElementById('detailDesc');

  if (descEl) {
    descEl.innerHTML = renderFormattedContent(
      op.description || 'Details available on the official portal.',
      op
    );
  }

  // Benefits introduction
  const benefitsIntro = document.getElementById('detailBenefitsIntro');

  if (benefitsIntro) {
    benefitsIntro.textContent =
      `Selected recipients of the ${op.title} receive financial support covering the following areas:`;
  }

  // Benefits list
  const benefitsEl = document.getElementById('detailBenefitsList');

  if (benefitsEl) {
    const benefitItems = splitItems(
      op.benefits,
      'See official website for full financial coverage.'
    );

    benefitsEl.innerHTML = benefitItems
      .map(item => `<li>${renderInlineLinks(capitalizeFirst(item), op)}</li>`)
      .join('');
  }

  // Eligibility list
  const eligEl = document.getElementById('detailEligibilityList');

  if (eligEl) {
    const eligibilityItems = splitItems(
      op.eligibility,
      'Check official eligibility guidelines.'
    );

    eligEl.innerHTML = eligibilityItems
      .map(item => `<li>${renderInlineLinks(capitalizeFirst(item), op)}</li>`)
      .join('');
  }

  // Application procedure
  const processEl = document.getElementById('detailProcess');

  if (processEl) {
    processEl.innerHTML = renderFormattedContent(
      op.applicationProcess ||
      'Submit your application online via the official portal.',
      op
    );
  }

  // Apply and official buttons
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

  // Social sharing
  const pageUrl = encodeURIComponent(window.location.href);

  const shareText = encodeURIComponent(
    `${op.title} — Apply before ${formattedDeadline}`
  );

  const shareFb = document.getElementById('shareFb');
  const shareTw = document.getElementById('shareTw');
  const shareLi = document.getElementById('shareLi');
  const shareWa = document.getElementById('shareWa');

  if (shareFb) {
    shareFb.href =
      `https://www.facebook.com/sharer/sharer.php?u=${pageUrl}`;
  }

  if (shareTw) {
    shareTw.href =
      `https://twitter.com/intent/tweet?url=${pageUrl}&text=${shareText}`;
  }

  if (shareLi) {
    shareLi.href =
      `https://www.linkedin.com/sharing/share-offsite/?url=${pageUrl}`;
  }

  if (shareWa) {
    shareWa.href =
      `https://api.whatsapp.com/send?text=${shareText}%20${pageUrl}`;
  }

  // Copy page link
  const copyBtn = document.getElementById('copyLinkBtn');

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const label = document.getElementById('copyLinkText');

      try {
        await navigator.clipboard.writeText(window.location.href);

        if (label) {
          label.textContent = 'Link Copied';

          setTimeout(() => {
            label.textContent = 'Copy Page Link';
          }, 2200);
        }
      } catch (error) {
        console.error('Unable to copy page link:', error);
      }
    });
  }

  // SEO metadata
  updateSEO(op);

  if (window.lucide) lucide.createIcons();
}


// ===== FORMATTED CONTENT RENDERER =====


// ===== FORMATTED CONTENT RENDERER =====


function renderFormattedContent(raw, op) {
  if (!raw) return '';

  const lines = String(raw)
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n');

  let html = '';
  let paragraph = [];
  let listItems = [];

  function flushParagraph() {
    if (paragraph.length) {
      html += `<p>${renderInlineLinks(paragraph.join(' '), op)}</p>`;
      paragraph = [];
    }
  }

  function flushList() {
    if (listItems.length) {
      html += `<ul class="ibm-list">${listItems
        .map(item => `<li>${renderInlineLinks(item, op)}</li>`)
        .join('')}</ul>`;
      listItems = [];
    }
  }

  function getTableCells(line) {
    return line.trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map(cell => cell.trim());
  }

  function isTableSeparator(line) {
    return /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(
      line.trim()
    );
  }

  function renderTable(rows) {
    if (rows.length < 2) return '';

    const headers = getTableCells(rows[0]);
    const bodyRows = rows.slice(1);

    let table = `
      <div style="width:100%; overflow-x:auto; margin:20px 0;">
        <table style="
          width:100%;
          border-collapse:collapse;
          font-size:15px;
          line-height:1.6;
        ">
          <thead>
            <tr>
              ${headers.map(cell => `
                <th style="
                  background:#1b75bc;
                  color:#fff;
                  padding:12px;
                  text-align:left;
                  border:1px solid #ddd;
                ">${renderInlineLinks(cell, op)}</th>
              `).join('')}
            </tr>
          </thead>
          <tbody>
            ${bodyRows.map(row => {
              const cells = getTableCells(row);

              return `
                <tr>
                  ${headers.map((_, index) => `
                    <td style="
                      padding:11px 12px;
                      border:1px solid #ddd;
                      vertical-align:top;
                    ">${renderInlineLinks(cells[index] || '', op)}</td>
                  `).join('')}
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    return table;
  }

  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (!trimmed) {
      flushParagraph();
      flushList();
      i++;
      continue;
    }

    // Markdown table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      flushParagraph();
      flushList();

      const tableRows = [trimmed];
      i += 2;

      while (
        i < lines.length &&
        lines[i].trim().includes('|') &&
        lines[i].trim() !== ''
      ) {
        tableRows.push(lines[i].trim());
        i++;
      }

      html += renderTable(tableRows);
      continue;
    }

    // Markdown headings
    const markdownHeading = trimmed.match(/^(#{1,3})\s+(.+)$/);

    if (markdownHeading) {
      flushParagraph();
      flushList();

      const level = markdownHeading[1].length;
      const tag = level === 3 ? 'h3' : 'h2';

      html += `<${tag} style="margin-top:28px;">${renderInlineLinks(
        markdownHeading[2],
        op
      )}</${tag}>`;

      i++;
      continue;
    }

    // Existing uppercase headings
    const headingMatch = trimmed.match(
      /^([A-Z][A-Z0-9\s&/\-]{2,60})\s*:\s*(.*)$/
    );

    if (headingMatch) {
      flushParagraph();
      flushList();

      const formattedTitle = formatHeadingTitle(headingMatch[1]);

      html += `<h2 style="margin-top:28px;">${escapeHTML(
        formattedTitle
      )}</h2>`;

      if (headingMatch[2]) {
        html += `<p>${renderInlineLinks(headingMatch[2], op)}</p>`;
      }

      i++;
      continue;
    }

    // Bullet points
    if (/^[-•*]\s+/.test(trimmed)) {
      flushParagraph();

      listItems.push(trimmed.replace(/^[-•*]\s+/, ''));

      i++;
      continue;
    }

    // Numbered steps
    const stepMatch = trimmed.match(
      /^((?:Step\s*)?\d+[.)\-:]?)\s*(.+)$/i
    );

    if (stepMatch) {
      flushParagraph();
      flushList();

      html += `<p><strong>${escapeHTML(
        stepMatch[1]
      )}</strong> ${renderInlineLinks(stepMatch[2], op)}</p>`;

      i++;
      continue;
    }

    flushList();
    paragraph.push(trimmed);
    i++;
  }

  flushParagraph();
  flushList();

  return html;
}


// Convert "SELECTION PROCESS" -> "Selection Process"
function formatHeadingTitle(str) {
  const minorWords = new Set(['and', 'of', 'the', 'in', 'to', 'for', 'on', 'at', 'by', 'with']);
  return String(str)
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((word, idx) =>
      idx > 0 && minorWords.has(word)
        ? word
        : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(' ');
}


// ===== INLINE LINKS =====


// ===== INLINE LINKS AND MARKDOWN FORMATTING =====

function renderInlineLinks(text, op) {

  // Protect existing anchor tags
  const savedLinks = [];

  const protectedText = String(text).replace(
    /<a\s+[^>]*href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gi,
    (_, href, label) => {
      const token = `__SAVED_LINK_${savedLinks.length}__`;

      savedLinks.push(
        `<a href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)}</a>`
      );

      return token;
    }
  );

  // Escape HTML for safety
  let html = escapeHTML(protectedText);

  // Markdown links
  html = html.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );

  // Bold text: **Example**
  html = html.replace(
    /\*\*(.+?)\*\*/g,
    '<strong>$1</strong>'
  );

  // Italic text: *Example*
  html = html.replace(
    /(^|[^*])\*([^*\n]+)\*(?!\*)/g,
    '$1<em>$2</em>'
  );

  // Restore protected links
  savedLinks.forEach((linkHtml, idx) => {
    html = html.replace(`__SAVED_LINK_${idx}__`, linkHtml);
  });

  // Automatically link official portal references
  const portalUrl = (
    op.applicationLink ||
    op.officialWebsite ||
    ''
  ).trim();

  if (portalUrl && !html.includes('<a ')) {
    html = html.replace(
      /\b(official portal|official website|application portal)\b/gi,
      `<a href="${escapeHTML(portalUrl)}" target="_blank" rel="noopener noreferrer">$1</a>`
    );
  }

  return html;
}


// ===== SPLIT BENEFITS AND ELIGIBILITY =====

function splitItems(raw, fallback) {
  if (!raw) return [fallback];

  const parts = String(raw)
    .split(/\||;|\r?\n/)
    .map(item => item.trim())
    .filter(Boolean);

  return parts.length ? parts : [fallback];
}


// ===== SEO METADATA =====

function updateSEO(op) {
  const seo = op.seo || {};
	const canonicalUrl = getOpportunityUrl(op.id);
	let canonical = document.querySelector('link[rel="canonical"]');
	if (!canonical) {
		canonical = document.createElement('link');
		canonical.rel = 'canonical';
		document.head.appendChild(canonical);
	}
	canonical.href = canonicalUrl;
 

  const title = seo.title || `${op.title} — OpportunitiesOrbit`;

  const description =
    seo.description ||
    `Explore the ${op.title}, including eligibility, benefits, application details and deadlines.`;

  document.title = title;

  setMetaTag('name', 'description', description);
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', description);
  setMetaTag('property', 'og:type', 'article');
  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', description);

  if (op.image) {
    setMetaTag('property', 'og:image', op.image);
    setMetaTag('name', 'twitter:image', op.image);
  }

  if (seo.canonical) {
    let canonical = document.querySelector('link[rel="canonical"]');

    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }

    canonical.href = seo.canonical;
  }
}


function setMetaTag(attribute, key, content) {
  let element = document.querySelector(
    `meta[${attribute}="${key}"]`
  );

  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }

  element.content = content;
}


// ===== AUTO-BUILD LEFT SIDEBAR FROM ALL HEADINGS =====

function buildSidebarNav() {
  const railNav = document.getElementById('railNav');
  const body = document.querySelector('.ibm-body');
  if (!railNav || !body) return;

  const headings = Array.from(body.querySelectorAll('h2, h3'));
  if (!headings.length) return;

  railNav.innerHTML = headings.map((heading, idx) => {
    const parentSection = heading.closest('section');
    // Only reuse parent section id for the section's direct first H2
    let targetId = heading.id || (
      heading.tagName === 'H2' &&
      parentSection?.id &&
      parentSection.querySelector('h2') === heading
        ? parentSection.id
        : ''
    );

    if (!targetId) {
      targetId = 'sec-auto-' + idx;
      heading.id = targetId;
    }

    let label = heading.textContent.trim();
    if (label === label.toUpperCase() && label.length > 3) {
      label = formatHeadingTitle(label);
    }

    return `<a href="#${targetId}"${idx === 0 ? ' class="active"' : ''}><span>&#9656;</span> ${escapeHTML(label)}</a>`;
  }).join('');
}


// ===== SCROLL SPY =====

function initScrollSpy() {
  const navLinks = Array.from(
    document.querySelectorAll('#railNav a')
  );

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
    navLinks.forEach(link => link.classList.remove('active'));

    if (activeLink) {
      activeLink.classList.add('active');
    }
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

    if (
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 40
    ) {
      current = sections[sections.length - 1].link;
    }

    setActive(current);
  }

  navLinks.forEach(link => {
    link.addEventListener('click', () => setActive(link));
  });

  window.addEventListener('scroll', updateOnScroll, {
    passive: true
  });

  updateOnScroll();
}


// ===== RELATED OPPORTUNITIES =====

function renderRelated(currentOp) {
  const related = Data.opportunities
    .filter(op =>
      op.category === currentOp.category &&
      String(op.id) !== String(currentOp.id)
    )
    .slice(0, 3);

  if (!related.length) return;

  const section = document.getElementById('relatedSection');

  if (section) {
    section.style.display = 'block';
  }

  const viewAll = document.getElementById('relatedViewAll');

  if (viewAll) {
    viewAll.href =
      `category.html?type=${encodeURIComponent(currentOp.category)}`;
  }

  const grid = document.getElementById('relatedGrid');

  if (grid) {
    grid.innerHTML = related.map(cardHTML).join('');
  }

  if (window.lucide) lucide.createIcons();
}


function cardHTML(op) {
  const imageHTML = op.image
    ? `<img src="${escapeHTML(op.image)}"
        alt="${escapeHTML(op.title)}"
        loading="lazy"
        onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">`
    : '';

  const fallbackDisplay = op.image ? 'none' : 'flex';

  return `
    <article class="pro-card">
      <a href="${getOpportunityUrl(op.id)}"
         class="pro-card-thumb">

        ${imageHTML}

        <div class="pro-card-thumb-fallback"
             style="display:${fallbackDisplay};">
          <span>OpportunitiesOrbit</span>
        </div>
      </a>

      <div class="pro-card-body">
        <h3 class="pro-card-title">
          <a href="${getOpportunityUrl(op.id)}">
            ${escapeHTML(op.title)}
          </a>
        </h3>
      </div>
    </article>
  `;
}


// ===== HELPER FUNCTIONS =====

function capitalizeFirst(str) {
  if (!str) return '';

  return str.charAt(0).toUpperCase() + str.slice(1);
}


function formatDate(str) {
  if (!str) return 'Open';

  const date = new Date(str);

  if (isNaN(date)) return str;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}


function formatFundingLabel(val) {
  if (!val) return 'Funded';

  return val
    .split('-')
    .map(word =>
      word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(' ');
}


function escapeHTML(str) {
  if (str == null) return '';

  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
