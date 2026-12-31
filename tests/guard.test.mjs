import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readdirSync} from 'node:fs';
import {limited, verified, verify} from '../server/guard.mjs';
import site from '../api/site.mjs';

const hostname='noteclaves.vercel.app';
const secret='secret-for-isolated-unit-tests';
const headers={host:hostname,origin:'https://'+hostname,'content-type':'application/json','user-agent':'test'};
function response(){
  return {headers:{},statusCode:200,setHeader(k,v){this.headers[k]=v},end(value){this.body=value}};
}
test('La compilación pública no incluye la plantilla, campos, archivos de servidor ni mapas de código',()=>{
  for (const item of ['admin/fields.json','admin/template.html','admin/index.html','api','server'])
    assert.ok(!existsSync('dist/'+item));
  assert.ok(!readdirSync('dist',{recursive:true}).some(name=>name.endsWith('.map')));
});

test('El editor exige autorización aunque no esté activo Turnstile',async()=>{
  const res=response();
  await site({method:'GET',query:{editor:'1'},headers},res);
  assert.equal(res.statusCode,403);
});

test('Límites independientes por origen con suspensión y recuperación',()=>{
  for (const control of [true,false]){
    const req={socket:{remoteAddress:'192.0.2.23'}};
    const res=response();
    for(let i=0;i<(control?12:60);i++) assert.equal(limited(req,res,control,0),false);
    assert.ok(limited(req,res,control,1000));
    assert.equal(res.statusCode,429);
    assert.equal(res.headers['Retry-After'],control?'300':'60');
    assert.equal(limited({socket:{remoteAddress:'192.0.2.24'}},res,control,2000),false);
    assert.equal(limited(req,res,control,301001),false);
  }
});

test('Turnstile reserva el contenido y procesa la respuesta del proveedor en servidor',async t=>{
  const old={...process.env};
  t.after(()=>{process.env=old});
  process.env.NTC_TURNSTILE_SITE_KEY='public-test-key';
  process.env.NTC_TURNSTILE_SECRET_KEY=secret;
  const initial=response();
  await site({method:'GET',headers},initial);
  assert.ok(initial.body.includes('Verifica que eres una persona'));
  assert.ok(initial.body.includes('type="module" src="/js/verify.js"'));
  assert.ok(!initial.body.includes(secret) && !initial.body.includes('galeria-ntc'));
  const result={success:false,hostname,action:'ntc_access'};
  t.mock.method(globalThis,'fetch',async url=>{
    assert.equal(url,'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    return Response.json(result);
  });
  const req={method:'POST',headers,query:{verify:'1'},body:{token:'sample'}};
  for (const fields of [{success:false},{success:true,hostname:'example.org'},{success:true,hostname,action:'unknown'}]){
    Object.assign(result,fields);
    const rejected=response();
    await verify(req,rejected,secret);
    assert.equal(rejected.statusCode,403);
    assert.ok(!rejected.headers['Set-Cookie']);
  }
  result.action='ntc_access';
  const res=response();
  await site(req,res);
  assert.equal(res.statusCode,204);
  const cookie=res.headers['Set-Cookie'];
  assert.match(cookie,/HttpOnly; Secure; SameSite=Lax; Max-Age=1800/);
  const request={method:'GET',headers:{...headers,cookie:cookie.split(';')[0]}};
  assert.equal(verified(request,secret),true);
  const home=response();
  await site(request,home);
  assert.ok(home.body.includes('galeria-ntc'));
  delete process.env.NTC_TURNSTILE_SECRET_KEY;
  const missing=response();
  await site(request,missing);
  assert.equal(missing.statusCode,503);
});
