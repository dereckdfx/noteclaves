import { render, valid } from './render.mjs';

const $ = id => document.getElementById(id);
let client, fields, template, sections, saved, draft, revision, current = 0;
let busy = false;
const dirty = () => saved && Object.keys(saved).some(key => draft[key] !== saved[key]);
function notice(message) {
  $('status').textContent = message;
  if (message) window.scrollTo(0, 0);
}
function refresh() {
  const changed = dirty();
  $('changes').textContent = busy ? 'Publicando…' : !client ? 'Demostración · sin publicación' :
    changed ? 'Cambios sin publicar' : 'Versión publicada · ' + revision;
  $('publish').disabled = busy || !client || !changed;
  $('undo').disabled = busy || !changed;
  $('exit').disabled = busy;
  $('workspace').querySelectorAll('input,textarea,select,nav button').forEach(el => el.disabled = busy);
}
function select(index) {
  current = index;
  $('mobile').selectedIndex = index;
  [...$('sections').children].forEach((el, i) => el.setAttribute('aria-current', i === index));
  $('heading').textContent = sections[index];
  $('count').textContent = 'Sección ' + (index + 1) + ' de ' + sections.length;
  $('fields').replaceChildren();
  for (const [key, [section, title, , limit]] of Object.entries(fields)) {
    if (section !== sections[index]) continue;
    const label = document.createElement('label');
    label.textContent = title + (key.endsWith('_instagram') ? ' (sin @)' : '');
    const input = document.createElement(limit >= 200 ? 'textarea' : 'input');
    if (input.tagName === 'TEXTAREA') input.rows = 4;
    input.maxLength = limit;
    input.required = true;
    input.id = key;
    input.value = draft[key];
    input.oninput = () => {
      draft[key] = input.value;
      input.setCustomValidity('');
      refresh();
    };
    label.append(input);
    $('fields').append(label);
  }
  window.scrollTo(0, 0);
}
function openEditor(row) {
  revision = row.revision;
  saved = {};
  for (const [key, [, , fallback, max]] of Object.entries(fields)) {
    saved[key] = valid(key, row.content[key], max) ? row.content[key] : fallback;
  }
  draft = {...saved};
  $('login').hidden = true;
  $('workspace').hidden = false;
  $('exit').hidden = !client;
  select(0);
  refresh();
}
async function load() {
  const get = async path => {
    const response = await fetch(path, {cache:'no-store'});
    if (!response.ok) throw Error();
    return response;
  };
  const [config, schema, page] = await Promise.all([
    get('/api/site?config=1'), get('/admin/fields.json'), get('/admin/template.html')
  ]);
  fields = await schema.json();
  template = await page.text();
  sections = [...new Set(Object.values(fields).map(f => f[0]))];
  sections.forEach((name, i) => {
    const button = document.createElement('button');
    const number = document.createElement('span');
    number.textContent = String(i + 1).padStart(2, '0');
    button.append(number, name);
    button.onclick = () => select(i);
    $('sections').append(button);
    $('mobile').add(new Option(name, i));
  });
  $('mobile').onchange = event => select(event.target.selectedIndex);
  const {url, key} = await config.json();
  if (!url || !key) {
    notice('Supabase pendiente de conexión. Puedes probar el editor sin cambiar la página pública.');
    openEditor({content:{}});
    return;
  }
  const {createClient} = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.99.1/+esm');
  client = createClient(url, key, {auth:{persistSession:false, detectSessionInUrl:false}});
  notice('');
  $('login').hidden = false;
}
$('login').onsubmit = async event => {
  event.preventDefault();
  const form = event.target;
  form.querySelector('button').disabled = true;
  try {
    const {error} = await client.auth.signInWithPassword(Object.fromEntries(new FormData(form)));
    form.reset();
    if (error) throw error;
    const membership = await client.from('ntc_editors').select('user_id').single();
    if (!membership.data) throw Error();
    const {data} = await client.from('ntc_site').select('revision,content').eq('id',1).single();
    if (!data) throw Error();
    notice('');
    openEditor(data);
  } catch {
    notice('No se pudo abrir el panel. Revisa tu conexión, correo, contraseña y permisos.');
    await client.auth.signOut({scope:'local'}).catch(() => {});
  } finally { form.querySelector('button').disabled = false; }
};
function verify() {
  for (const [key, [section, , , limit]] of Object.entries(fields)) {
    if (!valid(key, draft[key], limit)) {
      select(sections.indexOf(section));
      $(key).setCustomValidity(key.endsWith('_instagram') ? 'Usa letras, números, punto o guion bajo.' : 'Completa el campo.');
      $(key).reportValidity();
      return false;
    }
  }
  return true;
}
$('preview').onclick = () => {
  if (!verify()) return;
  const frame = document.querySelector('iframe');
  frame.srcdoc = render(template, fields, draft)
    .replace('<head>', '<head><base href="/">')
    .replace('<div id="intro"', '<div id="intro" class="lista"')
    .replace('<script type="importmap">', '<script>document.querySelector(\'[data-cap="' + Object.keys(fields).find(key => fields[key][0] === sections[current]).split('_')[0] + '"]\').scrollIntoView({behavior:"instant",block:"center"})</script><script type="importmap">');
  $('viewer').showModal();
};
$('close').onclick = () => $('viewer').close();
$('viewer').onclose = () => document.querySelector('iframe').removeAttribute('srcdoc');
$('undo').onclick = () => {
  if (!confirm('¿Descartar todos los cambios sin publicar?')) return;
  draft = {...saved};
  select(current);
  refresh();
};
$('publish').onclick = async () => {
  if (!client || busy || !verify() || !confirm('¿Publicar estos cambios para todos los visitantes?')) return;
  busy = true;
  refresh();
  try {
    const {data,error} = await client.from('ntc_site').update({content:draft})
      .eq('id',1).eq('revision',revision).select('revision').maybeSingle();
    if (error) throw error;
    if (!data) return notice('No se publicó. Cambió la versión o tu acceso. Copia tus cambios antes de recargar.');
    revision = data.revision;
    saved = {...draft};
    notice('Página publicada. Abre el sitio para revisar la nueva versión.');
  } catch {
    notice('No se pudo confirmar la publicación. Revisa la conexión y el sitio antes de reintentar.');
  } finally { busy = false; refresh(); }
};
$('exit').onclick = async () => {
  if (dirty() && !confirm('¿Salir sin publicar los cambios?')) return;
  saved = null;
  try { await client.auth.signOut({scope:'local'}); } finally { location.reload(); }
};
window.addEventListener('beforeunload', event => {
  if (dirty()) { event.preventDefault(); event.returnValue = true; }
});
load().catch(() => notice('No se pudo cargar el editor. Revisa la conexión y vuelve a abrir el panel.'));
