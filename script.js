/* ============================================================
   SITEFORGE — script.js
   Modular, production-ready vanilla JS
   ============================================================ */

'use strict';

// ── STATE ──────────────────────────────────────────────────
const state = {
  logoBase64: null,
  heroImageBase64: null,
  galleryImages: [],   // [{base64, name}]
  serviceCount: 0,
  lastGeneratedHTML: null,
};

// ── DOM CACHE ──────────────────────────────────────────────
const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

// ── INIT ───────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initHoursTable();
  addServiceItem();   // start with one service
  bindEvents();
  bindColorPickers();
  updateProgress();
});

// ============================================================
// HOURS TABLE
// ============================================================
const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

function initHoursTable() {
  const table = $('#hours-table');
  table.innerHTML = '';
  DAYS.forEach((day, i) => {
    const row = document.createElement('div');
    row.className = 'hours-row';
    row.dataset.day = day;
    const defaultOpen  = (i < 5) ? '09:00' : (i === 5 ? '10:00' : '');
    const defaultClose = (i < 5) ? '18:00' : (i === 5 ? '16:00' : '');
    const isClosed = i === 6;
    row.innerHTML = `
      <span class="hours-day">${day}</span>
      <input class="field-input" type="time" name="open_${day}" value="${defaultOpen}" ${isClosed ? 'disabled' : ''} />
      <input class="field-input" type="time" name="close_${day}" value="${defaultClose}" ${isClosed ? 'disabled' : ''} />
      <label class="hours-closed-label">
        <input type="checkbox" name="closed_${day}" ${isClosed ? 'checked' : ''} />
        Closed
      </label>`;
    if (isClosed) row.classList.add('is-closed');
    table.appendChild(row);

    // Toggle closed state
    const cb = row.querySelector(`input[name="closed_${day}"]`);
    cb.addEventListener('change', () => {
      const inputs = row.querySelectorAll('input[type="time"]');
      inputs.forEach(inp => inp.disabled = cb.checked);
      row.classList.toggle('is-closed', cb.checked);
    });
  });
}

function getHoursData() {
  const hours = {};
  DAYS.forEach(day => {
    const row = $(`[data-day="${day}"]`, $('#hours-table'));
    if (!row) return;
    const cb = row.querySelector(`input[name="closed_${day}"]`);
    if (cb && cb.checked) {
      hours[day] = { closed: true };
    } else {
      hours[day] = {
        open:  row.querySelector(`input[name="open_${day}"]`)?.value  || '',
        close: row.querySelector(`input[name="close_${day}"]`)?.value || '',
      };
    }
  });
  return hours;
}

// ============================================================
// SERVICES LIST
// ============================================================
function addServiceItem() {
  state.serviceCount++;
  const idx = state.serviceCount;
  const list = $('#services-list');
  const item = document.createElement('div');
  item.className = 'service-item';
  item.dataset.idx = idx;
  item.innerHTML = `
    <div class="service-item__header">
      <span class="service-item__label">Item ${idx}</span>
      <button type="button" class="service-remove" title="Remove item">×</button>
    </div>
    <div class="field-group">
      <label class="field-label">Title</label>
      <input class="field-input" type="text" name="svc_title_${idx}" placeholder="e.g. Classic Haircut" />
    </div>
    <div class="field-group">
      <label class="field-label">Description</label>
      <input class="field-input" type="text" name="svc_desc_${idx}" placeholder="Brief description (optional)" />
    </div>
    <div class="service-row">
      <div class="field-group">
        <label class="field-label">Price (optional)</label>
        <input class="field-input" type="text" name="svc_price_${idx}" placeholder="e.g. €25" />
      </div>
      <div class="field-group">
        <label class="field-label">Category (optional)</label>
        <input class="field-input" type="text" name="svc_cat_${idx}" placeholder="e.g. Starters" />
      </div>
    </div>`;
  item.querySelector('.service-remove').addEventListener('click', () => {
    item.style.animation = 'none';
    item.style.opacity = '0';
    item.style.transform = 'translateY(-4px)';
    item.style.transition = 'all 0.2s ease';
    setTimeout(() => { item.remove(); updateProgress(); }, 200);
  });
  list.appendChild(item);
  updateProgress();
}

function getServicesData() {
  const items = $$('.service-item', $('#services-list'));
  return items.map(item => {
    const idx = item.dataset.idx;
    return {
      title: item.querySelector(`[name="svc_title_${idx}"]`)?.value.trim() || '',
      desc:  item.querySelector(`[name="svc_desc_${idx}"]`)?.value.trim()  || '',
      price: item.querySelector(`[name="svc_price_${idx}"]`)?.value.trim() || '',
      cat:   item.querySelector(`[name="svc_cat_${idx}"]`)?.value.trim()   || '',
    };
  }).filter(s => s.title);
}

