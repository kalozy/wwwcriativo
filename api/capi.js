// API de Conversões da Meta (servidor). Recebe os eventos do site e repassa para o Pixel com o mesmo event_id.
// Variáveis de ambiente na Vercel:
//   META_CAPI_TOKEN       (obrigatória) token gerado no Gerenciador de Eventos > Configurações > API de Conversões
//   META_TEST_EVENT_CODE  (opcional) código de teste, só enquanto estiver testando
//   META_PIXEL_ID         (opcional) padrão 1150928944299766
//   META_API_VERSION      (opcional) padrão v26.0
const crypto = require('crypto');

const PIXEL_ID = process.env.META_PIXEL_ID || '1150928944299766';
const API = process.env.META_API_VERSION || 'v26.0';
const ALLOWED = new Set(['PageView', 'ViewContent', 'Lead', 'Contact']);
const sha = v => crypto.createHash('sha256').update(String(v).trim().toLowerCase()).digest('hex');
const clean = v => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).end(); }
  const TOKEN = process.env.META_CAPI_TOKEN;
  if (!TOKEN) return res.status(204).end();

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { return res.status(400).end(); } }
  if (!b || !ALLOWED.has(b.event_name) || typeof b.event_id !== 'string') return res.status(400).end();

  let url;
  try { url = new URL(b.event_source_url); } catch (e) { return res.status(400).end(); }
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  if (url.host !== host) return res.status(403).end();

  const h = req.headers;
  const ud = {
    client_ip_address: String(h['x-forwarded-for'] || '').split(',')[0].trim() || undefined,
    client_user_agent: String(h['user-agent'] || '').slice(0, 512),
  };
  if (b.fbp) ud.fbp = String(b.fbp).slice(0, 200);
  if (b.fbc) ud.fbc = String(b.fbc).slice(0, 500);
  if (b.external_id) ud.external_id = [sha(b.external_id)];
  const fn = String(b.fn || '').trim().split(/\s+/)[0].toLowerCase().replace(/[^\p{L}]/gu, '');
  if (fn) ud.fn = [sha(fn)];
  const country = clean(h['x-vercel-ip-country']);
  if (country.length === 2) ud.country = [sha(country)];
  let city = '';
  try { city = clean(decodeURIComponent(h['x-vercel-ip-city'] || '')); } catch (e) {}
  if (city) ud.ct = [sha(city)];

  const custom = {};
  for (const [k, v] of Object.entries(b.custom_data || {})) {
    if (/^[a-z_]{1,40}$/.test(k) && (typeof v === 'string' || typeof v === 'number')) custom[k] = typeof v === 'string' ? v.slice(0, 200) : v;
  }

  const payload = {
    data: [{
      event_name: b.event_name,
      event_time: Math.floor(Date.now() / 1000),
      event_id: b.event_id.slice(0, 100),
      action_source: 'website',
      event_source_url: url.href.slice(0, 1000),
      user_data: ud,
      custom_data: custom,
    }],
  };
  if (process.env.META_TEST_EVENT_CODE) payload.test_event_code = process.env.META_TEST_EVENT_CODE;

  try {
    const r = await fetch(`https://graph.facebook.com/${API}/${PIXEL_ID}/events?access_token=${encodeURIComponent(TOKEN)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    });
    if (!r.ok) console.error('CAPI', r.status, (await r.text()).slice(0, 500));
    return res.status(r.ok ? 200 : 502).json({ ok: r.ok });
  } catch (e) {
    console.error('CAPI', e.message);
    return res.status(502).json({ ok: false });
  }
};
