(() => {
  // This file is only linked when a GA4 property has been configured at build time.
  const id = document.currentScript.dataset.measurement;
  if (location.protocol !== 'https:' || !['neuraltechsol.com','www.neuraltechsol.com'].includes(location.hostname)) return;
  if (!/^G-[A-Z0-9]+$/.test(id)) return;

  const key = 'nts-analytics-choice';
  const clearCookies = () => {
    const names = ['_ga', '_ga_' + id.slice(2)];
    for (const name of names) {
      for (const scope of ['', '; Domain=neuraltechsol.com']) {
        document.cookie = name + '=; Path=/; Max-Age=0; Secure; SameSite=Lax' + scope;
      }
    }
  };
  if (navigator.globalPrivacyControl) {
    window['ga-disable-' + id] = true;
    clearCookies();
    return;
  }
  const footer = document.querySelector('.site-footer');
  const ar = document.documentElement.lang === 'ar';
  const preferences = document.createElement('div');
  preferences.className = 'container analytics-choice';
  preferences.innerHTML = `<button type="button" class="text-link" data-settings hidden>${ar ? 'تفضيلات التحليلات' : 'Analytics preferences'}</button>
    <div data-options role="group" aria-labelledby="analytics-summary" hidden>
      <p id="analytics-summary">${ar ? 'هل تسمح باستخدام ملفات تعريف الارتباط من Google Analytics لقياس الزيارات والتفاعل مع الموقع؟ لا نرسل إجابات النموذج. يمكنك تغيير اختيارك هنا في أي وقت.' : 'May we use Google Analytics cookies to measure visits and interactions? We exclude form answers. You can change your choice here at any time.'}</p>
      <div class="analytics-actions">
        <button type="button" class="button button-small" data-accept>${ar ? 'السماح' : 'Allow analytics'}</button>
        <button type="button" class="button button-small" data-decline>${ar ? 'رفض' : 'Decline'}</button>
      </div>
    </div>`;
  footer.prepend(preferences);
  const options = preferences.querySelector('[data-options]');
  const settings = preferences.querySelector('[data-settings]');
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  let started = false;
  const tag = function() { window.dataLayer.push(arguments); };
  function enable() {
    if (started) {
      tag('consent', 'update', { analytics_storage: 'granted' });
      return;
    }
    started = true;
    window.dataLayer = window.dataLayer || [];
    // Set the clean URL before any command can trigger an automatic page view.
    const page = {
      page_location: document.querySelector('link[rel="canonical"]').href,
      page_referrer: /^https?:/.test(document.referrer) ? new URL(document.referrer).origin : ''
    };
    tag('set', page);
    // This function runs only after the visitor has granted analytics consent.
    tag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    tag('js', new Date());
    tag('config', id, {
      ...page,
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'origin';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  function apply() {
    options.hidden = ['allow','deny'].includes(choice);
    settings.hidden = !options.hidden;
    window['ga-disable-' + id] = choice !== 'allow';
    if (choice === 'allow') enable();
    else {
      if (started) tag('consent', 'update', { analytics_storage: 'denied' });
      if (started || choice === 'deny') clearCookies();
    }
  }
  function choose(value) {
    choice = value;
    try { localStorage.setItem(key, value); } catch {}
    apply();
    settings.focus();
  }
  settings.onclick = () => {
    options.hidden = false;
    settings.hidden = true;
    preferences.querySelector('[data-accept]').focus();
  };
  preferences.querySelector('[data-accept]').onclick = () => choose('allow');
  preferences.querySelector('[data-decline]').onclick = () => choose('deny');
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    choice = event.newValue;
    apply();
  });
  apply();

  // Only fixed event names cross the boundary. No input, mailto URL or draft contents.
  function track(name) {
    if (choice === 'allow') tag('event', name, { page_key: document.body.dataset.page });
  }
  document.addEventListener('brief_ready', () => track('brief_prepared'));
  document.querySelector('[data-calculator]')?.addEventListener('change', () => track('report_calculator_used'), { once:true });
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a');
    if (!anchor) return;
    if (anchor.id === 'open-email') track('email_draft_opened');
    else if (anchor.matches('[href^="mailto:"]')) track('email_link_clicked');
    else if (anchor.matches('[href="contact"],[href^="contact?"],[href="ar-contact"]')) track('contact_clicked');
  });
})();
