const definitions = {
  ecn_eu_inicio_v1: {
    sources: /^(instagram|facebook)$/,
    medium: /^(paid_social|organic_social)$/,
    piece: /^(?:eu0[1-6]|teacher_sample|intro_practice)_(?:feed|story|reel)$/,
  },
  ecn_premium_beneficios_v1: {
    sources: /^(instagram|facebook)$/,
    medium: /^(paid_social|organic_social)$/,
    piece: /^ecn0[1-8]_(?:feed|stories)$/,
  },
  ecn_navidad_2026: {
    sources: /^(fb|ig|facebook|instagram)$/,
    medium: /^paid_social$/,
    piece: /^ecn0[145678]_(?:facebook_feed|instagram_feed|facebook_stories|instagram_stories|facebook_story|instagram_story)$/,
  },
};
const single = (params, key) => params.getAll(key).length === 1 ? params.get(key) : null;

export function campaignParameters(search) {
  const params = new URLSearchParams(search);
  const name = single(params, 'utm_campaign');
  if (!Object.hasOwn(definitions, name)) return {};
  const rules = definitions[name];
  const source = single(params, 'utm_source');
  const medium = single(params, 'utm_medium');
  const piece = single(params, 'utm_content');
  if (!source || !medium || !piece || !rules.sources.test(source) || !rules.medium.test(medium) || !rules.piece.test(piece)) return {};
  const campaign = {utm_source:source, utm_medium:medium, utm_campaign:name, utm_content:piece};
  if (name === 'ecn_navidad_2026') {
    const platform = source === 'fb' || source === 'facebook' ? 'facebook' : 'instagram';
    if (!piece.split('_').slice(1).join('_').startsWith(platform + '_')) return {};
    for (const key of ['utm_id','adset_id','ad_id']) {
      const id = single(params, key);
      if (id && /^\d{10,24}$/.test(id)) campaign[key] = id;
    }
  }
  return campaign;
}

export function appendCampaign(url, campaign) {
  for (const [key, value] of Object.entries(campaign)) url.searchParams.set(key, value);
  return url;
}