// ============================================================
// IMAGE UPLOADS
// ============================================================
function handleImageUploads() {
  // Logo
  const logoInput  = $('#logo-upload');
  const logoPrev   = $('#logo-preview');
  const logoHolder = $('#logo-placeholder');
  const logoRemove = $('#logo-remove');

  logoInput.addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    if (!validateImage(file)) return;
    toBase64(file, b64 => {
      state.logoBase64 = b64;
      logoPrev.src = b64;
      logoPrev.style.display = 'block';
      logoHolder.style.display = 'none';
      logoRemove.style.display = 'block';
      updateProgress();
    });
  });
  logoRemove.addEventListener('click', e => {
    e.stopPropagation();
    state.logoBase64 = null;
    logoPrev.src = '';
    logoPrev.style.display = 'none';
    logoHolder.style.display = 'flex';
    logoRemove.style.display = 'none';
    logoInput.value = '';
  });

  // Hero image
  const heroInput  = $('#hero-image');
  const heroPrev   = $('#hero-preview');
  const heroHolder = $('#hero-placeholder');
  const heroRemove = $('#hero-remove');

  heroInput.addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    if (!validateImage(file)) return;
    toBase64(file, b64 => {
      state.heroImageBase64 = b64;
      heroPrev.src = b64;
      heroPrev.style.display = 'block';
      heroHolder.style.display = 'none';
      heroRemove.style.display = 'block';
      updateProgress();
    });
  });
  heroRemove.addEventListener('click', e => {
    e.stopPropagation();
    state.heroImageBase64 = null;
    heroPrev.src = '';
    heroPrev.style.display = 'none';
    heroHolder.style.display = 'flex';
    heroRemove.style.display = 'none';
    heroInput.value = '';
  });

  // Gallery
  const galleryInput = $('#gallery-images');
  galleryInput.addEventListener('change', e => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
      if (!validateImage(file, 8)) return;
      toBase64(file, b64 => {
        state.galleryImages.push({ base64: b64, name: file.name });
        renderGalleryThumb(b64, state.galleryImages.length - 1);
        updateProgress();
      });
    });
    galleryInput.value = '';
  });
}

function renderGalleryThumb(b64, idx) {
  const thumbs = $('#gallery-thumbs');
  const thumb  = document.createElement('div');
  thumb.className = 'gallery-thumb';
  thumb.dataset.idx = idx;
  thumb.innerHTML = `<img src="${b64}" alt="Gallery image" /><button class="gallery-thumb-remove" title="Remove">×</button>`;
  thumb.querySelector('.gallery-thumb-remove').addEventListener('click', () => {
    state.galleryImages[idx] = null;
    thumb.remove();
  });
  thumbs.appendChild(thumb);
}

function validateImage(file, maxMB = 5) {
  if (!file.type.startsWith('image/')) { showToast('Please select an image file.', 'error'); return false; }
  if (file.size > maxMB * 1024 * 1024) { showToast(`Image must be under ${maxMB}MB.`, 'error'); return false; }
  return true;
}

function toBase64(file, cb) {
  const reader = new FileReader();
  reader.onload = e => cb(e.target.result);
  reader.readAsDataURL(file);
}

// ============================================================
// FORM DATA COLLECTION
// ============================================================
function getFormData() {
  return {
    // Business
    businessName:  $('#business-name').value.trim(),
    tagline:       $('#tagline').value.trim(),
    description:   $('#description').value.trim(),
    primaryColor:  $('#primary-color').value,
    secondaryColor: $('#secondary-color').value,
    logo:          state.logoBase64,

    // Style
    stylePreset: $('input[name="stylePreset"]:checked')?.value || 'modern-minimal',

    // Hero
    heroTitle:    $('#hero-title').value.trim(),
    heroSubtitle: $('#hero-subtitle').value.trim(),
    heroCta:      $('#hero-cta').value.trim(),
    heroImage:    state.heroImageBase64,

    // Contact
    phone:    $('#phone').value.trim(),
    email:    $('#email').value.trim(),
    address:  $('#address').value.trim(),
    mapsLink: $('#maps-link').value.trim(),

    // Hours
    hours: getHoursData(),

    // Services
    services: getServicesData(),

    // Gallery
    gallery: state.galleryImages.filter(Boolean),

    // Social
    instagram: $('#instagram').value.trim(),
    facebook:  $('#facebook').value.trim(),
    website:   $('#website').value.trim(),
    whatsapp:  $('#whatsapp').value.trim(),
  };
}

// ============================================================
// FORM VALIDATION
// ============================================================
function validateForm(data) {
  let valid = true;

  // Clear previous errors
  $$('.field-error').forEach(el => el.textContent = '');
  $$('.field-input.invalid, .field-textarea.invalid').forEach(el => el.classList.remove('invalid'));

  if (!data.businessName) {
    setError('business-name', 'Business name is required.');
    valid = false;
  }
  if (!data.description) {
    setError('description', 'A business description is required.');
    valid = false;
  }
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    setError('email', 'Please enter a valid email address.');
    valid = false;
  }

  return valid;
}

