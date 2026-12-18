import {campaignParameters, appendCampaign} from '../lib/campaign-attribution.mjs';

(() => {
  for (const video of document.querySelectorAll('[data-course-sample]')) {
    video.addEventListener('play', () => window.ECNMusic?.audio.pause());
  }

  const form = document.querySelector('[data-prepurchase-help]');
  if (!form) return;
  const submit = form.querySelector('button');
  const status = form.querySelector('[role="status"]');
  let requestId = crypto.randomUUID();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    submit.disabled = true;
    status.textContent = '';
    try {
      const response = await fetch('/api/course-payment-help/', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          requestId, language: document.documentElement.lang, kind: 'payment',
          email: new FormData(form).get('email'),
        }),
      });
      if (!response.ok || (await response.json()).ok !== true) throw new Error('Submission failed');
      form.reset();
      requestId = crypto.randomUUID();
      status.textContent = form.dataset.success;
    } catch {
      status.textContent = form.dataset.error;
    } finally {
      submit.disabled = false;
    }
  });
})();

(() => {
  const campaignKey = 'ecn:course-campaign';
  const current = new URLSearchParams(location.search);
  let campaign = campaignParameters(current);
  // Preserve the established session behavior for the two older campaigns.
  // The Christmas campaign travels by links, without adding session tracking.
  try {
    if (campaign.utm_campaign === 'ecn_navidad_2026') sessionStorage.removeItem(campaignKey);
    else if (Object.keys(campaign).length) sessionStorage.setItem(campaignKey, new URLSearchParams(campaign).toString());
    else if (!current.has('utm_campaign')) campaign = campaignParameters(sessionStorage.getItem(campaignKey) || '');
  } catch { /* Links work when storage is disabled. */ }

  const isCheckout = url => (
    (url.hostname === 'espanolconnatali.gumroad.com' && url.pathname === '/l/espanol-desde-cero-campus') ||
    (url.origin === location.origin && /^\/api\/creator-referral\/?$/.test(url.pathname) && url.searchParams.get('checkout') === '1')
  );
  for (const link of document.querySelectorAll('a[href]')) {
    if (link.getAttribute('href').startsWith('#') || !Object.keys(campaign).length) continue;
    const url = new URL(link.href);
    if (isCheckout(url) || (url.origin === location.origin && /^\/(?:en\/|es\/)?(?:course|campus-demo)\/$/.test(url.pathname))) {
      link.href = appendCampaign(url, campaign).href;
    }
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    const url = new URL(link.href);
    if (isCheckout(url)) link.href = appendCampaign(url, campaign).href;
  }, true);

})();

(() => {
  const sticky = document.querySelector('[data-course-sticky-buy]');
  const hero = document.querySelector('.course-gtm');
  if (sticky && hero) {
    const observer = new IntersectionObserver(([entry]) => {
      sticky.hidden = entry.isIntersecting || entry.boundingClientRect.top >= 0;
    });
    observer.observe(hero);
  }

  const button = document.querySelector('[data-course-music]');
  const video = document.querySelector('[data-course-sample]');
  if (!button || !video) return;
  const audio = new Audio('/assets/mundo/hero-guitar-v08.mp3');
  audio.preload = 'none';
  audio.volume = 0.3;
  const playLabel = button.textContent;
  const sync = () => {
    button.setAttribute('aria-pressed', String(!audio.paused));
    button.textContent = audio.paused ? playLabel : button.dataset.pauseLabel;
  };
  for (const event of ['play', 'pause', 'ended']) audio.addEventListener(event, sync);
  button.addEventListener('click', async () => {
    if (!audio.paused) {
      audio.pause();
      return;
    }
    video.pause();
    try { await audio.play(); } catch { sync(); }
  });
  video.addEventListener('play', () => audio.pause());
  window.addEventListener('pagehide', () => audio.pause());
})();
