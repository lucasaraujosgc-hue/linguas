// API do servidor com um serviço de pronúncia falso.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { abrirBanco } from '../server/db.mjs';
import { criarApp } from '../server/app.mjs';
import { criarPronuncia } from '../server/pronuncia.mjs';
import { EXEMPLO_PACOTE } from '../shared/esquema.mjs';
import { progressoVazio } from '../shared/progresso.mjs';

let dir;
let servidor;
let falso;
let base;
let ultimaChamada = null;
let token = '';

function ouvir(srv) {
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv.address().port)));
}

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'linguas-teste-'));
  falso = createServer((req, res) => {
    const partes = [];
    req.on('data', (c) => partes.push(c));
    req.on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      if (req.url === '/health') return res.end(JSON.stringify({ status: 'ok', pronto: true, modo: 'leve', idiomas: ['en', 'it'] }));
      if (req.url === '/assess') {
        ultimaChamada = { tipo: req.headers['content-type'], corpo: Buffer.concat(partes).toString('latin1') };
        return res.end(JSON.stringify({ nota: 77.3, notas: { total: 77.3 }, confiavel: true, motivos: [], palavras: [{ palavra: 'think', erro: true, sons: [{ esperado: 'θ', ouvido: 't' }] }], fonte: 'openpronounce' }));
      }
      res.statusCode = 404;
      res.end('{}');
    });
  });
  const portaFalso = await ouvir(falso);
  const app = criarApp({ db: abrirBanco(dir), senha: 'segredo', pronuncia: criarPronuncia(`http://127.0.0.1:${portaFalso}`), versao: '9.9.9' });
  servidor = createServer(app);
  base = `http://127.0.0.1:${await ouvir(servidor)}/api`;
});

after(() => {
  servidor?.close();
  falso?.close();
  rmSync(dir, { recursive: true, force: true });
});