function setError(fieldId, msg) {
  const field = $(`#${fieldId}`);
  const errEl = $(`[data-for="${fieldId}"]`);
  if (field) field.classList.add('invalid');
  if (errEl) errEl.textContent = msg;
  if (field) field.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ============================================================
// STYLE PRESETS
// ============================================================
const PRESETS = {
  'modern-minimal': {
    bodyBg:        '#ffffff',
    bodyText:      '#1a1a1a',
    navBg:         '#ffffff',
    navText:       '#1a1a1a',
    navBorder:     '1px solid rgba(0,0,0,0.08)',
    sectionBg:     '#ffffff',
    altBg:         '#f7f6f3',
    footerBg:      '#1a1a1a',
    footerText:    '#ffffff',
    headingFont:   "'Georgia', 'Times New Roman', serif",
    bodyFont:      "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    heroOverlay:   'rgba(255,255,255,0.55)',
    heroTextColor: '#1a1a1a',
    btnRadius:     '8px',
    cardRadius:    '12px',
    cardBg:        '#ffffff',
    cardBorder:    '1px solid rgba(0,0,0,0.08)',
    cardShadow:    '0 2px 16px rgba(0,0,0,0.07)',
    letterSpacing: '-0.02em',
  },
  'dark-luxury': {
    bodyBg:        '#0a0907',
    bodyText:      '#e8e0d0',
    navBg:         '#0f0d0b',
    navText:       '#e8e0d0',
    navBorder:     '1px solid rgba(200,170,90,0.15)',
    sectionBg:     '#0f0d0b',
    altBg:         '#141210',
    footerBg:      '#070605',
    footerText:    '#9a8a70',
    headingFont:   "'Georgia', 'Times New Roman', serif",
    bodyFont:      "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    heroOverlay:   'rgba(0,0,0,0.6)',
    heroTextColor: '#f0e8d0',
    btnRadius:     '4px',
    cardRadius:    '8px',
    cardBg:        '#141210',
    cardBorder:    '1px solid rgba(200,170,90,0.12)',
    cardShadow:    '0 4px 24px rgba(0,0,0,0.5)',
    letterSpacing: '0.01em',
  },
  'bold-colorful': {
    bodyBg:        '#f9f7f4',
    bodyText:      '#1a1a1a',
    navBg:         '#1a1a1a',
    navText:       '#ffffff',
    navBorder:     'none',
    sectionBg:     '#f9f7f4',
    altBg:         '#f0ece6',
    footerBg:      '#1a1a1a',
    footerText:    '#ffffff',
    headingFont:   "'Arial Black', 'Impact', 'Helvetica Neue', sans-serif",
    bodyFont:      "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    heroOverlay:   'rgba(0,0,0,0.35)',
    heroTextColor: '#ffffff',
    btnRadius:     '0px',
    cardRadius:    '0px',
    cardBg:        '#ffffff',
    cardBorder:    'none',
    cardShadow:    '4px 4px 0px rgba(0,0,0,0.9)',
    letterSpacing: '-0.03em',
  },
};

// ============================================================
// WEBSITE HTML GENERATOR
// ============================================================
function generateWebsiteHTML(data) {
  const preset  = PRESETS[data.stylePreset] || PRESETS['modern-minimal'];
  const primary = data.primaryColor   || '#1a1a2e';
  const accent  = data.secondaryColor || '#e8b86d';

  const displayName = data.businessName || 'Our Business';
  const heroTitle   = data.heroTitle    || displayName;
  const heroSub     = data.heroSubtitle || data.tagline || '';
  const heroCta     = data.heroCta      || '';

  // Generate sections conditionally
  const navLogoHTML   = buildNavLogo(data, preset, primary, accent);
  const heroHTML      = buildHeroSection(data, preset, primary, accent, heroTitle, heroSub, heroCta);
  const aboutHTML     = buildAboutSection(data, preset, primary, accent);
  const servicesHTML  = buildServicesSection(data, preset, primary, accent);
  const galleryHTML   = buildGallerySection(data, preset, primary, accent);
  const hoursHTML     = buildHoursSection(data, preset, primary, accent);
  const contactHTML   = buildContactSection(data, preset, primary, accent);
  const footerHTML    = buildFooter(data, preset, primary, accent);
  const css           = buildCSS(preset, primary, accent);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(displayName)}</title>
  <style>${css}</style>
</head>
<body>

  <!-- NAVIGATION -->
  <nav class="site-nav" id="site-nav">
    <div class="container nav-inner">
      ${navLogoHTML}
      <ul class="nav-links">
        ${aboutHTML  ? '<li><a href="#about">About</a></li>'    : ''}
        ${servicesHTML ? '<li><a href="#services">Services</a></li>' : ''}
        ${galleryHTML ? '<li><a href="#gallery">Gallery</a></li>' : ''}
        ${(hoursHTML || contactHTML) ? '<li><a href="#contact">Contact</a></li>' : ''}
      </ul>
      ${heroCta ? `<a href="#contact" class="btn btn-primary nav-cta">${esc(heroCta)}</a>` : ''}
      <button class="nav-toggle" id="nav-toggle" aria-label="Toggle menu">
        <span></span><span></span><span></span>
      </button>
    </div>
    <div class="nav-mobile-menu" id="nav-mobile-menu">
      <ul>
        ${aboutHTML  ? '<li><a href="#about">About</a></li>'    : ''}
        ${servicesHTML ? '<li><a href="#services">Services</a></li>' : ''}
        ${galleryHTML ? '<li><a href="#gallery">Gallery</a></li>' : ''}
        ${(hoursHTML || contactHTML) ? '<li><a href="#contact">Contact</a></li>' : ''}
        ${heroCta ? `<li><a href="#contact" class="btn btn-primary">${esc(heroCta)}</a></li>` : ''}
      </ul>
    </div>
  </nav>

  <!-- HERO -->
  ${heroHTML}

  <!-- ABOUT -->
  ${aboutHTML}

  <!-- SERVICES -->
  ${servicesHTML}

  <!-- GALLERY -->
  ${galleryHTML}

  <!-- HOURS + CONTACT -->
  <section id="contact" class="section section-contact alt-bg">
    <div class="container">
      <div class="contact-grid">
        ${hoursHTML}
        ${contactHTML}
      </div>
    </div>
  </section>

  <!-- FOOTER -->
  ${footerHTML}

  <script>
    // Smooth scroll
    document.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener('click', e => {
        const target = document.querySelector(a.getAttribute('href'));
        if (target) { e.preventDefault(); target.scrollIntoView({ behavior:'smooth', block:'start' }); }
      });
    });

    // Sticky nav shadow
    const nav = document.getElementById('site-nav');
    window.addEventListener('scroll', () => {
      nav.classList.toggle('scrolled', window.scrollY > 30);
    });

    // Mobile nav toggle
    const toggle = document.getElementById('nav-toggle');
    const mobileMenu = document.getElementById('nav-mobile-menu');
    if (toggle && mobileMenu) {
      toggle.addEventListener('click', () => {
        mobileMenu.classList.toggle('open');
        toggle.classList.toggle('open');
      });
      mobileMenu.querySelectorAll('a').forEach(a => {
        a.addEventListener('click', () => { mobileMenu.classList.remove('open'); toggle.classList.remove('open'); });
      });
    }
  <\/script>
