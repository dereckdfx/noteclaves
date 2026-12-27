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
