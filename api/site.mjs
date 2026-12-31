import { readFileSync } from 'node:fs';
import { render } from '../admin/render.mjs';

const template = readFileSync('admin/template.html', 'utf8');
const fields = JSON.parse(readFileSync('admin/fields.json', 'utf8'));
const url = process.env.NTC_SUPABASE_URL;
const key = process.env.NTC_SUPABASE_PUBLISHABLE_KEY;
const ready = /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) && key?.startsWith('sb_publishable_');

export default async function site(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!['GET','HEAD'].includes(req.method)) {
    res.setHeader('Allow', 'GET, HEAD');
    res.statusCode = 405;
    return res.end();
  }
  if (req.query?.config === '1') {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    return res.json(ready ? { url, key } : {});
  }
  let content;
  if (ready) {
    try {
      const response = await fetch(url + '/rest/v1/ntc_site?id=eq.1&select=content', {
        headers: { apikey: key }, signal: AbortSignal.timeout(3000)
      });
      if (!response.ok) throw Error('Supabase ' + response.status);
      content = (await response.json())[0]?.content;
    } catch (error) {
      console.warn('NTC muestra el contenido original', error.message);
    }
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(render(template, fields, content));
}