</body>
</html>`;
}

// ── SECTION BUILDERS ──────────────────────────────────────

function buildNavLogo(data, preset, primary, accent) {
  if (data.logo) {
    return `<a href="#" class="nav-brand">
      <img src="${data.logo}" alt="${esc(data.businessName)} logo" class="nav-logo-img" />
      <span class="nav-brand-name">${esc(data.businessName || '')}</span>
    </a>`;
  }
  return `<a href="#" class="nav-brand">
    <span class="nav-logo-mark" style="background:${accent};color:${primary};">${(data.businessName || 'B').charAt(0).toUpperCase()}</span>
    <span class="nav-brand-name">${esc(data.businessName || '')}</span>
  </a>`;
}

function buildHeroSection(data, preset, primary, accent, title, sub, cta) {
  const bgStyle = data.heroImage
    ? `background-image: linear-gradient(${preset.heroOverlay}, ${preset.heroOverlay}), url('${data.heroImage}'); background-size:cover; background-position:center;`
    : `background: linear-gradient(135deg, ${primary} 0%, ${shiftColor(primary, 20)} 100%);`;
  const textColor = data.heroImage ? preset.heroTextColor : getContrastColor(primary);

  return `<section class="hero" style="${bgStyle}">
    <div class="hero-inner container" style="color:${textColor}">
      <h1 class="hero-title" style="color:${textColor}">${esc(title)}</h1>
      ${sub ? `<p class="hero-sub" style="color:${textColor}; opacity:0.85">${esc(sub)}</p>` : ''}
      ${cta ? `<div class="hero-actions">
        <a href="#contact" class="btn btn-primary btn-lg">${esc(cta)}</a>
        ${data.phone ? `<a href="tel:${esc(data.phone)}" class="btn btn-outline btn-lg" style="border-color:${textColor};color:${textColor};">${esc(data.phone)}</a>` : ''}
      </div>` : (data.phone ? `<div class="hero-actions"><a href="tel:${esc(data.phone)}" class="btn btn-outline btn-lg" style="border-color:${textColor};color:${textColor};">${esc(data.phone)}</a></div>` : '')}
    </div>
  </section>`;
}

function buildAboutSection(data, preset, primary, accent) {
  if (!data.description && !data.tagline) return '';
  return `<section id="about" class="section">
    <div class="container about-inner">
      <div class="section-label" style="color:${accent}">About Us</div>
      ${data.tagline ? `<h2 class="section-heading">${esc(data.tagline)}</h2>` : `<h2 class="section-heading">Who We Are</h2>`}
      ${data.description ? `<p class="about-desc">${esc(data.description).replace(/\n/g, '<br />')}</p>` : ''}
    </div>
  </section>`;
}

function buildServicesSection(data, preset, primary, accent) {
  if (!data.services || data.services.length === 0) return '';
  const cards = data.services.map(s => `
    <div class="service-card" style="background:${preset.cardBg};border:${preset.cardBorder};box-shadow:${preset.cardShadow};border-radius:${preset.cardRadius}">
      ${s.cat ? `<span class="service-cat" style="color:${accent}">${esc(s.cat)}</span>` : ''}
      <div class="service-card-header">
        <h3 class="service-title">${esc(s.title)}</h3>
        ${s.price ? `<span class="service-price" style="color:${accent}">${esc(s.price)}</span>` : ''}
      </div>
      ${s.desc ? `<p class="service-desc">${esc(s.desc)}</p>` : ''}
    </div>`).join('');
  return `<section id="services" class="section alt-bg">
    <div class="container">
      <div class="section-label" style="color:${accent}">What We Offer</div>
      <h2 class="section-heading">Services</h2>
      <div class="services-grid">${cards}</div>
    </div>
  </section>`;
}

function buildGallerySection(data, preset, primary, accent) {
  if (!data.gallery || data.gallery.length === 0) return '';
  const imgs = data.gallery.map(g => `
    <div class="gallery-item">
      <img src="${g.base64}" alt="${esc(g.name || 'Gallery image')}" loading="lazy" />
    </div>`).join('');
  return `<section id="gallery" class="section">
    <div class="container">
      <div class="section-label" style="color:${accent}">Our Work</div>
      <h2 class="section-heading">Gallery</h2>
      <div class="gallery-grid">${imgs}</div>
    </div>
  </section>`;
}

function buildHoursSection(data, preset, primary, accent) {
  if (!data.hours) return '';
  const hasHours = Object.values(data.hours).some(h => !h.closed && (h.open || h.close));
  if (!hasHours) return '';

  const rows = DAYS.map(day => {
    const h = data.hours[day];
    if (!h) return '';
    const timeText = h.closed ? '<span class="hours-closed">Closed</span>' : `<span>${formatTime(h.open)} – ${formatTime(h.close)}</span>`;
    return `<tr class="${h.closed ? 'is-closed' : ''}">
      <td class="hours-day">${day}</td>
      <td class="hours-time">${timeText}</td>
    </tr>`;
  }).join('');

  return `<div class="contact-col">
    <h3 class="contact-col-title" style="color:${accent}">Opening Hours</h3>
    <table class="hours-table-gen">
      <tbody>${rows}</tbody>
    </table>
  </div>`;
}

function buildContactSection(data, preset, primary, accent) {
  const hasContact = data.phone || data.email || data.address;
  const hasSocial  = data.instagram || data.facebook || data.website || data.whatsapp;
  if (!hasContact && !hasSocial) return '';

  const phoneHTML = data.phone
    ? `<a href="tel:${esc(data.phone)}" class="contact-item">
        <span class="contact-icon">${ICONS.phone}</span>
        <span>${esc(data.phone)}</span>
      </a>` : '';
  const emailHTML = data.email
    ? `<a href="mailto:${esc(data.email)}" class="contact-item">
        <span class="contact-icon">${ICONS.email}</span>
        <span>${esc(data.email)}</span>
      </a>` : '';
  const addrHTML  = data.address
    ? `<${data.mapsLink ? `a href="${esc(data.mapsLink)}" target="_blank" rel="noopener"` : 'div'} class="contact-item">
        <span class="contact-icon">${ICONS.location}</span>
        <span>${esc(data.address)}</span>
      </${data.mapsLink ? 'a' : 'div'}>` : '';

  const socialLinks = buildSocialLinks(data, accent, true);

  return `<div class="contact-col">
    <h3 class="contact-col-title" style="color:${accent}">Get In Touch</h3>
    <div class="contact-items">
      ${phoneHTML}${emailHTML}${addrHTML}
    </div>
    ${socialLinks ? `<div class="social-links-gen">${socialLinks}</div>` : ''}
  </div>`;
}

function buildSocialLinks(data, accent, inline = false) {
  const links = [];
  if (data.instagram) links.push({ url: data.instagram, icon: ICONS.instagram, label: 'Instagram' });
  if (data.facebook)  links.push({ url: data.facebook,  icon: ICONS.facebook,  label: 'Facebook'  });
  if (data.website)   links.push({ url: data.website,   icon: ICONS.website,   label: 'Website'   });
  if (data.whatsapp)  links.push({ url: data.whatsapp,  icon: ICONS.whatsapp,  label: 'WhatsApp'  });
  if (links.length === 0) return '';
  return links.map(l => `<a href="${esc(l.url)}" class="social-link" target="_blank" rel="noopener" aria-label="${l.label}" title="${l.label}">${l.icon}</a>`).join('');
}

function buildFooter(data, preset, primary, accent) {
  const year = new Date().getFullYear();
  const socialLinks = buildSocialLinks(data, accent);
  return `<footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-brand">
        ${data.logo ? `<img src="${data.logo}" alt="${esc(data.businessName)} logo" class="footer-logo" />` : ''}
        <span class="footer-name">${esc(data.businessName || '')}</span>
        ${data.tagline ? `<span class="footer-tagline">${esc(data.tagline)}</span>` : ''}
      </div>
      ${socialLinks ? `<div class="footer-social">${socialLinks}</div>` : ''}
      <div class="footer-copy">© ${year} ${esc(data.businessName || '')}. All rights reserved.</div>
    </div>
  </footer>`;
}

// ── CSS GENERATOR ─────────────────────────────────────────
function buildCSS(preset, primary, accent) {
  return `
