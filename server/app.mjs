// A aplicação Express: API + arquivos do PWA. Separada do index.mjs para poder ser testada.
import express from 'express';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { kvGet, kvSet } from './db.mjs';
import { criarPacotes } from './pacotes.mjs';
import { mesclarProgresso, progressoValido } from '../shared/progresso.mjs';
import { IDIOMAS } from '../shared/pacote.mjs';

const ID_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;

/**
 * @param {object} o
 * @param {import('node:sqlite').DatabaseSync} o.db
 * @param {string} [o.senha]     APP_PASSWORD ('' = sem senha)
 * @param {ReturnType<import('./pronuncia.mjs').criarPronuncia>} o.pronuncia
 * @param {string} [o.versao]
 * @param {string} [o.dist]      pasta do PWA compilado
 */
export function criarApp({ db, senha = '', pronuncia, versao = '0.0.0', dist }) {
  // token = sha256(senha + sal); o sal é gerado uma vez e guardado no banco
  let sal = kvGet(db, 'auth.sal');
  if (!sal) {
    sal = randomBytes(16).toString('hex');
    kvSet(db, 'auth.sal', sal);
  }
  const TOKEN = senha ? createHash('sha256').update(`${senha}:${sal}`).digest('hex') : '';
  const pacotes = criarPacotes(db);

  function autenticado(req) {
    if (!senha) return true;
    const h = req.get('authorization') ?? '';
    const t = h.startsWith('Bearer ') ? h.slice(7) : '';
    if (t.length !== TOKEN.length) return false;
    return timingSafeEqual(Buffer.from(t), Buffer.from(TOKEN));
  }
  function exigirLogin(req, res, next) {
    if (autenticado(req)) return next();
    res.status(401).json({ error: 'Senha necessária' });
  }

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback, uniquelocal');

  const api = express.Router();
  api.use(express.json({ limit: '8mb' }));

  api.get('/status', async (req, res) => {
    res.json({
      ok: true,
      versao,
      authRequired: !!senha,
      authed: autenticado(req),
      pronuncia: await pronuncia.status(),
    });
  });

  const tentativas = new Map();
  api.post('/login', (req, res) => {
    if (!senha) return res.json({ token: '' });
    const ip = req.ip ?? 'x';
    const a = tentativas.get(ip) ?? { n: 0, t: Date.now() };
    if (Date.now() - a.t > 15 * 60 * 1000) Object.assign(a, { n: 0, t: Date.now() });
    if (a.n >= 10) return res.status(429).json({ error: 'Muitas tentativas. Aguarde 15 minutos.' });
    const dada = typeof req.body?.password === 'string' ? req.body.password : '';
    const hash = (s) => createHash('sha256').update(s).digest();
    const ok = timingSafeEqual(hash(dada), hash(senha));
    if (!ok) {
      a.n++;
      tentativas.set(ip, a);
      return res.status(401).json({ error: 'Senha incorreta' });
    }
    tentativas.delete(ip);
    res.json({ token: TOKEN });
  });

  // ---------- progresso ----------
  api.get('/progresso', exigirLogin, (_req, res) => {
    res.json(kvGet(db, 'progresso', null) ?? {});
  });
  api.put('/progresso', exigirLogin, (req, res) => {
    if (!progressoValido(req.body)) return res.status(400).json({ error: 'Progresso inválido' });
    const mesclado = mesclarProgresso(kvGet(db, 'progresso', null), req.body);
    kvSet(db, 'progresso', mesclado);
    res.json(mesclado);
  });

  // ---------- pacotes de módulos ----------
  api.get('/pacotes', exigirLogin, (_req, res) => {
    res.json(pacotes.indice());
  });
  api.get('/pacotes/:id', exigirLogin, (req, res) => {
    const p = pacotes.obter(req.params.id);
    if (!p) return res.status(404).json({ error: 'Pacote não encontrado' });
    res.json(p);
  });
  api.put('/pacotes/:id', exigirLogin, (req, res) => {
    if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'Id inválido' });
    const r = pacotes.salvar(req.params.id, req.body?.pacote, Number(req.body?.importadoEm));
    if (!r.ok) return res.status(400).json({ error: 'Pacote inválido', erros: r.erros });
    res.json({ ok: true, avisos: r.avisos, at: r.at });
  });
  api.delete('/pacotes/:id', exigirLogin, (req, res) => {
    pacotes.remover(req.params.id);
    res.json({ ok: true });
  });

  // ---------- pronúncia (OpenPronounce) ----------
  api.get('/pronuncia/status', exigirLogin, async (_req, res) => {
    res.json(await pronuncia.status());
  });
  api.post(
    '/pronuncia',
    exigirLogin,
    express.raw({ type: ['audio/*', 'video/webm', 'application/octet-stream'], limit: '8mb' }),
    async (req, res) => {
      const idioma = String(req.query.idioma ?? '');
      const texto = String(req.query.texto ?? '').trim();
      if (!IDIOMAS.includes(idioma)) return res.status(400).json({ error: 'Idioma inválido (use en ou it)' });
      if (!texto || texto.length > 300) return res.status(400).json({ error: 'Informe a frase esperada (até 300 caracteres)' });
      if (!Buffer.isBuffer(req.body) || req.body.length < 1000) return res.status(400).json({ error: 'Gravação vazia ou curta demais' });
      try {
        const r = await pronuncia.avaliar({ audio: req.body, tipo: req.get('content-type'), texto, idioma });
        res.json(r);
      } catch (e) {
        res.status(e.status ?? 500).json({ error: e.message || 'Erro ao avaliar a pronúncia' });
      }
    },
  );

  api.use((_req, res) => res.status(404).json({ error: 'Rota não encontrada' }));
  // erros de corpo (JSON malformado, arquivo grande demais)
  api.use((err, _req, res, _next) => {
    const st = err.status ?? err.statusCode ?? 500;
    res.status(st).json({ error: st === 413 ? 'Arquivo grande demais' : st === 400 ? 'Requisição inválida' : 'Erro interno' });
  });
  app.use('/api', api);

  // ---------- PWA ----------
  if (dist && existsSync(join(dist, 'index.html'))) {
    app.use(
      express.static(dist, {
        index: 'index.html',
        setHeaders(res, path) {
          if (path.endsWith('sw.js') || path.endsWith('index.html') || path.endsWith('.webmanifest')) res.setHeader('Cache-Control', 'no-cache');
          else if (path.includes(join('dist', 'assets'))) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          else res.setHeader('Cache-Control', 'public, max-age=86400');
        },
      }),
    );
    app.use((_req, res) => res.sendFile(join(dist, 'index.html')));
  } else {
    app.use((_req, res) => res.status(404).send('Pasta dist/ não encontrada. Rode "npm run build" antes de "npm start".'));
  }

  return app;
}
