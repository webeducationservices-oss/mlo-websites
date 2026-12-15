/* ========================================
   MLO Websites — Global JS
   ======================================== */

document.addEventListener('DOMContentLoaded', () => {

  /* ---------- Mobile Nav ---------- */
  const toggle = document.querySelector('.mobile-toggle');
  const nav    = document.querySelector('.nav-links');
  if (toggle && nav) {
    const setNav = open => {
      toggle.classList.toggle('active', open);
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', () => setNav(!nav.classList.contains('open')));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setNav(false); toggle.focus(); }
    });
    nav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => setNav(false));
    });
  }

  /* ---------- FAQ Accordion ---------- */
  document.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.parentElement;
      const isOpen = item.classList.contains('active');
      // close all
      document.querySelectorAll('.faq-item').forEach(i => {
        i.classList.remove('active');
        i.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) { item.classList.add('active'); btn.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* ---------- Form Tabs ---------- */
  document.querySelectorAll('.form-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      // tabs
      document.querySelectorAll('.form-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      // panels
      document.querySelectorAll('.form-panel').forEach(p => p.classList.remove('active'));
      const panel = document.getElementById(target);
      if (panel) panel.classList.add('active');
    });
  });

  /* ---------- Multi-Step Wizard ---------- */
  function initWizard(formPanel) {
    const panels = formPanel.querySelectorAll('.wizard-panel');
    const progress = formPanel.querySelector('.wizard-progress');
    if (!panels.length || !progress) return;

    const totalSteps = parseInt(progress.dataset.steps) || panels.length;
    const progressBar = progress.querySelector('.wizard-progress-bar');
    const stepIndicators = progress.querySelectorAll('.wizard-step');

    function goToStep(stepNum) {
      // Validate current step required fields before moving forward
      const currentPanel = formPanel.querySelector('.wizard-panel.active');
      const currentStep = parseInt(currentPanel.dataset.step);

      if (stepNum > currentStep) {
        if (!window.mloValidate(currentPanel)) return;
      }

      // Hide all panels, show target
      panels.forEach(p => p.classList.remove('active'));
      const target = formPanel.querySelector(`.wizard-panel[data-step="${stepNum}"]`);
      if (target) target.classList.add('active');

      // Update progress bar
      const pct = (stepNum / totalSteps) * 100;
      progressBar.style.width = pct + '%';

      // Update step indicators
      stepIndicators.forEach(ind => {
        const indStep = parseInt(ind.dataset.step);
        ind.classList.remove('active', 'completed');
        if (indStep < stepNum) ind.classList.add('completed');
        else if (indStep === stepNum) ind.classList.add('active');
      });

      // Scroll to top of form
      const formTop = formPanel.closest('form') || formPanel;
      formTop.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Next buttons
    formPanel.querySelectorAll('.wizard-next').forEach(btn => {
      btn.addEventListener('click', () => {
        const current = formPanel.querySelector('.wizard-panel.active');
        const step = parseInt(current.dataset.step);
        if (step < totalSteps) goToStep(step + 1);
      });
    });

    // Prev buttons
    formPanel.querySelectorAll('.wizard-prev').forEach(btn => {
      btn.addEventListener('click', () => {
        const current = formPanel.querySelector('.wizard-panel.active');
        const step = parseInt(current.dataset.step);
        if (step > 1) goToStep(step - 1);
      });
    });

    // Allow clicking step indicators to navigate (only to completed or current steps)
    stepIndicators.forEach(ind => {
      ind.style.cursor = 'pointer';
      ind.addEventListener('click', () => {
        const targetStep = parseInt(ind.dataset.step);
        const currentPanel = formPanel.querySelector('.wizard-panel.active');
        const currentStep = parseInt(currentPanel.dataset.step);
        // Only allow going backward or to current step
        if (targetStep <= currentStep) {
          goToStep(targetStep);
        }
      });
    });
  }

  // Initialize all wizards
  document.querySelectorAll('.form-panel').forEach(panel => {
    if (panel.querySelector('.wizard-progress')) {
      initWizard(panel);
    }
  });

  /* ---------- Scroll Animation ---------- */
  // Content is visible by default; only blocks below the fold get the entrance effect
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.remove('will-animate'); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.1 });
    document.querySelectorAll('.animate-in').forEach(el => {
      if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('will-animate'); observer.observe(el); }
    });
  }

  /* ---------- File Upload Label ---------- */
  document.querySelectorAll('.file-upload input[type="file"]').forEach(input => {
    input.addEventListener('change', () => {
      const label = input.closest('.file-upload').querySelector('.file-name');
      if (label && input.files.length) {
        label.textContent = input.files[0].name;
      }
    });
    const zone = input.closest('.file-upload');
    ['dragover', 'drop'].forEach(ev => zone.addEventListener(ev, e => e.preventDefault()));
    zone.addEventListener('drop', e => {
      const file = e.dataTransfer.files[0];
      if (!file || !file.type.startsWith('image/')) return;
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event('change'));
    });
  });

  /* ---------- Traffic source (first touch) ----------
     Runs on every page so the landing URL's ad parameters are kept until a form is sent. */
  function getSourceAttribution() {
    const KEY = 'wes_first_touch_source', RAW = 'wes_first_touch_raw';
    const AD = /[?&](gclid|gbraid|wbraid|msclkid|fbclid|utm_source)=/i;
    const host = u => { try { return u ? new URL(u, location.href).hostname : ''; } catch (e) { return ''; } };
    const stored = k => { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } };
    let url = location.href, ref = document.referrer || '';
    if (!AD.test(url)) {
      const raw = stored(RAW);
      if (raw && raw.url && AD.test(raw.url)) { url = raw.url; ref = raw.ref || ''; }
      else {
        const cached = stored(KEY);
        if (cached) return cached;
        if (raw && raw.url) { url = raw.url; ref = raw.ref || ''; }
      }
    }
    const p = new URL(url, location.href).searchParams;
    const us = (p.get('utm_source') || '').toLowerCase(), um = (p.get('utm_medium') || '').toLowerCase();
    const uc = p.get('utm_campaign') || '', ut = p.get('utm_term') || '';
    const gclid = p.get('gclid') || p.get('gbraid') || p.get('wbraid'), fbclid = p.get('fbclid'), msclkid = p.get('msclkid');
    const rh = host(ref), off = rh && rh !== location.hostname, bare = rh.replace(/^www\./, '');
    let src = 'DIRECT_TRAFFIC', d1 = '', d2 = '';
    if (gclid) { src = 'PAID_SEARCH'; d1 = 'google'; d2 = ut || uc || gclid; }
    else if (msclkid) { src = 'PAID_SEARCH'; d1 = 'bing'; d2 = ut || uc || msclkid; }
    else if (us) {
      d1 = us; d2 = uc;
      if (um === 'email' || us === 'hs_email') src = 'EMAIL_MARKETING';
      else if (/^(cpc|ppc|paid)/.test(um)) { src = /google|bing|yahoo/.test(us) ? 'PAID_SEARCH' : 'PAID_SOCIAL'; d2 = ut || uc; }
      else if (/^social/.test(um)) src = 'SOCIAL_MEDIA';
      else if (um === 'referral') src = 'REFERRALS';
      else src = 'OTHER_CAMPAIGNS';
    }
    else if (fbclid) { src = 'SOCIAL_MEDIA'; d1 = 'facebook'; d2 = fbclid; }
    else if (off) {
      if (/^(google|bing|duckduckgo|yahoo|ecosia)\.[a-z.]+$/i.test(bare)) { src = 'ORGANIC_SEARCH'; d1 = bare.split('.')[0]; }
      else if (/^(l\.|lm\.|m\.)?(facebook|instagram|twitter|x|linkedin|tiktok|pinterest|reddit|youtube|t)\.(com|co)$/i.test(bare)) { src = 'SOCIAL_MEDIA'; d1 = bare; }
      else { src = 'REFERRALS'; d1 = rh; }
    }
    const result = { analytics_source: src, analytics_source_data_1: d1, analytics_source_data_2: d2, first_referrer: ref, first_url: url };
    try { sessionStorage.setItem(KEY, JSON.stringify(result)); } catch (e) {}
    return result;
  }
  try { getSourceAttribution(); } catch (e) {}

  /* ---------- Form Submission ---------- */
  const RECAPTCHA_KEY = '6Lck8aQsAAAAALMA-T6nwfkSf7bv4K-mOhkszeKh';
  const FORM_HELP = 'Please try again, or call or text 727.222.6984 and we will take it from there.';

  // reCAPTCHA loads when someone starts using a form, not on every page view
  let recaptchaReady = null;
  function loadRecaptcha() {
    if (recaptchaReady) return recaptchaReady;
    recaptchaReady = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://www.google.com/recaptcha/api.js?render=' + RECAPTCHA_KEY;
      s.async = true;
      s.onload = () => window.grecaptcha.ready(resolve);
      s.onerror = () => { recaptchaReady = null; reject(new Error('reCAPTCHA did not load')); };
      document.head.appendChild(s);
    });
    return recaptchaReady;
  }
  function recaptchaToken() {
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('reCAPTCHA timed out')), 10000));
    return Promise.race([loadRecaptcha().then(() => window.grecaptcha.execute(RECAPTCHA_KEY, { action: 'form_submit' })), timeout]);
  }

  // Shrinks an uploaded logo in the browser so it fits in the request. Returns '' if it cannot be read.
  function imageToDataUrl(file) {
    return new Promise(resolve => {
      const url = URL.createObjectURL(file), img = new Image();
      const done = v => { URL.revokeObjectURL(url); resolve(v); };
      img.onerror = () => done('');
      img.onload = () => {
        try {
          const w = img.naturalWidth || 800, h = img.naturalHeight || 800;
          const draw = (max, type, q) => {
            const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
            const x = c.getContext('2d');
            if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
            x.drawImage(img, 0, 0, c.width, c.height);
            return c.toDataURL(type, q);
          };
          let out = draw(1600, 'image/png');
          if (out.length > 2500000) out = draw(1600, 'image/jpeg', .85);
          done(out.length > 3000000 ? '' : out);
        } catch (e) { done(''); }
      };
      img.src = url;
    });
  }

  function fieldOk(field) {
    const v = field.value.trim();
    if (field.required && !v) return false;
    if (field.type === 'email' && v && !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(v)) return false;
    return true;
  }
  // Marks the fields that still need an answer and moves to the first one
  function validate(scope) {
    let first = null;
    scope.querySelectorAll('input, select, textarea').forEach(field => {
      if (field.type === 'hidden' || field.type === 'file' || field.name === '_honey') return;
      const ok = fieldOk(field);
      field.classList.toggle('field-error', !ok);
      if (ok) field.removeAttribute('aria-invalid');
      else {
        field.setAttribute('aria-invalid', 'true');
        field.addEventListener('input', () => { field.classList.remove('field-error'); field.removeAttribute('aria-invalid'); }, { once: true });
        first = first || field;
      }
    });
    if (first) { first.focus({ preventScroll: true }); first.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    return !first;
  }
  window.mloValidate = validate;

  // Collects the answers the visitor can see. Custom Build fields are named d_*; the lead
  // inbox needs plain email, phone and name, so the prefix comes off here.
  async function collect(form) {
    const data = {};
    const panel = form.querySelector('.form-panel.active');
    let logo = null;
    form.querySelectorAll('input, select, textarea').forEach(el => {
      if (!el.name) return;
      const own = el.closest('.form-panel');
      if (own && own !== panel) return;
      if ((el.type === 'radio' || el.type === 'checkbox') && !el.checked) return;
      const name = el.name.replace(/^d_/, '').replace(/\[\]$/, '');
      if (el.type === 'file') { if (el.files && el.files[0]) logo = el.files[0]; return; }
      const v = el.value.trim();
      if (!v && el.type !== 'hidden' && el.name !== '_honey') return;
      data[name] = data[name] && el.type === 'checkbox' ? data[name] + ', ' + v : v;
    });
    if (panel) data.build_type = panel.id === 'detailed-form' ? 'Custom Build' : 'Quick Start';
    if (logo) {
      data.logo_file = logo.name;
      const url = await imageToDataUrl(logo);
      if (url) data.photo_data_url = url;
      else data.logo_note = 'The logo could not be attached. Ask the client to email it.';
    }
    return data;
  }

  document.querySelectorAll('form[data-ajax]').forEach(form => {
    ['focusin', 'pointerdown'].forEach(ev => form.addEventListener(ev, () => loadRecaptcha().catch(() => {}), { once: true }));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (form.dataset.sending) return;

      // Pressing Enter part way through the steps moves on instead of sending a half-filled form
      const step = form.querySelector('.form-panel.active .wizard-panel.active');
      const next = step && step.querySelector('.wizard-next');
      if (next) { next.click(); return; }

      const scope = step || form;
      const status = scope.querySelector('.form-status');
      const say = msg => { if (status) { status.textContent = msg; status.hidden = !msg; } };
      say('');
      if (!validate(scope)) { say('Please fill in the highlighted fields.'); return; }

      const btn = scope.querySelector('[type="submit"]');
      const label = btn.innerHTML;
      form.dataset.sending = '1';
      btn.disabled = true;
      btn.textContent = 'Sending...';

      let accepted = false;
      try {
        const data = await collect(form);
        Object.assign(data, getSourceAttribution());
        // No token still posts: the attempt is then on record instead of vanishing
        try { data.recaptcha_token = await recaptchaToken(); } catch (err) { console.warn(err.message); }
        const res = await fetch(form.action, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        const body = await res.json().catch(() => ({}));
        accepted = res.ok && body.success === true && body.accepted === true;
        if (!accepted) console.warn('Form not accepted:', res.status, body.reason || body.error || '');
      } catch (err) {
        console.error('Form submit error:', err);
      }

      delete form.dataset.sending;
      btn.disabled = false;
      btn.innerHTML = label;

      if (!accepted) { say('Your message did not go through. ' + FORM_HELP); return; }

      // Only a lead we actually received counts as a conversion
      const type = form.querySelector('[name="form_type"]').value;
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'form_submission', form_type: type });
      if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { form_type: type });

      const fields = form.querySelector('.form-fields');
      const success = form.querySelector('.form-success');
      if (fields) fields.style.display = 'none';
      if (success) {
        success.classList.add('show');
        success.setAttribute('tabindex', '-1');
        success.focus({ preventScroll: true });
        success.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  });

  /* ---------- Smooth scroll for anchor links ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const target = document.querySelector(anchor.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

});
