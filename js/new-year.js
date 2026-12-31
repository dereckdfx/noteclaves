// Midnight in Mexico City, independent of the visitor's time zone.
const midnight = Date.parse('2027-01-01T00:00:00-06:00');
const end = midnight + 86400000;

export function newYear(header) {
  if (!header || Date.now() >= end) return;
  const banner = document.createElement('div');
  banner.className = 'fin-anio';
  const label = document.createElement('strong');
  const clock = document.createElement('span');
  clock.setAttribute('role', 'timer');
  label.textContent = 'Rumbo a 2027';
  banner.append(label, clock);
  header.append(banner);
  let timeout, celebrated = false;
  function update() {
    clearTimeout(timeout);
    const now = Date.now();
    if (now >= end) {
      banner.remove();
      document.removeEventListener('visibilitychange', update);
      return;
    }
    if (document.hidden) return;
    if (now >= midnight) {
      if (!celebrated) {
        celebrated = true;
        clock.remove();
        label.textContent = '¡Feliz 2027, comunidad NTC!';
        fireworks();
      }
      timeout = setTimeout(update, end - now);
      return;
    }
    const s = Math.ceil((midnight - now) / 1000);
    clock.textContent = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
      .map(n => String(n).padStart(2, '0')).join(':');
    clock.setAttribute('aria-label', Math.floor(s/3600)+' horas, '+Math.floor(s/60)%60+' minutos y '+s%60+' segundos');
    timeout = setTimeout(update, 1000 - now % 1000);
  }
  document.addEventListener('visibilitychange', update);
  update();
}

function fireworks() {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'festejo';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  document.body.append(canvas);
  const start = performance.now();
  const colors = ['#ffd268','#4fe6ff','#fff7dc','#80adff'];
  const bursts = Array.from({length:15}, (_, i) => ({
    time: i * .49, x: .14 + ((i * .37) % .72), y: .24 + Math.random() * .36,
    color: colors[i % colors.length],
    rays: Array.from({length: innerWidth < 600 ? 44 : 78}, () => {
      const a = Math.random() * Math.PI * 2, v = .35 + Math.random() * .75;
      return [Math.cos(a)*v, Math.sin(a)*v];
    })
  }));
  function frame(now) {
    const elapsed = (now-start)/1000;
    if (elapsed > 9 || motion.matches || document.hidden) {
      canvas.remove();
      return;
    }
    const w = innerWidth, h = innerHeight, scale = Math.min(devicePixelRatio, 1.5);
    if (canvas.width !== Math.round(w*scale) || canvas.height !== Math.round(h*scale)) {
      canvas.width = Math.round(w*scale);
      canvas.height = Math.round(h*scale);
    }
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const b of bursts) {
      const t = elapsed-b.time;
      if (t < 0 || t > 1.7) continue;
      const x = b.x*w, y = b.y*h;
      ctx.beginPath();
      ctx.strokeStyle = b.color;
      if (t < .4) {
        const top = y + (h-y)*(1-t/.4)**2;
        ctx.globalAlpha = .9;
        ctx.moveTo(x,top);
        ctx.lineTo(x,top+16);
      } else {
        const age = t-.4, radius = Math.min(w*.34,h*.26,225);
        const r = radius*(1-Math.exp(-2.5*age));
        const tail = Math.max(0,r - 2 - 14*Math.exp(-3*age));
        ctx.globalAlpha = (1-age/1.3)**1.5;
        for (const [vx,vy] of b.rays) {
          ctx.moveTo(x+vx*tail,y+vy*tail+age*age*68);
          ctx.lineTo(x+vx*r,y+vy*r+age*age*68);
        }
      }
      ctx.stroke();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
