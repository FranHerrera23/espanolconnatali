import assert from 'node:assert/strict';
import {campaignParameters,appendCampaign} from '../lib/campaign-attribution.mjs';
import {attribution,sanitize} from '../site/analytics.js';
import handler from '../api/creator-referral.js';

const sample = 'utm_source=fb&utm_medium=paid_social&utm_campaign=ecn_navidad_2026&utm_content=ecn06_facebook_feed&utm_id=120252725919660751';
const expected = Object.fromEntries(new URLSearchParams(sample));
assert.deepEqual(campaignParameters(sample),expected);
for (const id of ['01','04','05','06','07','08']) {
  for (const [source,platform] of [['fb','facebook'],['ig','instagram']]) {
    for (const placement of ['feed','stories','story']) {
      const params = new URLSearchParams({...expected,utm_source:source,utm_content:'ecn'+id+'_'+platform+'_'+placement,adset_id:'123456789012345',ad_id:'123456789012346'});
      const parsed = campaignParameters(params);
      assert.deepEqual(parsed,Object.fromEntries(params));
      assert.equal(attribution(params).piece,params.get('utm_content'));
      assert.equal(attribution(params).ad_id,'123456789012346');
    }
  }
}
for (const invalid of [
  sample+'&utm_source=ig',
  sample.replace('facebook_feed','instagram_feed'),
  sample.replace('ecn06_','ecn02_'),
  sample.replace('ecn_navidad_2026','ecn_premium_beneficios_v1'),
  sample.replace('paid_social','organic_social')
]) assert.deepEqual(campaignParameters(invalid),{});
assert.deepEqual(campaignParameters(sample+'&fbclid=ignored&email=ignored@example.invalid&ad_id=abc'),expected);
assert.deepEqual(campaignParameters(sample+'&ad_id=123456789012345&ad_id=123456789012346'),expected);
const old = 'utm_source=instagram&utm_medium=paid_social&utm_campaign=ecn_premium_beneficios_v1&utm_content=ecn08_stories';
assert.deepEqual(campaignParameters(old),Object.fromEntries(new URLSearchParams(old)));
assert.equal(sanitize({url:'https://www.espanolconnatali.com/course/?'+sample+'#lesson-sample'}).url,'https://www.espanolconnatali.com/course/');
assert.equal(sanitize({url:'https://www.espanolconnatali.com/tutor-dashboard/'}),null);
const headers={};
const res={setHeader:(k,v)=>headers[k]=v,end(){}};
process.env.COURSE_CREATOR_REFERRALS=JSON.stringify({'c-fixturetest01':{affiliateId:'12345',coupon:'FixtureOnly'}});
handler({method:'GET',url:'/api/creator-referral?checkout=1&ref=c-fixturetest01&'+sample},res);
assert.equal(res.statusCode,302);
const checkout=new URL(headers.Location);
assert.equal(checkout.searchParams.get('affiliate_id'),'12345');
assert.ok(checkout.pathname.endsWith('/FixtureOnly'));
for (const [key,value] of Object.entries(expected)) assert.equal(checkout.searchParams.get(key),value);
assert.equal(appendCampaign(new URL('https://example.invalid'),expected).searchParams.get('utm_id'),expected.utm_id);
console.log('Campaign attribution, valid Meta placements, duplicate and unrelated fields, legacy and referral verified.');
