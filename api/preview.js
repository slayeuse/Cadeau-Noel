// Fonction serveur Vercel : /api/preview?url=https://...
// Télécharge la page produit et en extrait titre, image et prix.

const MAX_BYTES = 3_000_000;

function decodeEntities(s) {
  if (!s) return s;
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ').replace(/&euro;/g, '€')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim();
}

function parseAttrs(tag) {
  const attrs = {};
  const re = /([a-zA-Z_:.-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g;
  let m;
  while ((m = re.exec(tag))) attrs[m[1].toLowerCase()] = m[3] ?? m[4] ?? m[5] ?? '';
  return attrs;
}

function metaMap(html) {
  const map = {};
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const t of tags) {
    const a = parseAttrs(t);
    const key = (a.property || a.name || a.itemprop || '').toLowerCase();
    if (key && a.content && !(key in map)) map[key] = decodeEntities(a.content);
  }
  return map;
}

function findProduct(node) {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const n of node) { const r = findProduct(n); if (r) return r; }
    return null;
  }
  const type = node['@type'];
  const types = Array.isArray(type) ? type : [type];
  if (types.some(t => typeof t === 'string' && /product/i.test(t))) return node;
  for (const k of ['@graph', 'mainEntity', 'itemListElement', 'item']) {
    if (node[k]) { const r = findProduct(node[k]); if (r) return r; }
  }
  return null;
}

function jsonLdProduct(html) {
  const re = /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    try {
      const p = findProduct(JSON.parse(m[1].trim()));
      if (p) return p;
    } catch { /* JSON invalide, on continue */ }
  }
  return null;
}

function formatPrice(amount, currency) {
  if (amount == null || amount === '') return null;
  const n = parseFloat(String(amount).replace(/\s/g, '').replace(',', '.'));
  if (!isFinite(n) || n <= 0) return null;
  const cur = (currency || 'EUR').toUpperCase();
  try {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: cur }).format(n);
  } catch {
    return `${n.toFixed(2).replace('.', ',')} ${cur}`;
  }
}

function pickImage(img) {
  if (!img) return null;
  if (Array.isArray(img)) return pickImage(img[0]);
  if (typeof img === 'object') return img.url || img.contentUrl || null;
  return img;
}

function extract(html, pageUrl) {
  const meta = metaMap(html);
  const ld = jsonLdProduct(html);

  // Titre
  let title = ld?.name || meta['og:title'] || meta['twitter:title'];
  if (!title) {
    const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (t) title = t[1];
  }
  const amzTitle = html.match(/id=["']productTitle["'][^>]*>([\s\S]*?)</i);
  if (amzTitle) title = amzTitle[1];
  title = decodeEntities(title || '');

  // Image
  let image = pickImage(ld?.image) || meta['og:image'] || meta['og:image:url'] ||
    meta['og:image:secure_url'] || meta['twitter:image'] || meta['image'];
  const amzImg = html.match(/id=["']landingImage["'][^>]*data-old-hires=["']([^"']+)["']/i) ||
    html.match(/data-old-hires=["']([^"']+)["'][^>]*id=["']landingImage["']/i);
  if (!image && amzImg) image = amzImg[1];
  if (image) {
    try { image = new URL(decodeEntities(image), pageUrl).href; } catch { image = null; }
  }

  // Prix
  let price = null;
  if (ld?.offers) {
    const offers = Array.isArray(ld.offers) ? ld.offers : [ld.offers];
    for (const o of offers) {
      const amount = o.price ?? o.lowPrice ?? o.priceSpecification?.price;
      const cur = o.priceCurrency ?? o.priceSpecification?.priceCurrency;
      price = formatPrice(amount, cur);
      if (price) break;
    }
  }
  if (!price) {
    price = formatPrice(
      meta['product:price:amount'] || meta['og:price:amount'] || meta['price'],
      meta['product:price:currency'] || meta['og:price:currency'] || meta['pricecurrency']
    );
  }
  if (!price) {
    const amz = html.match(/class=["'][^"']*a-offscreen[^"']*["'][^>]*>\s*([^<]{1,30})</i);
    if (amz) price = decodeEntities(amz[1]);
  }
  if (!price) {
    const ip = html.match(/itemprop=["']price["'][^>]*content=["']([^"']+)["']/i);
    if (ip) price = formatPrice(ip[1], 'EUR');
  }

  return { title: title.slice(0, 300) || null, image: image || null, price: price || null };
}

// Pages de protection anti-robots (Cloudflare, Akamai, DataDome…)
const BLOCK_RE = /just a moment|un instant|attention required|access denied|acc[eè]s refus|pardon our interruption|robot check|are you a robot|captcha|verify you are human|v[ée]rification|security check|forbidden|blocked|bot detection|datadome|cloudflare|please enable (js|javascript)|enable cookies|request unsuccessful|service unavailable/i;

function looksBlocked(status, html, data) {
  if (status === 403 || status === 429 || status === 503) return true;
  if (/cf-browser-verification|challenge-platform|_cf_chl|captcha-delivery|geo\.captcha|px-captcha|perimeterx/i.test(html.slice(0, 200000))) return true;
  if (!data.title || BLOCK_RE.test(data.title)) return true;
  return false;
}

// Service de secours : Microlink lit la page avec un vrai navigateur (50 lectures / jour gratuites)
async function viaMicrolink(url) {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    const r = await fetch('https://api.microlink.io/?url=' + encodeURIComponent(url), { signal: ctrl.signal });
    clearTimeout(timer);
    const j = await r.json();
    if (j.status !== 'success' || !j.data) return null;
    const title = j.data.title && !BLOCK_RE.test(j.data.title) ? decodeEntities(j.data.title) : null;
    if (!title) return null;
    return { title, image: j.data.image?.url || null, price: null };
  } catch { return null; }
}

function isPrivateHost(host) {
  return /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.|\[?::1\]?$)/i.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) || host.endsWith('.local') || host.endsWith('.internal');
}

async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const raw = (req.query && req.query.url) || new URL(req.url, 'http://x').searchParams.get('url');
  let target;
  try {
    target = new URL(raw);
    if (!/^https?:$/.test(target.protocol) || isPrivateHost(target.hostname)) throw new Error();
  } catch {
    return res.status(400).json({ error: 'Lien invalide' });
  }

  let data = null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch(target.href, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.7',
      },
    });
    clearTimeout(timer);

    // Lecture limitée en taille
    const reader = r.body.getReader();
    const chunks = []; let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length; chunks.push(value);
      if (size > MAX_BYTES) { reader.cancel(); break; }
    }
    const html = Buffer.concat(chunks).toString('utf8');
    const d = extract(html, r.url || target.href);
    if (!looksBlocked(r.status, html, d)) data = d;
  } catch { /* site injoignable : on tente le secours */ }

  if (!data) data = await viaMicrolink(target.href);
  if (!data) return res.status(200).json({ url: target.href, blocked: true });
  return res.status(200).json({ url: target.href, ...data, blocked: false });
}

module.exports = handler;
module.exports.extract = extract;
