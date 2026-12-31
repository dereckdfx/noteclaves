(() => {
  const nav = document.querySelector('.barra nav');
  const links = [...nav.querySelectorAll('a')];
  const targets = links.map(link => document.querySelector(link.hash));
  const progress = document.querySelector('.progreso');
  const depth = document.querySelector('.profundidad');
  const bar = document.querySelector('#progresoBarra');
  const meters = document.querySelector('#metros');
  progress.hidden = depth.hidden = false;
  let active, pending = false;
  function update() {
    pending = false;
    const ratio = Math.min(1, Math.max(0, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)));
    bar.style.transform = 'scaleY(' + ratio + ')';
    meters.textContent = Math.round(ratio * 400);
    const line = Math.max(nav.getBoundingClientRect().bottom + 10, innerHeight * .32);
    let index = -1;
    targets.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= line) index = i;
    });
    // En dos columnas, los dos enlaces llegan a la misma altura.
    if (targets[index]?.id === 'plan' &&
        targets[index].offsetTop === targets[index - 1].offsetTop &&
        location.hash !== '#plan') index--;
    if (index === active) return;
    active = index;
    links.forEach(link => link.removeAttribute('aria-current'));
    const link = links[index];
    if (!link) { nav.scrollLeft = 0; return; }
    link.setAttribute('aria-current', 'location');
    nav.scrollLeft += link.getBoundingClientRect().left - nav.getBoundingClientRect().left
      + (link.offsetWidth - nav.clientWidth) / 2;
  }
  function schedule() {
    if (!pending) requestAnimationFrame(update);
    pending = true;
  }
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  addEventListener('load', schedule);
  addEventListener('hashchange', schedule);
  update();
})();

(() => {
  const intro = document.querySelector('#intro');
  const ahorro = navigator.connection?.saveData || /^(slow-)?2g$/.test(navigator.connection?.effectiveType);
  if (ahorro || matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !window.WebGLRenderingContext) return;
  document.body.classList.add('con-escena');
  intro.hidden = false;
  // Dejar que el navegador pinte la portada antes de inicializar WebGL.
  const loadScene = () => import('./main.js').catch(() => {
    document.body.classList.remove('con-escena');
    intro.hidden = true;
  });
  requestAnimationFrame(() => {
    if ('requestIdleCallback' in window) requestIdleCallback(loadScene, {timeout: 500});
    else setTimeout(loadScene, 0);
  });
  setTimeout(() => intro.classList.add('lista'), 4000);
})();

(() => {
  const audio = new Audio();
  audio.preload = 'none';
  audio.src = '/assets/audio/762A204A-C135-460C-964D-CB3F8E6C21DE-Radiohead%20-%20Creep.mp3';
  audio.loop = true;
  audio.volume = 0.25;
  const toggle = document.createElement('button');
  toggle.className = 'sonido';
  toggle.type = 'button';
  document.querySelector('.barra').append(toggle);
  let waiting = !navigator.connection?.saveData;
  function update() {
    toggle.textContent = audio.paused ? 'Activar sonido' : 'Silenciar';
    toggle.setAttribute('aria-label', (audio.paused ? 'Activar' : 'Silenciar') + ' música y efectos');
    dispatchEvent(new CustomEvent('ntc-audio', {detail: !audio.paused}));
  }
  function play() {
    waiting = false;
    audio.play().catch(update);
  }
  function pause() {
    waiting = false;
    audio.pause();
    update();
  }
  toggle.addEventListener('click', () => audio.paused ? play() : pause());
  audio.addEventListener('play', update);
  audio.addEventListener('pause', update);
  update();
  if ('mediaSession' in navigator && 'MediaMetadata' in window) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title:'Creep', artist:'Radiohead',
      artwork:[{src:'/assets/images/ntc-180.png', type:'image/png', sizes:'180x180'}]
    });
    navigator.mediaSession.setActionHandler('play', play);
    navigator.mediaSession.setActionHandler('pause', pause);
  }
  // En conexiones normales conserva el inicio al interactuar sin precargar el MP3.
  document.addEventListener('click', event => {
    if (waiting && event.target !== toggle && !event.target.closest('a[target],footer')) play();
  });
})();

(() => {
  const group = document.querySelector('.perfiles');
  if (!group) return;
  const profiles = [...group.querySelectorAll('details')];
  function expand(profile) {
    profiles.forEach(item => { item.open = item === profile; });
  }
  let preview;
  group.addEventListener('pointerover', event => {
    const item = event.target.closest('details');
    if (event.pointerType !== 'mouse' || !item || item.open) return;
    preview = item;
    expand(item);
  });
  group.addEventListener('pointerleave', () => {
    if (preview && !preview.contains(document.activeElement)) preview.open = false;
    preview = null;
  });
  group.addEventListener('click', event => {
    if (preview && event.target.closest('summary')?.parentElement === preview) {
      event.preventDefault(); // Fijar el perfil que ya se abrió al pasar el cursor.
    }
    preview = null;
  });
  group.addEventListener('touchmove', event => {
    if (event.touches.length !== 1) return;
    const finger = event.touches[0];
    const item = document.elementFromPoint(finger.clientX, finger.clientY)?.closest('.perfiles details');
    if (item && !item.open) expand(item);
  }, {passive:true});
})();

(() => {
  const viewer = document.querySelector('#visor-ntc');
  if (!viewer) return;
  const photos = [...document.querySelectorAll('.profesores button, .galeria-ntc button')];
  const image = viewer.querySelector('img');
  const [previous, next, close] = viewer.querySelectorAll('button');
  let index;
  function show(position) {
    index = (position + photos.length) % photos.length;
    const source = photos[index].querySelector('img');
    viewer.classList.toggle('panorama-ntc', photos[index].classList.contains('panorama-ntc'));
    // Reutilizar la miniatura mientras se descarga la ampliación.
    image.src = source.currentSrc || source.src;
    if (image.src !== source.src) {
      const full = new Image();
      full.onload = () => {
        if (viewer.open && photos[index].contains(source)) image.src = full.src;
      };
      full.src = source.src;
    }
    image.alt = source.alt;
    viewer.querySelector('span').textContent = (index + 1) + ' / ' + photos.length;
  }
  photos.forEach((button, i) => button.addEventListener('click', () => {
    show(i);
    viewer.showModal();
  }));
  previous.onclick = () => show(index - 1);
  next.onclick = () => show(index + 1);
  close.onclick = () => viewer.close();
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(index - 1);
    if (event.key === 'ArrowRight') show(index + 1);
  });
  let start;
  image.addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null; });
  image.addEventListener('touchend', e => {
    if (!start || e.touches.length) return;
    const finger = e.changedTouches[0];
    const dx = finger.clientX - start.clientX;
    if (Math.abs(dx) > Math.max(45, Math.abs(finger.clientY - start.clientY))) show(index - Math.sign(dx));
  });
})();

import {newYear} from './new-year.js';
newYear(document.querySelector('.barra'));
