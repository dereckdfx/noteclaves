const status = document.querySelector('#aviso');
const retry = document.querySelector('button');
const target = document.querySelector('#turnstile');
let timer = setTimeout(fail, 15000);

function fail(message) {
  clearTimeout(timer);
  status.textContent = message || 'No pudimos verificar la conexión. Vuelve a intentarlo.';
  retry.hidden = false;
}
retry.onclick = () => location.reload();
async function confirmToken(token) {
  status.textContent = 'Comprobando el acceso…';
  try {
    const result = await fetch('/api/site?verify=1', {
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({token}),signal:AbortSignal.timeout(10000)
    });
    if (result.status === 429) return fail('Demasiados intentos. Espera cinco minutos.');
    if (result.status !== 204) return fail();
    // Si el navegador bloquea cookies, evitar ciclos de recarga.
    const check = await fetch('/api/site?session=1',{cache:'no-store'});
    if (check.status !== 204) return fail('Permite las cookies de este sitio para continuar.');
    location.reload();
  } catch { fail(); }
}
const script = document.createElement('script');
script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
script.onerror = () => fail();
script.onload = () => {
  clearTimeout(timer);
  retry.hidden = true;
  status.textContent = '';
  window.turnstile.render(target,{
    sitekey:target.dataset.key,action:target.dataset.action,theme:'dark',
    language:'es',size:innerWidth < 370 ? 'compact' : 'normal',
    callback:confirmToken,'error-callback':()=>fail(),'expired-callback':()=>fail()
  });
};
document.head.append(script);
