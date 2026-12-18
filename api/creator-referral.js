import { campaignParameters, appendCampaign } from '../lib/campaign-attribution.mjs';

const gumroad = 'https://espanolconnatali.gumroad.com/l/espanol-desde-cero-campus';
const validRef = /^c-[a-z0-9]{10,24}$/;

export function creatorCheckout(ref, registry) {
  const checkout = new URL(gumroad);
  checkout.searchParams.set('wanted', 'true');
  if (!validRef.test(ref ?? '')) return { active: false, checkout };
  let entries;
  try { entries = JSON.parse(registry || '{}'); } catch { return { active: false, checkout }; }
  const partner = entries && Object.hasOwn(entries, ref) ? entries[ref] : null;
  const id = partner?.affiliateId;
  const code = partner?.coupon;
  if (typeof id !== 'string' || !/^\d{1,24}$/.test(id) ||
      (code != null && (typeof code !== 'string' || !/^[A-Za-z0-9]{1,40}$/.test(code)))) {
    return { active: false, checkout };
  }
  if (code) checkout.pathname += '/' + code;
  checkout.searchParams.set('affiliate_id', id);
  return { active: true, checkout };
}

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.statusCode = 405;
    return res.end();
  }
  const query = new URL(req.url, 'https://www.espanolconnatali.com').searchParams;
  const ref = query.getAll('ref').length === 1 ? query.get('ref') : null;
  const { active, checkout } = creatorCheckout(ref, process.env.COURSE_CREATOR_REFERRALS);
  if (query.get('checkout') === '1') {
    appendCampaign(checkout, campaignParameters(query));
    res.setHeader('Location', checkout.href);
    res.statusCode = 302;
    return res.end();
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  return res.end(JSON.stringify({ active }));
}
