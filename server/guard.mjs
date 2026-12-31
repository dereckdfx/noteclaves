import { createHmac, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';

const hostname = 'noteclaves.vercel.app';
const cookieName = '__Host-ntc-verified';
const maxAge = 1800;
const action = 'ntc_access';
const buckets = new Map();
let sweepAt = 0;

// Respaldo por instancia. La regla del firewall cuenta también las solicitudes de archivos.
export function limited(req, res, sensitive, now = Date.now()) {
  const forwarded = req.headers?.['x-vercel-forwarded-for'];
  const ip = process.env.VERCEL && isIP(forwarded) ? forwarded : req.socket?.remoteAddress;
  if (!ip) return false;
  if (now >= sweepAt) {
    for (const [id, entry] of buckets) if (entry.until <= now) buckets.delete(id);
    sweepAt = now + 60000;
  }
  const key = (sensitive ? 'control:' : 'page:') + ip;
  let bucket = buckets.get(key);
  if (!bucket || bucket.until <= now) {
    if (buckets.size >= 10000) buckets.delete(buckets.keys().next().value);
    bucket = {hits:0, until:now+60000};
    buckets.set(key,bucket);
  }
  if (++bucket.hits <= (sensitive ? 12 : 60)) return false;
  if (!bucket.blocked) {
    bucket.blocked = true;
    bucket.until = now + (sensitive ? 300000 : 60000);
  }
  res.statusCode = 429;
  res.setHeader('Retry-After', Math.ceil((bucket.until-now)/1000).toString());
  res.setHeader('Content-Type','text/plain; charset=utf-8');
  res.end('Demasiadas solicitudes. Espera unos minutos e inténtalo de nuevo.');
  return true;
}

function signature(req, expires, secret) {
  return createHmac('sha256',secret)
    .update(JSON.stringify([cookieName,hostname,expires,req.headers['user-agent'] || '']))
    .digest('base64url');
}

export function verified(req, secret) {
  const prefix = cookieName+'=';
  const value = req.headers.cookie?.split(/;\s*/).find(part=>part.startsWith(prefix))?.slice(prefix.length);
  if (!/^\d{10}\.[\w-]{43}$/.test(value || '')) return false;
  const [expires,mac] = value.split('.');
  const now = Math.floor(Date.now()/1000);
  return +expires > now && +expires <= now+maxAge &&
    timingSafeEqual(Buffer.from(mac),Buffer.from(signature(req,expires,secret)));
}

export async function verify(req,res,secret) {
  const finish = status => { res.statusCode=status; res.end(); };
  if (!secret) return finish(503);
  if (req.headers.origin !== 'https://'+hostname ||
      req.headers.host !== hostname) return finish(403);
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return finish(415);
  if (Number(req.headers['content-length']) > 4096) return finish(413);
  try {
    const token=req.body?.token;
    if (typeof token !== 'string' || !token || token.length > 2048) return finish(400);
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method:'POST', body:new URLSearchParams({secret,response:token}),
      signal:AbortSignal.timeout(5000),redirect:'error'
    });
    if (!response.ok) return finish(503);
    const result = await response.json();
    if (result.success !== true || result.hostname !== hostname || result.action !== action)
      return finish(403);
    const expires = String(Math.floor(Date.now()/1000)+maxAge);
    res.setHeader('Set-Cookie',cookieName+'='+expires+'.'+signature(req,expires,secret)+
      '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+maxAge);
    return finish(204);
  } catch { return finish(503); }
}

export function challenge(template,sitekey) {
  // Se conservan los metadatos sociales sin enviar el contenido de la página.
  const head=template.split('</head>')[0];
  return head+`
  <script type="module" src="/js/verify.js"></script>
  </head>
  <body class="acceso">
    <main>
      <div class="marca">NO TE <span>CLAVES</span></div>
      <h1>Verifica que eres una persona</h1>
      <p>Esta comprobación protege la página frente a consultas automatizadas.</p>
      <div id="turnstile" data-key="${sitekey}" data-action="${action}"></div>
      <p id="aviso" role="status">Cargando la verificación…</p>
      <noscript>Activa JavaScript para continuar.</noscript>
      <button type="button" hidden>Volver a intentar</button>
      <a href="/privacidad.html#datos">Aviso de privacidad</a>
    </main>
  </body></html>`;
}
