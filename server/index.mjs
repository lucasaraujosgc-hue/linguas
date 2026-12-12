// Servidor da Academia de Línguas: serve o PWA (pasta dist) e a API.
//   PORT           porta HTTP (padrão 8080)
//   HOST           endereço (padrão 0.0.0.0; atrás de um proxy na própria VPS use 127.0.0.1)
//   APP_PASSWORD   senha que protege o progresso e a API (recomendado na VPS)
//   DATA_DIR       onde fica o banco SQLite (padrão ./data)
//   PRONUNCIA_URL  endereço do serviço de pronúncia (OpenPronounce), ex.: http://pronuncia:8000
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirBanco } from './db.mjs';
import { criarApp } from './app.mjs';
import { criarPronuncia } from './pronuncia.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
const SENHA = process.env.APP_PASSWORD || '';
const DATA_DIR = process.env.DATA_DIR || join(process.cwd(), 'data');
const VERSAO = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;

const app = criarApp({
  db: abrirBanco(DATA_DIR),
  senha: SENHA,
  pronuncia: criarPronuncia(process.env.PRONUNCIA_URL),
  versao: VERSAO,
  dist: join(ROOT, 'dist'),
});

app.listen(PORT, HOST, () => {
  console.log(`Academia de Línguas v${VERSAO} em http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  console.log(SENHA ? 'Senha ativada (APP_PASSWORD).' : 'ATENÇÃO: sem senha (defina APP_PASSWORD para proteger a API).');
  console.log(process.env.PRONUNCIA_URL ? `Pronúncia: ${process.env.PRONUNCIA_URL}` : 'Pronúncia: não configurada (PRONUNCIA_URL vazio); o app usa o reconhecimento de voz do navegador.');
});
