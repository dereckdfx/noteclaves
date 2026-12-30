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
  const audio = new Audio('/assets/audio/762A204A-C135-460C-964D-CB3F8E6C21DE-Radiohead%20-%20Creep.mp3');
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = 0.25;
  let waitingForGesture = false;

  if ('mediaSession' in navigator) {
    if ('MediaMetadata' in window) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: 'Creep',
        artist: 'Radiohead',
        artwork: [{ src: new URL('/assets/images/favicon.svg', location.href).href, type: 'image/svg+xml' }]
      });
    }
    navigator.mediaSession.setActionHandler('play', () => audio.play().catch(() => {}));
    navigator.mediaSession.setActionHandler('pause', () => {
      waitingForGesture = false;
      audio.pause();
    });
  }

  function startOnInteraction() {
    if (!waitingForGesture) return;
    waitingForGesture = false;
    audio.play().catch(() => { waitingForGesture = true; });
  }
  document.addEventListener('pointerdown', startOnInteraction);
  document.addEventListener('keydown', startOnInteraction);
  audio.play().catch(() => { waitingForGesture = true; });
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
