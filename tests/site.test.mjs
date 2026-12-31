import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {render} from '../admin/render.mjs';
import site from '../api/site.mjs';
import sharp from 'sharp';

const read = path => readFileSync(path,'utf8');
const fields = JSON.parse(read('admin/fields.json'));
const template = read('admin/template.html');
const config = JSON.parse(read('vercel.json'));

test('La portada estática coincide con el contenido inicial y escapa texto del editor', () => {
  assert.equal(render(template,fields,{}),read('dist/index.html'));
  assert.ok(read('index.html').includes('0;url=https://noteclaves.vercel.app/'));
  assert.ok(!read('index.html').includes('galeria-ntc'));
  for (const folder of ['admin','api','assets','server','js','css','supabase']) {
    assert.ok(read('_config.yml').includes('  - '+folder+'\n'));
  }
  const page=render(template,fields,{'0_titulo1':'<b>NTC</b>','4_instagram':'nombre con espacios'});
  assert.ok(page.includes('&lt;b&gt;NTC&lt;/b&gt;'));
  assert.ok(!page.includes('nombre con espacios'));
});

test('Las rutas de IA incluyen contenido y recursos pero permiten robots y vistas sociales', () => {
  const route=config.routes.find(r=>r.mitigate?.action==='deny');
  const path = new RegExp('^'+route.src+'$');
  const agent = new RegExp(route.has[0].value);
  for(const name of ['GPTBot','ClaudeBot','Bytespider','CCBot','PerplexityBot','meta-externalagent']) {
    assert.ok(agent.test('Mozilla/5.0 '+name+'/1.0'));
  }
  for(const name of ['Googlebot','bingbot','WhatsApp','facebookexternalhit','Twitterbot','Applebot']) {
    assert.ok(!agent.test(name));
  }
  for (const url of ['/','/api/site','/assets/models/nadador.glb','/admin/template.html']) assert.ok(path.test(url));
  assert.ok(!path.test('/robots.txt'));
  assert.match(read('robots.txt'),/User-agent: Google-Extended/);
});

test('La API de lectura rechaza otros métodos',async()=>{
  const headers={};
  const response={setHeader:(k,v)=>headers[k]=v,end(){}};
  await site({method:'POST'},response);
  assert.equal(response.statusCode,405);
  assert.equal(headers.Allow,'GET, HEAD');
});

test('Cada página tiene URL canónica, imagen social publicada y enlaces locales válidos',async()=>{
  const img=await sharp('dist/assets/images/ntc-social.jpg').metadata();
  assert.deepEqual([img.width,img.height],[1200,630]);
  for (const file of ['admin/template.html','privacidad.html','terminos.html']) {
    const page=read(file);
    assert.match(page,/property="og:image" content="https:\/\/noteclaves.vercel.app\/assets\/images\/ntc-social.jpg"/);
    const canonical=page.match(/rel="canonical" href="([^"]+)"/)[1];
    assert.ok(page.includes('property="og:url" content="'+canonical+'"'));
    for (const [,url] of page.matchAll(/(?:src|href)="(\/[^"#]+)/g)) {
      if(url) assert.ok(existsSync('dist'+url),url);
    }
    for(const [,url] of page.matchAll(/(?:srcset="|, )(\/assets\/[^ "]+) \d+w/g)) assert.ok(existsSync('dist'+url),url);
    for(const [,id] of page.matchAll(/href="#([^"]+)"/g)) assert.ok(page.includes('id="'+id+'"'),id);
  }
  assert.ok(!existsSync('dist/assets/docs'));
  assert.ok(!existsSync('dist/supabase'));
});