/* ── Reset ── */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html { scroll-behavior: smooth; }
body {
  font-family: ${preset.bodyFont};
  background: ${preset.bodyBg};
  color: ${preset.bodyText};
  line-height: 1.6;
  font-size: 16px;
}
img { display: block; max-width: 100%; }
a { color: inherit; text-decoration: none; }

/* ── Container ── */
.container { max-width: 1160px; margin: 0 auto; padding: 0 24px; }

/* ── Buttons ── */
.btn {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 12px 28px; font-size: 14px; font-weight: 600;
  border-radius: ${preset.btnRadius}; cursor: pointer;
  transition: all 0.2s ease; border: 2px solid transparent;
  font-family: inherit; white-space: nowrap; text-decoration: none;
}
.btn-primary { background: ${accent}; color: ${getContrastColor(accent)}; border-color: ${accent}; }
.btn-primary:hover { filter: brightness(1.1); transform: translateY(-1px); }
.btn-outline { background: transparent; border-color: currentColor; }
.btn-outline:hover { background: rgba(255,255,255,0.1); }
.btn-lg { padding: 14px 32px; font-size: 15px; }

/* ── Navigation ── */
.site-nav {
  position: fixed; top: 0; left: 0; right: 0; z-index: 1000;
  background: ${preset.navBg}; border-bottom: ${preset.navBorder};
  transition: box-shadow 0.3s;
}
.site-nav.scrolled { box-shadow: 0 2px 20px rgba(0,0,0,0.12); }
.nav-inner {
  height: 68px; display: flex; align-items: center; justify-content: space-between; gap: 24px;
}
.nav-brand {
  display: flex; align-items: center; gap: 10px;
  font-size: 18px; font-weight: 700; color: ${preset.navText};
  letter-spacing: ${preset.letterSpacing}; text-decoration: none;
  flex-shrink: 0;
}
.nav-logo-img { height: 36px; width: auto; object-fit: contain; }
.nav-logo-mark {
  width: 36px; height: 36px; border-radius: 8px; display: flex;
  align-items: center; justify-content: center; font-size: 17px; font-weight: 700; flex-shrink: 0;
}
.nav-brand-name { font-size: 17px; font-weight: 700; }
.nav-links {
  display: flex; align-items: center; gap: 4px; list-style: none;
}
.nav-links a {
  display: block; padding: 8px 14px; font-size: 14px; font-weight: 500;
  color: ${preset.navText}; opacity: 0.75; border-radius: 6px;
  transition: opacity 0.2s, background 0.2s;
}
.nav-links a:hover { opacity: 1; background: rgba(128,128,128,0.1); }
.nav-cta { margin-left: 8px; padding: 9px 20px; font-size: 13px; }
.nav-toggle {
  display: none; flex-direction: column; gap: 5px; background: none; border: none;
  cursor: pointer; padding: 6px; flex-shrink: 0;
}
.nav-toggle span {
  display: block; width: 22px; height: 2px; background: ${preset.navText};
  transition: all 0.3s; border-radius: 2px;
}
.nav-toggle.open span:nth-child(1) { transform: translateY(7px) rotate(45deg); }
.nav-toggle.open span:nth-child(2) { opacity: 0; }
.nav-toggle.open span:nth-child(3) { transform: translateY(-7px) rotate(-45deg); }
.nav-mobile-menu {
  display: none; background: ${preset.navBg}; border-top: ${preset.navBorder};
}
.nav-mobile-menu.open { display: block; }
.nav-mobile-menu ul { list-style: none; padding: 12px 0 16px; }
.nav-mobile-menu li a {
  display: block; padding: 12px 24px; font-size: 15px; font-weight: 500;
  color: ${preset.navText}; opacity: 0.8; transition: opacity 0.2s;
}
.nav-mobile-menu li a.btn { margin: 12px 24px 0; display: inline-flex; }
.nav-mobile-menu li a:hover { opacity: 1; }

