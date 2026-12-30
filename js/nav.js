(() => {
  const nav = document.querySelector('.barra nav');
  const links = [...nav.querySelectorAll('a')];
  const targets = links.map(link => document.querySelector(link.hash));
  let active, pending = false;
  function update() {
    pending = false;
    const line = Math.max(nav.getBoundingClientRect().bottom + 10, innerHeight * .32);
    let index = -1;
    targets.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= line) index = i;
    });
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
  update();
})();

(() => {
  const audio = new Audio('/assets/audio/762A204A-C135-460C-964D-CB3F8E6C21DE-Radiohead%20-%20Creep.mp3');
  audio.loop = true;
  audio.preload = 'none';
  audio.volume = 0.25;

  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = '♫ Activar música';
  button.setAttribute('aria-label', 'Activar música de fondo');
  button.setAttribute('aria-pressed', 'false');
  Object.assign(button.style, {
    position: 'fixed', right: '16px', bottom: 'max(16px, env(safe-area-inset-bottom))',
    zIndex: '1000', padding: '10px 15px', border: '1px solid rgba(255,255,255,.55)',
    borderRadius: '999px', background: 'rgba(4,18,31,.88)', color: '#fff',
    font: '700 13px Arial, sans-serif', cursor: 'pointer'
  });
  document.body.appendChild(button);

  function update() {
    const playing = !audio.paused;
    button.textContent = playing ? '♫ Pausar música' : '♫ Activar música';
    button.setAttribute('aria-label', playing ? 'Pausar música de fondo' : 'Activar música de fondo');
    button.setAttribute('aria-pressed', String(playing));
  }
  audio.addEventListener('play', update);
  audio.addEventListener('pause', update);
  audio.addEventListener('error', () => {
    button.textContent = 'Música no disponible';
    button.setAttribute('aria-label', 'Música no disponible');
    button.disabled = true;
  });
  button.addEventListener('click', () => {
    if (audio.paused) audio.play().catch(update);
    else audio.pause();
  });
  audio.play().catch(update);
})();
