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