/* ── Hero ── */
.hero {
  min-height: 90vh; display: flex; align-items: center; justify-content: center;
  text-align: center; padding: 100px 24px 80px;
}
.hero-inner { max-width: 780px; margin: 0 auto; }
.hero-title {
  font-family: ${preset.headingFont};
  font-size: clamp(2.2rem, 6vw, 4.5rem);
  font-weight: 700; line-height: 1.1;
  letter-spacing: ${preset.letterSpacing};
  margin-bottom: 20px;
}
.hero-sub { font-size: clamp(1rem, 2.5vw, 1.25rem); opacity: 0.85; margin-bottom: 36px; max-width: 560px; margin-left: auto; margin-right: auto; }
.hero-actions { display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap; }

/* ── Sections ── */
.section { padding: 80px 0; }
.alt-bg { background: ${preset.altBg}; }
.section-label {
  font-size: 11px; font-weight: 700; letter-spacing: 0.12em;
  text-transform: uppercase; margin-bottom: 10px;
}
.section-heading {
  font-family: ${preset.headingFont};
  font-size: clamp(1.8rem, 4vw, 2.8rem); font-weight: 700;
  letter-spacing: ${preset.letterSpacing}; line-height: 1.15; margin-bottom: 40px;
}

/* ── About ── */
.about-inner { max-width: 720px; }
.about-desc { font-size: 1.1rem; line-height: 1.75; opacity: 0.8; }

/* ── Services ── */
.services-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px;
}
.service-card { padding: 24px; transition: transform 0.2s, box-shadow 0.2s; }
.service-card:hover { transform: translateY(-3px); }
.service-cat { font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; display: block; margin-bottom: 8px; }
.service-card-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 10px; }
.service-title { font-family: ${preset.headingFont}; font-size: 1.15rem; font-weight: 700; }
.service-price { font-size: 1.1rem; font-weight: 700; white-space: nowrap; flex-shrink: 0; }
.service-desc { font-size: 0.9rem; opacity: 0.7; line-height: 1.6; }

/* ── Gallery ── */
.gallery-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px;
}
.gallery-item { aspect-ratio: 1; overflow: hidden; border-radius: ${preset.cardRadius}; background: ${preset.altBg}; }
.gallery-item img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.4s ease; display: block; }
.gallery-item:hover img { transform: scale(1.05); }

