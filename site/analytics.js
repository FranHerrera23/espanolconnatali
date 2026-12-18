import { inject, track } from '@vercel/analytics';
import { campaignParameters } from '../lib/campaign-attribution.mjs';

export function publicPath(path) {
  return /^\/(?:es\/|en\/)?(?:articles\/)?$/.test(path)
    || /^\/(?:es\/|en\/)?resources(?:\/|$)/.test(path)
    || /^\/(?:es\/|en\/)?(?:course|pricing|magazine|private-lessons|about-natali|students)\/$/.test(path)
    || /^\/(?:es\/|en\/)?tutor\/$/.test(path);
}

export function sanitize(event) {
  const url = new URL(event.url);
  if (!publicPath(url.pathname)) return null;
  url.search = '';
  url.hash = '';
  return {...event, url: url.href};
}

export function attribution(search) {
  const params = new URLSearchParams(search);
  const tags = campaignParameters(params);
  if (tags.utm_campaign === 'ecn_navidad_2026') {
    const event = {source:tags.utm_source, piece:tags.utm_content, campaign:tags.utm_campaign};
    for (const key of ['utm_id','adset_id','ad_id']) if (tags[key]) event[key] = tags[key];
    return event;
  }
  const source = params.get('utm_source');
  const piece = params.get('utm_content');
  const name = params.get('utm_campaign');
  if (source === 'instagram' && (
    (name === 'ecn_eu_inicio_v1' && /^(?:eu0[1-6]|teacher_sample|intro_practice)_(?:feed|story|reel)$/.test(piece ?? '')) ||
    (name === 'ecn_premium_beneficios_v1' && /^ecn0[1-8]_(?:feed|stories)$/.test(piece ?? ''))
  )) return {source,piece};
  const allowed = {instagram:['b01','01-escuela','02-web-nueva','03-biblioteca-gratuita','exposicion','05-tapas','06-repetir','07-cuenta','consulta-curso'],telegram:['ladybcn-expo','madrid-cita'],qa:['desktop','mobile']};
  return {source:Object.hasOwn(allowed,source) ? source : 'unknown',piece:allowed[source]?.includes(piece) ? piece : 'unknown'};
}

if (typeof window !== 'undefined' && window.location.hostname === 'www.espanolconnatali.com' && publicPath(location.pathname)) {
  inject({mode:'production',beforeSend:sanitize});
  const tags = attribution(location.search);
  if (tags.source !== 'unknown') track('campaign_landing',tags);
  const course = document.querySelector('#course, .course-gtm');
  const guide = {
    '/resources/introduce-yourself/':{slug:'introduce-yourself',exercise:'#section-8',answer:'#section-9'},
    '/resources/spanish-from-zero/':{slug:'spanish-from-zero',exercise:'#section-5',answer:'#section-6'},
  }[location.pathname];
  const seen = new Set();
  if (guide && tags.piece !== 'unknown') track('campaign_guide_view',{...tags,guide:guide.slug});
  if (course && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries=>{
      if (entries.some(entry=>entry.isIntersecting)) {
        track('course_view',tags);
        observer.disconnect();
      }
    },{threshold:0.2});
    observer.observe(course);
  }
  document.querySelector('[data-course-sample]')?.addEventListener('play',()=>track('ecn_course_sample_play',tags),{once:true});
  document.addEventListener('ecn:waitlist-joined',()=>track('tutor_waitlist_joined',tags));
  document.addEventListener('click',event=>{
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const url = new URL(link.href,location.href);
    if (guide && tags.piece !== 'unknown' && url.origin === location.origin && url.pathname === location.pathname) {
      const action=url.hash===guide.exercise?'exercise':url.hash===guide.answer?'answer':null;
      if (action && !seen.has(action)) {
        seen.add(action);
        track('campaign_guide_section_click',{...tags,guide:guide.slug,action});
      }
    }
    if (link.hasAttribute('data-payment-help') || url.hash === '#payment-help') {
      track('course_payment_help_click',tags);
      return;
    }
    if (url.origin === location.origin && /^\/api\/creator-referral\/?$/.test(url.pathname) && url.searchParams.get('checkout') === '1') {
      track('gumroad_click',{...tags,referred:true});
      return;
    }
    if (url.hostname === 'gumroad.com' || url.hostname.endsWith('.gumroad.com')) track('gumroad_click',tags);
  });
}
