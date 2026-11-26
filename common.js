// Fonctions partagées entre la page invités et la page de gestion
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const same = (a, b) => (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';

function toast(t) {
  const el = $('toast'); el.textContent = t; el.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600);
}

async function connectDb() {
  const cfg = await (await fetch('/api/config')).json();
  if (!cfg.supabaseUrl || !cfg.supabaseKey) throw new Error('config');
  return supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey);
}

function imageBlock(g, inner = '') {
  const img = safeUrl(g.image), link = safeUrl(g.url);
  const tag = link ? 'a' : 'div';
  const attrs = link ? ` href="${esc(link)}" target="_blank" rel="noopener"` : '';
  const style = img ? ` style="background-image:url('${esc(img).replace(/'/g, '%27')}')"` : '';
  return `<${tag}${attrs} class="img ${img ? '' : 'none'}"${style}>${img ? '' : '🎁'}${inner}</${tag}>`;
}

function siteLink(g) {
  const link = safeUrl(g.url);
  if (!link) return '';
  let host = '';
  try { host = new URL(link).hostname.replace(/^www\./, ''); } catch {}
  return `<a class="meta" href="${esc(link)}" target="_blank" rel="noopener">${esc(host || 'Voir')} ↗</a>`;
}