/* ── Contact Section ── */
.section-contact { }
.contact-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 60px; }
.contact-col-title {
  font-family: ${preset.headingFont};
  font-size: 1.4rem; font-weight: 700; margin-bottom: 24px;
  letter-spacing: ${preset.letterSpacing};
}
/* Hours table */
.hours-table-gen { width: 100%; border-collapse: collapse; }
.hours-table-gen td { padding: 8px 0; font-size: 0.9rem; border-bottom: 1px solid rgba(128,128,128,0.1); }
.hours-table-gen .hours-day { font-weight: 600; width: 110px; }
.hours-table-gen .hours-time { text-align: right; opacity: 0.8; }
.hours-table-gen .is-closed td { opacity: 0.4; }
.hours-closed { font-style: italic; }
/* Contact items */
.contact-items { display: flex; flex-direction: column; gap: 16px; margin-bottom: 28px; }
.contact-item {
  display: flex; align-items: flex-start; gap: 12px; font-size: 0.95rem;
  text-decoration: none; color: inherit; transition: opacity 0.2s;
}
.contact-item:hover { opacity: 0.75; }
.contact-icon { flex-shrink: 0; margin-top: 2px; opacity: 0.6; }
.contact-icon svg { display: block; }
/* Social */
.social-links-gen { display: flex; gap: 10px; }
.social-link {
  width: 40px; height: 40px; border-radius: ${preset.btnRadius}; border: 1px solid rgba(128,128,128,0.2);
  display: flex; align-items: center; justify-content: center;
  color: ${preset.bodyText}; opacity: 0.7; transition: all 0.2s;
}
.social-link:hover { opacity: 1; border-color: ${accent}; color: ${accent}; transform: translateY(-2px); }
.social-link svg { display: block; }

/* ── Footer ── */
.site-footer { background: ${preset.footerBg}; color: ${preset.footerText}; padding: 48px 0 32px; }
.footer-inner { display: flex; flex-direction: column; align-items: center; gap: 20px; text-align: center; }
.footer-brand { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.footer-logo { height: 40px; width: auto; object-fit: contain; opacity: 0.85; }
.footer-name { font-size: 1.2rem; font-weight: 700; opacity: 0.9; }
.footer-tagline { font-size: 0.85rem; opacity: 0.5; }
.footer-social { display: flex; gap: 10px; }
.footer-social .social-link { border-color: rgba(255,255,255,0.15); color: ${preset.footerText}; }
.footer-social .social-link:hover { border-color: ${accent}; color: ${accent}; }
.footer-copy { font-size: 0.8rem; opacity: 0.4; margin-top: 8px; }

/* ── Responsive ── */
@media (max-width: 768px) {
  .nav-links { display: none; }
  .nav-cta { display: none; }
  .nav-toggle { display: flex; }
  .section { padding: 56px 0; }
  .contact-grid { grid-template-columns: 1fr; gap: 40px; }
  .services-grid { grid-template-columns: 1fr; }
  .gallery-grid { grid-template-columns: repeat(2, 1fr); }
  .hero { min-height: 80vh; padding: 100px 20px 60px; }
  .hero-actions { flex-direction: column; align-items: center; }
  .hero-actions .btn { width: 100%; max-width: 280px; justify-content: center; }
}
@media (max-width: 480px) {
  .gallery-grid { grid-template-columns: 1fr; }
}`;
}

// ── HELPER ICONS (inline SVG) ─────────────────────────────
const ICONS = {
  phone:     `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 10.5 19.79 19.79 0 0 1 1.6 1.87 2 2 0 0 1 3.58 0h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 7.91a16 16 0 0 0 6.14 6.14l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  email:     `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`,
  location:  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
  instagram: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>`,
  facebook:  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>`,
  website:   `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
  whatsapp:  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
};

// ── COLOR UTILS ───────────────────────────────────────────
function hexToRgb(hex) {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return { r, g, b };
}
function getContrastColor(hex) {
  const { r, g, b } = hexToRgb(hex);
  const lum = (0.299*r + 0.587*g + 0.114*b) / 255;
  return lum > 0.55 ? '#1a1a1a' : '#ffffff';
}
function shiftColor(hex, amount) {
  const { r, g, b } = hexToRgb(hex);
  const clamp = v => Math.min(255, Math.max(0, v));
  const toHex = v => v.toString(16).padStart(2,'0');
  return `#${toHex(clamp(r+amount))}${toHex(clamp(g+amount))}${toHex(clamp(b+amount))}`;
}
function formatTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12  = h % 12 || 12;
  return `${h12}:${String(m).padStart(2,'0')} ${ampm}`;
}
function esc(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;')
    .replace(/'/g,'&#039;');
}

// ============================================================
// PREVIEW
// ============================================================
function updatePreview(data) {
  const iframe  = $('#preview-iframe');
  const empty   = $('#preview-empty');
  const loading = $('#preview-loading');
  const dot     = $('.preview-dot');

  loading.style.display = 'flex';

  setTimeout(() => {
    const html = generateWebsiteHTML(data);
    state.lastGeneratedHTML = html;

    iframe.srcdoc = html;
    iframe.style.display = 'block';
    empty.style.display  = 'none';
    loading.style.display = 'none';

    dot.classList.add('active');

    // Enable download button
    $('#btn-download').disabled = false;

    showToast('Website preview generated!', 'success');
  }, 600);
}

// ============================================================
// DOWNLOAD
// ============================================================
function downloadWebsite(html) {
  if (!html) return;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  const name = ($('#business-name').value.trim().toLowerCase().replace(/\s+/g,'-') || 'website') + '.html';
  a.href     = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Website downloaded!', 'success');
}

// ============================================================
// PROGRESS
// ============================================================
function updateProgress() {
  const fields = [
    $('#business-name').value,
    $('#description').value,
    $('#tagline').value,
    $('#phone').value,
    $('#email').value,
    $('#address').value,
    $('#hero-title').value,
    state.logoBase64,
    state.heroImageBase64,
    getServicesData().length > 0,
    state.galleryImages.filter(Boolean).length > 0,
  ];
  const filled = fields.filter(Boolean).length;
  const pct    = Math.round((filled / fields.length) * 100);
  $('#form-progress-bar').style.width = pct + '%';
}

// ============================================================
// COLOR PICKERS
// ============================================================
function bindColorPickers() {
  const primaryInput  = $('#primary-color');
  const secondaryInput = $('#secondary-color');
  const primaryHex    = $('#primary-color-hex');
  const secondaryHex  = $('#secondary-color-hex');

  primaryInput.addEventListener('input', () => {
    primaryHex.textContent = primaryInput.value;
  });
  secondaryInput.addEventListener('input', () => {
    secondaryHex.textContent = secondaryInput.value;
  });
}

// ============================================================
// VIEWPORT CONTROLS
// ============================================================
function applyViewport(viewport) {
  const iframe = $('#preview-iframe');
  $$('.viewport-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.viewport === viewport));
  iframe.className = `preview-iframe viewport-${viewport}`;
}

// ============================================================
// MOBILE TABS
// ============================================================
function bindMobileTabs() {
  $$('.mobile-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      $$('.mobile-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const which = tab.dataset.tab;
      $('#panel-form').classList.toggle('tab-hidden', which === 'preview');
      $('#panel-preview').classList.toggle('tab-hidden', which === 'form');
    });
  });
}

