import { readFileSync } from 'node:fs';
import { challenge, limited, verified, verify } from '../server/guard.mjs';
import { render } from '../admin/render.mjs';

const template = readFileSync('admin/template.html', 'utf8');
const fields = JSON.parse(readFileSync('admin/fields.json', 'utf8'));
const admin = readFileSync('admin/index.html','utf8');
const url = process.env.NTC_SUPABASE_URL;
const key = process.env.NTC_SUPABASE_PUBLISHABLE_KEY;
const ready = /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) && key?.startsWith('sb_publishable_');

export default async function site(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const query = req.query ?? {};
  const { NTC_TURNSTILE_SITE_KEY:sitekey, NTC_TURNSTILE_SECRET_KEY:secret } = process.env;
  const enabled = Boolean(sitekey || secret);
  const control = query.config === '1' || query.editor === '1' || query.verify === '1';
  if (limited(req,res,control)) return;
  if (control || query.session || query.panel) res.setHeader('X-Robots-Tag','noindex, nofollow');
  const end = (code, message='') => { res.statusCode=code; res.end(message); };
  const checking = query.verify === '1';
  if (!(checking ? req.method === 'POST' : ['GET','HEAD'].includes(req.method))) {
    res.setHeader('Allow', checking ? 'POST' : 'GET, HEAD');
    return end(405);
  }
  if (enabled && (!/^[a-zA-Z0-9_-]{10,128}$/.test(sitekey || '') || !secret || secret.length < 20))
    return end(503,'Verificación temporalmente no disponible.');
  if (checking) return verify(req,res,secret);
  const allowed = !enabled || verified(req,secret);
  if (query.session === '1') return end(allowed ? 204 : 403);
  if (control && !allowed) return end(403);
  if (query.editor === '1') {
    // La política RLS de ntc_editors solo devuelve la membresía del usuario autenticado.
    const authorization = req.headers.authorization;
    if (!ready || !/^Bearer [a-z0-9._-]{30,8192}$/i.test(authorization || '') ||
        authorization === 'Bearer '+key) return end(403);
    try {
      const response = await fetch(url+'/rest/v1/ntc_editors?select=user_id&limit=1',{
        headers:{apikey:key,authorization},signal:AbortSignal.timeout(4000),redirect:'error'
      });
      if (!response.ok || !(await response.json())[0]?.user_id) return end(403);
      return res.json({fields,template});
    } catch { return end(503); }
  }
  if (query.config === '1') return res.json(ready ? {url,key} : {});
  res.setHeader('Content-Type','text/html; charset=utf-8');
  if (!allowed) return res.end(challenge(template,sitekey));
  if (query.panel === '1') return res.end(admin);
  res.end(ready ? await publicPage() : render(template, fields, {}));
}

// Solo la portada pública, después de verificar cada solicitud. Nunca el panel ni cookies.
let cachedHTML, expires = 0, pending;
async function publicPage() {
  if (Date.now() < expires) return cachedHTML;
  if (!pending) pending = refresh().finally(() => { pending = undefined; });
  return pending;
}

async function refresh() {
  try {
    const response = await fetch(url + '/rest/v1/ntc_site?id=eq.1&select=content', {
      headers: { apikey: key }, signal: AbortSignal.timeout(3000)
    });
    if (!response.ok) throw Error('Supabase ' + response.status);
    const content = (await response.json())[0]?.content;
    cachedHTML = render(template, fields, content);
    expires = Date.now() + 15000;
    return cachedHTML;
  } catch (error) {
    console.warn('NTC muestra el contenido original', error.message);
    return render(template, fields, {});
  }
}
