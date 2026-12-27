(() => {
  // This file is only linked when a GA4 property has been configured at build time.
  const id = document.currentScript.dataset.measurement;
  if (location.protocol !== 'https:' || !['neuraltechsol.com','www.neuraltechsol.com'].includes(location.hostname)) return;
  if (!/^G-[A-Z0-9]+$/.test(id) || navigator.globalPrivacyControl) return;

  const key = 'nts-analytics-choice';
  const footer = document.querySelector('.site-footer');
  const preferences = document.createElement('div');
  preferences.className = 'container analytics-choice';
  preferences.innerHTML = `<button type="button" class="text-link" data-settings>Analytics preferences</button>
    <div data-options>
      <p>May we use Google Analytics cookies to count visits and contact actions? Your form answers stay out of analytics. You can change this choice here at any time.</p>
      <button type="button" class="button button-small" data-accept>Allow analytics</button>
      <button type="button" class="text-link" data-decline>Decline</button>
    </div>`;
  footer.prepend(preferences);
  const options = preferences.querySelector('[data-options]');
  const settings = preferences.querySelector('[data-settings]');
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  let started = false;
  const tag = function() { window.dataLayer.push(arguments); };
  function enable() {
    if (started) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    tag('js', new Date());
    tag('config', id, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname,
      page_referrer: document.referrer ? new URL(document.referrer).origin : ''
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  function apply() {
    options.hidden = ['allow','deny'].includes(choice);
    settings.hidden = !options.hidden;
    window['ga-disable-' + id] = choice !== 'allow';
    if (choice === 'allow') enable();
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
  apply();

  // Only fixed event names cross the boundary. No input, mailto URL or draft contents.
  function track(name) {
    if (choice === 'allow') tag('event', name, { page_key: document.body.dataset.page });
  }
  document.addEventListener('brief_ready', () => track('brief_prepared'));
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a');
    if (!anchor) return;
    if (anchor.id === 'open-email') track('email_draft_opened');
    else if (anchor.matches('[href^="mailto:"]')) track('email_link_clicked');
    else if (anchor.matches('[href="contact.html"],[href^="contact.html?"]')) track('contact_clicked');
  });
})();