// ============================================================
// TOAST NOTIFICATIONS
// ============================================================
function showToast(msg, type = 'info') {
  const container = $('#toast-container');
  const toast     = document.createElement('div');
  toast.className = `toast toast--${type}`;
  const icons = { success: '✓', error: '✕', info: '◈' };
  toast.innerHTML = `<span style="font-weight:700;font-size:14px;">${icons[type] || '◈'}</span> ${msg}`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.transition = 'opacity 0.3s, transform 0.3s';
    toast.style.opacity    = '0';
    toast.style.transform  = 'translateX(20px)';
    setTimeout(() => toast.remove(), 350);
  }, 3500);
}

// ============================================================
// RESET
// ============================================================
function resetForm() {
  if (!confirm('Are you sure you want to reset all fields? This cannot be undone.')) return;

  $('#site-form').reset();

  // Reset images
  state.logoBase64     = null;
  state.heroImageBase64 = null;
  state.galleryImages  = [];
  $('#logo-preview').style.display = 'none';
  $('#logo-placeholder').style.display = 'flex';
  $('#logo-remove').style.display = 'none';
  $('#hero-preview').style.display = 'none';
  $('#hero-placeholder').style.display = 'flex';
  $('#hero-remove').style.display = 'none';
  $('#gallery-thumbs').innerHTML = '';

  // Reset services
  $('#services-list').innerHTML = '';
  state.serviceCount = 0;
  addServiceItem();

  // Reset preview
  $('#preview-iframe').style.display = 'none';
  $('#preview-iframe').srcdoc = '';
  $('#preview-empty').style.display = 'flex';
  $('#btn-download').disabled = true;
  $('.preview-dot').classList.remove('active');
  state.lastGeneratedHTML = null;

  // Reset color displays
  $('#primary-color-hex').textContent   = '#1a1a2e';
  $('#secondary-color-hex').textContent = '#e8b86d';

  updateProgress();
  showToast('Form has been reset.', 'info');
}

// ============================================================
// EVENT BINDINGS
// ============================================================
function bindEvents() {
  // Image uploads
  handleImageUploads();

  // Add service
  $('#add-service').addEventListener('click', addServiceItem);

  // Generate buttons
  const generate = () => {
    const data = getFormData();
    if (!validateForm(data)) {
      showToast('Please fix the highlighted errors.', 'error');
      // Switch to form tab on mobile
      $$('.mobile-tab').forEach(t => t.classList.remove('active'));
      $('#panel-form').classList.remove('tab-hidden');
      $('#panel-preview').classList.add('tab-hidden');
      return;
    }
    updatePreview(data);
    // Switch to preview tab on mobile
    const previewTab = $('[data-tab="preview"]');
    if (previewTab) {
      $$('.mobile-tab').forEach(t => t.classList.remove('active'));
      previewTab.classList.add('active');
      $('#panel-form').classList.add('tab-hidden');
      $('#panel-preview').classList.remove('tab-hidden');
    }
  };
  $('#btn-generate').addEventListener('click', generate);
  $('#btn-generate-bottom').addEventListener('click', generate);
  $('#btn-start').addEventListener('click', () => {
    $('#business-name').focus();
    $$('.mobile-tab').forEach(t => t.classList.remove('active'));
    $('[data-tab="form"]').classList.add('active');
    $('#panel-form').classList.remove('tab-hidden');
    $('#panel-preview').classList.add('tab-hidden');
  });

  // Download
  $('#btn-download').addEventListener('click', () => {
    downloadWebsite(state.lastGeneratedHTML);
  });

  // Reset
  $('#btn-reset').addEventListener('click', resetForm);

  // Viewport controls
  $$('.viewport-btn').forEach(btn => {
    btn.addEventListener('click', () => applyViewport(btn.dataset.viewport));
  });

  // Mobile tabs
  bindMobileTabs();

  // Live progress update on any input
  $('#site-form').addEventListener('input', updateProgress);

  // Auto-fill hero title from business name if empty
  $('#business-name').addEventListener('blur', () => {
    const heroTitle = $('#hero-title');
    if (!heroTitle.value && $('#business-name').value) {
      heroTitle.placeholder = `e.g. Welcome to ${$('#business-name').value}`;
    }
  });
}