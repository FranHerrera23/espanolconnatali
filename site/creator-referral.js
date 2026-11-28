import { inject, track } from '@vercel/analytics';

const course = '/course/';
const sample = '/campus-demo/';
const endpoint = '/api/creator-referral';
const key = 'ecn-course-referral';
const validRef = /^c-[a-z0-9]{10,24}$/;

export async function initReferral({ window, document, fetch, record = track }) {
  if (![course, sample].includes(window.location.pathname)) return;
  const params = new URLSearchParams(window.location.search);
  let ref = params.getAll('ref').length === 1 ? params.get('ref') : null;
  if (!params.has('ref')) {
    try { ref = window.sessionStorage.getItem(key); } catch { /* Browser storage can be unavailable. */ }
  }
  if (!validRef.test(ref ?? '')) return;
  const request = endpoint + '?ref=' + ref;
  const checkoutLinks = [];

  for (const link of document.querySelectorAll('a[href]')) {
    const url = new URL(link.href, window.location.href);
    if (url.origin === window.location.origin && [course, sample].includes(url.pathname)) {
      url.searchParams.set('ref', ref);
      link.href = url.href;
      continue;
    }
    if (url.origin === 'https://espanolconnatali.gumroad.com' &&
        url.pathname === '/l/espanol-desde-cero-campus' && url.searchParams.get('wanted') === 'true') {
      link.href = request + '&checkout=1';
      checkoutLinks.push([link, url.href]);
    }
  }

  let active = false;
  try {
    const response = await fetch(request, { credentials: 'omit', referrerPolicy: 'no-referrer' });
    active = response.ok && (await response.json()).active === true;
  } catch { /* The fixed Gumroad link remains available. */ }
  if (!active) {
    for (const [link, original] of checkoutLinks) link.href = original;
    return;
  }
  try { window.sessionStorage.setItem(key, ref); } catch { /* The link to and from the demo carries the referral. */ }
  if (window.location.hostname === 'www.espanolconnatali.com' && window.location.pathname === sample && !window.va) {
    inject({ mode: 'production', beforeSend(event) {
      const url = new URL(event.url);
      if (url.origin !== window.location.origin || url.pathname !== sample) return null;
      return { ...event, url: url.origin + url.pathname };
    }});
  }
  record('ecn_creator_view', { creator_ref: ref, step: window.location.pathname === course ? 'course' : 'sample' });
  document.addEventListener('click', event => {
    if (checkoutLinks.some(([link]) => link === event.target.closest?.('a'))) record('ecn_creator_checkout', { creator_ref: ref, step: 'course' });
  }, { capture: true });
}

if (typeof window !== 'undefined') initReferral({ window, document, fetch: window.fetch.bind(window) });
