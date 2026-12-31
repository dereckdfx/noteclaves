import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { render } from './admin/render.mjs';

const template = await readFile('admin/template.html', 'utf8');
const fields = JSON.parse(await readFile('admin/fields.json', 'utf8'));
const home = render(template, fields, {});
if (process.argv.includes('--index')) {
  await writeFile('index.html', home);
  process.exit(0);
}

await rm('dist', {recursive:true, force:true});
for (const dir of ['admin','assets/models','assets/images','assets/experiencias','fonts','js','css']) {
  await mkdir('dist/' + dir, {recursive:true});
}
// El alojamiento estático puede servir index.html. En Vercel la portada se renderiza con Supabase.
if (!process.env.VERCEL) await writeFile('dist/index.html', home);
for (const file of [
  'admin/index.html','admin/editor.css','admin/template.html','admin/fields.json',
  'privacidad.html','terminos.html','robots.txt','sitemap.xml','google5b982c0d0e6ffb2e.html',
  'assets/images/favicon.svg','assets/images/ntc-social.jpg','assets/images/ntc-180.png',
  'assets/images/plan-2027-960.webp','assets/images/plan-2027-2640.webp'
]) await cp(file, 'dist/' + file);

for (const name of await readdir('assets/audio')) {
  if (name.endsWith('.mp3') && (await readFile('js/nav.js','utf8')).includes(encodeURI(name)))
    await cp('assets/audio/' + name, 'dist/assets/audio/' + name);
}
for (const family of ['archivo','space-grotesk']) {
  await cp('node_modules/@fontsource/'+family+'/LICENSE', 'dist/fonts/'+family+'-LICENSE.txt');
}
await build({
  define:{NTC_MODELS:JSON.stringify((await readdir('assets/models')).map(name => 'assets/models/'+name))},
  entryPoints:['js/main.js','js/nav.js','admin/editor.mjs','css/styles.css'],
  outdir:'dist', bundle:true, splitting:true, format:'esm', target:'es2020',
  minify:true, legalComments:'eof', loader:{'.woff2':'file','.woff':'file'},
  assetNames:'fonts/[name]-[hash]', chunkNames:'js/[name]-[hash]'
});

// Sólo se distribuyen las fotos que aparecen en la página, sin EXIF ni coordenadas.
for (const path of new Set([...template.matchAll(/assets\/(?:images|experiencias)\/[\w-]+\.jpg/g)].map(m => m[0]))) {
  const photo = sharp(path).rotate();
  await photo.clone().jpeg({quality:91}).toFile('dist/'+path);
  for (const width of [400,800]) {
    await photo.clone().resize({width,withoutEnlargement:true}).webp({quality:81})
      .toFile('dist/'+path.replace('.jpg','-'+width+'.webp'));
  }
}

// Se conserva la geometría del clavado y se ajusta el tamaño de las texturas para cada pantalla.
const io = new NodeIO();
for (const [file, size] of [['nadador',2048],['nadador-movil',1024]]) {
  const doc = await io.read('assets/models/nadador.glb');
  for (const texture of doc.getRoot().listTextures()) {
    const data = await sharp(texture.getImage()).resize(size,size,{fit:'inside',withoutEnlargement:true})
      .jpeg({quality:85}).toBuffer();
    texture.setImage(data).setMimeType('image/jpeg');
  }
  await io.write('dist/assets/models/'+file+'.glb',doc);
}
for (const name of ['goggles','boya','medalla']) {
  const path = 'assets/models/'+name+'.glb';
  if ((await readdir('assets/models')).includes(name+'.glb')) await cp(path,'dist/'+path);
}