const req = (caminho, init = {}) =>
  fetch(base + caminho, { ...init, headers: { ...(init.body && typeof init.body === 'string' ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers } });

test('status público, com o estado do serviço de pronúncia', async () => {
  const r = await req('/status');
  const j = await r.json();
  assert.equal(j.ok, true);
  assert.equal(j.versao, '9.9.9');
  assert.equal(j.authRequired, true);
  assert.equal(j.authed, false);
  assert.deepEqual(j.pronuncia, { configurado: true, disponivel: true, pronto: true, modo: 'leve', idiomas: ['en', 'it'], erro: null });
});

test('sem senha a API recusa; com a senha errada também', async () => {
  assert.equal((await req('/progresso')).status, 401);
  const r = await req('/login', { method: 'POST', body: JSON.stringify({ password: 'errada' }) });
  assert.equal(r.status, 401);
});

test('login devolve o token', async () => {
  const r = await req('/login', { method: 'POST', body: JSON.stringify({ password: 'segredo' }) });
  assert.equal(r.status, 200);
  token = (await r.json()).token;
  assert.equal(token.length, 64);
  assert.equal((await (await req('/status')).json()).authed, true);
});

test('progresso: grava, mescla e recusa formato inválido', async () => {
  const p = progressoVazio();
  p.licoes['m/l'] = { melhor: 0.8, at: 100 };
  let r = await req('/progresso', { method: 'PUT', body: JSON.stringify(p) });
  assert.equal(r.status, 200);
  const outro = progressoVazio();
  outro.licoes['m/l2'] = { melhor: 1, at: 200 };
  r = await req('/progresso', { method: 'PUT', body: JSON.stringify(outro) });
  const j = await r.json();
  assert.deepEqual(Object.keys(j.licoes).sort(), ['m/l', 'm/l2']);
  assert.equal((await req('/progresso', { method: 'PUT', body: JSON.stringify({ v: 99 }) })).status, 400);
});

test('pacotes: valida, guarda, lista, baixa e apaga com lápide', async () => {
  const id = EXEMPLO_PACOTE.id;
  let r = await req(`/pacotes/${id}`, { method: 'PUT', body: JSON.stringify({ pacote: { ...EXEMPLO_PACOTE, modulos: [] }, importadoEm: 5 }) });
  assert.equal(r.status, 400);
  assert.ok((await r.json()).erros.length > 0);
  r = await req(`/pacotes/outro-id`, { method: 'PUT', body: JSON.stringify({ pacote: EXEMPLO_PACOTE, importadoEm: 5 }) });
  assert.equal(r.status, 400, 'id do endereço precisa bater com o do pacote');
  r = await req(`/pacotes/${id}`, { method: 'PUT', body: JSON.stringify({ pacote: EXEMPLO_PACOTE, importadoEm: 1234 }) });
  assert.equal(r.status, 200);
  const primeiro = await r.json();
  assert.ok(primeiro.at > 0, 'devolve o "at" do servidor');
  const indice = await (await req('/pacotes')).json();
  assert.equal(indice.length, 1);
  assert.equal(indice[0].importadoEm, 1234);
  assert.equal(indice[0].removidoEm, null);
  assert.equal(indice[0].at, primeiro.at);
  const baixado = await (await req(`/pacotes/${id}`)).json();
  assert.equal(baixado.pacote.titulo, EXEMPLO_PACOTE.titulo);
  // reimportar com o mesmo id substitui o conteúdo e avança o "at" (os outros aparelhos baixam de novo)
  await new Promise((ok) => setTimeout(ok, 5));
  r = await req(`/pacotes/${id}`, { method: 'PUT', body: JSON.stringify({ pacote: { ...EXEMPLO_PACOTE, titulo: 'Revisado' }, importadoEm: 2000 }) });
  const segundo = await r.json();
  assert.ok(segundo.at > primeiro.at);
  const revisado = await (await req(`/pacotes/${id}`)).json();
  assert.equal(revisado.pacote.titulo, 'Revisado');
  assert.equal(revisado.importadoEm, 2000);
  assert.equal(revisado.at, segundo.at);
  assert.equal((await req(`/pacotes/${id}`, { method: 'DELETE' })).status, 200);
  assert.equal((await req(`/pacotes/${id}`)).status, 404);
  const depois = await (await req('/pacotes')).json();
  assert.ok(depois[0].removidoEm > 0, 'fica a lápide para os outros aparelhos');
});

test('pronúncia: repassa o áudio ao OpenPronounce com a frase e o idioma', async () => {
  const audio = Buffer.alloc(4000, 7);
  const r = await req(`/pronuncia?idioma=en&texto=${encodeURIComponent('I think so')}`, { method: 'POST', body: audio, headers: { 'Content-Type': 'audio/webm;codecs=opus' } });
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.nota, 77.3);
  assert.match(ultimaChamada.tipo, /multipart\/form-data/);
  assert.match(ultimaChamada.corpo, /name="text"\r\n\r\nI think so/);
  assert.match(ultimaChamada.corpo, /name="lang"\r\n\r\nen/);
  assert.match(ultimaChamada.corpo, /filename="gravacao\.webm"/);
});

test('pronúncia: valida idioma, frase e tamanho da gravação', async () => {
  const audio = Buffer.alloc(4000, 1);
  const tipo = { 'Content-Type': 'audio/webm' };
  assert.equal((await req('/pronuncia?idioma=fr&texto=ok', { method: 'POST', body: audio, headers: tipo })).status, 400);
  assert.equal((await req('/pronuncia?idioma=en&texto=', { method: 'POST', body: audio, headers: tipo })).status, 400);
  assert.equal((await req('/pronuncia?idioma=en&texto=hi', { method: 'POST', body: Buffer.alloc(10), headers: tipo })).status, 400);
});

test('pronúncia: serviço fora do ar vira 503 com mensagem', async () => {
  const app = criarApp({ db: abrirBanco(join(dir, 'b')), senha: '', pronuncia: criarPronuncia('http://127.0.0.1:9') });
  const srv = createServer(app);
  const porta = await ouvir(srv);
  try {
    const st = await (await fetch(`http://127.0.0.1:${porta}/api/status`)).json();
    assert.equal(st.pronuncia.disponivel, false);
    const r = await fetch(`http://127.0.0.1:${porta}/api/pronuncia?idioma=it&texto=ciao`, { method: 'POST', body: Buffer.alloc(4000), headers: { 'Content-Type': 'audio/mp4' } });
    assert.equal(r.status, 503);
    assert.match((await r.json()).error, /fora do ar/);
  } finally {
    srv.close();
  }
});
