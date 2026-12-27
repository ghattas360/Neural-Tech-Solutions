(() => {
  'use strict';
  if (location.protocol === 'file:') {
    // A downloaded copy needs physical filenames when opened without a server.
    for (const link of document.querySelectorAll('a[href]')) {
      const href = link.getAttribute('href');
      const route = href.match(/^(\.\/|[a-z0-9-]+)([?#].*)?$/);
      if (route) link.setAttribute('href', (route[1] === './' ? 'index' : route[1]) + '.html' + (route[2] || ''));
    }
  } else if (document.body.dataset.page !== '404' && /^https?:$/.test(location.protocol)) {
    // Older bookmarks load the same document. Preserve the query, fragment and Back button.
    const url = new URL(location.href);
    url.pathname = url.pathname.replace(/\/index(?:\.html)?$/, '/').replace(/\.html$/, '');
    if (url.pathname !== location.pathname) history.replaceState(history.state, '', url);
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const header = document.querySelector('.site-header');
  const menuButton = document.querySelector('.menu-toggle');
  const ar = document.documentElement.lang === 'ar';
  const nav = document.querySelector('#main-nav');
  const closeMenu = () => {
    nav?.classList.remove('is-open');
    menuButton?.setAttribute('aria-expanded', 'false');
    menuButton?.setAttribute('aria-label', ar ? 'فتح القائمة' : 'Open navigation');
  };
  menuButton?.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', ar ? (open ? 'إغلاق القائمة' : 'فتح القائمة') : (open ? 'Close navigation' : 'Open navigation'));
    nav.classList.toggle('is-open', open);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuButton?.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menuButton.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (header && !header.contains(event.target)) closeMenu();
  });
  nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  window.matchMedia('(min-width: 761px)').addEventListener('change', closeMenu);
  const setHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 15);
  window.addEventListener('scroll', setHeader, { passive: true });
  setHeader();
  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      if (document.querySelector('.hero-actions')) gsap.from('.hero-actions', { y: 12, duration: .55, ease: 'power3.out', clearProps: 'transform' });
      gsap.utils.toArray('.reveal').forEach((element) => {
        if (element.getBoundingClientRect().top < window.innerHeight) return;
        gsap.from(element, { y: 26, opacity: 0, duration: .85, ease: 'power3.out', clearProps: 'all', scrollTrigger: { trigger: element, start: 'top 99%', once: true } });
      });
    });
    // Refresh after local fonts settle so scroll positions stay accurate.
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
  }

  const tabs = Array.from(document.querySelectorAll('.workflow-tabs [role="tab"]'));
  function selectExample(tab, focus = false) {
    for (const item of tabs) {
      const selected = item === tab;
      item.tabIndex = selected ? 0 : -1;
      item.setAttribute('aria-selected', String(selected));
      const panel = document.getElementById(item.getAttribute('aria-controls'));
      panel.hidden = !selected;
      if (selected && !reducedMotion.matches && window.gsap) {
        gsap.fromTo(panel.querySelectorAll('.workflow-copy'),
          { y: 7, opacity: .35 }, { y: 0, opacity: 1, duration: .38, stagger: .08, overwrite: true });
        gsap.fromTo(panel.querySelector('.workflow-visual img'),
          { scale: .9, opacity: .25 }, { scale: 1, opacity: 1, duration: .52, overwrite: true });
      }
    }
    if (focus) tab.focus();
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      if (tab.getAttribute('aria-selected') !== 'true') selectExample(tab);
    });
    tab.addEventListener('keydown', event => {
      const targets = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        Home: 0, End: tabs.length - 1,
      };
      if (!Object.hasOwn(targets, event.key)) return;
      event.preventDefault();
      selectExample(tabs[targets[event.key]], true);
    });
  });

  const audit = document.querySelector('[data-report-audit]');
  if (audit) {
    const checks = [...audit.querySelectorAll('input')];
    function progress() {
      const count = checks.filter(input => input.checked).length;
      audit.querySelector('output').textContent = document.documentElement.lang === 'ar'
        ? `اكتمل ${count} من ${checks.length}` : `${count} of ${checks.length} checked`;
    }
    audit.addEventListener('change', progress);
    audit.querySelector('button').addEventListener('click', () => window.print());
    audit.querySelector('.audit-tools').hidden = false;
    progress();
  }

  const calculator = document.querySelector('[data-calculator]');
  if (calculator) {
    const fields = Array.from(calculator.querySelectorAll('input'));
    const output = calculator.querySelector('output');
    function calculate() {
      if (!fields.every(input => input.validity.valid)) {
        output.textContent = 'Enter a positive report count and non-negative times.';
        return;
      }
      const [reports, before, after, upkeep] = fields.map(input => input.valueAsNumber);
      const hours = reports * (before - after) / 60 - upkeep;
      const value = Math.abs(hours).toLocaleString('en', {maximumFractionDigits: 2});
      output.textContent = Math.abs(hours) < .005 ? 'No net change in hours' :
        value + (value === '1' ? ' hour ' : ' hours ') + (hours > 0 ? 'saved' : 'added') + ' per month';
    }
    calculator.hidden = false;
    calculator.addEventListener('input', calculate);
    calculate();
  }

  const form = document.querySelector('#project-form');
  if (form) {
    const service = new URLSearchParams(location.search).get('service');
    if (['software', 'automation', 'intelligence'].includes(service)) form.querySelector(`input[value="${service}"]`).checked = true;
    const labels = { software: 'Custom software', automation: 'Automation', intelligence: 'Data & insights', exploring: 'Still exploring' };
    const result = document.querySelector('#email-result');
    const preview = document.querySelector('#brief-preview');
    const openEmail = document.querySelector('#open-email');
    const copyStatus = document.querySelector('#copy-status');
    let emailDraft = '';
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const name = String(data.get('name')).trim();
      const message = String(data.get('message')).trim();
      const messageInput = form.querySelector('#message');
      const nameInput = form.querySelector('#name');
      nameInput.setCustomValidity(name ? '' : 'Please enter your name.');
      messageInput.setCustomValidity(message.length >= 10 ? '' : 'Please share at least 10 characters about your idea.');
      if (!form.reportValidity()) return;
      const company = String(data.get('company')).trim();
      const services = data.getAll('service').map(value => labels[value]).filter(Boolean).join(', ') || 'Still exploring';
      const subject = `Let’s build something${company ? ` — ${company}` : ''}`;
      const body = `Hello Neural Tech Solutions,\n\n${message}\n\nInterested in: ${services}\n\nName: ${name}\nEmail: ${String(data.get('email')).trim()}${company ? `\nCompany: ${company}` : ''}`;
      emailDraft = `To: hello@neuraltechsol.com\nSubject: ${subject}\n\n${body}`;
      openEmail.href = `mailto:hello@neuraltechsol.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      preview.value = emailDraft;
      result.hidden = false;
      form.dispatchEvent(new Event('brief_ready', { bubbles: true }));
      copyStatus.textContent = '';
      result.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'center' });
      openEmail.focus({ preventScroll: true });
    });
    ['name', 'message'].forEach(id => form.querySelector(`#${id}`).addEventListener('input', event => event.target.setCustomValidity('')));
    form.addEventListener('input', () => {
      if (!result.hidden) { result.hidden = true; emailDraft = ''; copyStatus.textContent = ''; }
    });
    document.querySelector('#copy-brief')?.addEventListener('click', async () => {
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard not available');
        await navigator.clipboard.writeText(emailDraft);
        copyStatus.textContent = 'Brief copied. Paste it into your email app whenever you’re ready.';
      } catch {
        preview.focus();
        preview.select();
        copyStatus.textContent = 'Your brief is selected. Use your device’s copy command to copy it.';
      }
    });
  }
})();
