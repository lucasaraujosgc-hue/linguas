// Exportação dos resultados (src/lib/exportar.ts): o arquivo tem que se explicar sozinho.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { progressoVazio } from '../shared/progresso.mjs';
import type { Progresso } from '../shared/progresso.mjs';

// o app usa localStorage; no Node, um substituto em memória basta
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
  key: (i: number) => [...mem.keys()][i] ?? null,
  get length() {
    return mem.size;
  },
} as Storage;

const { gerarExportacao } = await import('../src/lib/exportar');
const { validarPacote } = await import('../shared/pacote.mjs');

function progressoDeExemplo(): Progresso {
  const p = progressoVazio();
  p.ajustes.nome = 'Lucas';
  p.licoes['base-en-a1-primeiros-passos/cumprimentos'] = {
    idioma: 'en',
    moduloId: 'base-en-a1-primeiros-passos',
    licaoId: 'cumprimentos',
    melhor: 0.82,
    ultima: 0.75,
    tentativas: 2,
    concluida: true,
    porHabilidade: { gramatica: { acertos: 2, total: 3 }, escuta: { acertos: 1, total: 1 } },
    erros: [{ exercicioId: 'lacuna-meet', tipo: 'lacuna', habilidade: 'gramatica', pergunta: 'Nice to ___ you.', resposta: 'see', esperado: 'meet' }],
    duracaoSeg: 600,
    primeiraEm: 1,
    at: 2,
  };
  const pal = (palavra: string, esperado: string, ouvido: string) => ({ palavra, erro: true, esperado, ouvido, sons: [{ esperado: 'θ', ouvido: 't' }] });
  p.pronuncias.a = { id: 'a', idioma: 'en', texto: 'I think so', nota: 64, confiavel: true, motivos: [], palavras: [pal('think', 'θɪŋk', 'tɪŋk')], fonte: 'openpronounce', ref: 'laboratorio', em: 10, at: 10 };
  p.pronuncias.b = { id: 'b', idioma: 'en', texto: 'Thursday', nota: 58, confiavel: true, motivos: [], palavras: [pal('Thursday', 'θɜːzdeɪ', 'tɜːzdeɪ')], fonte: 'openpronounce', ref: 'laboratorio', em: 20, at: 20 };
  p.pronuncias.c = { id: 'c', idioma: 'it', texto: 'Ciao', nota: 30, confiavel: false, motivos: ['volume muito baixo'], palavras: [], fonte: 'openpronounce', ref: 'laboratorio', em: 30, at: 30 };
  p.escritas.e = { id: 'e', idioma: 'en', ref: 'x', proposta: 'Apresente-se', texto: 'My name are Lucas.', em: 40, at: 40 };
  p.dias['2026-12-12'] = { xp: 20, minutos: 12.4, exercicios: 10, licoes: 1, revisoes: 3, revisoesCertas: 2, at: 1 };
  return p;
}

test('traz as instruções, o esquema e um exemplo válido para quem avalia', () => {
  const x = gerarExportacao(progressoDeExemplo(), new Date('2026-12-12T20:00:00Z'));
  assert.equal(x.formato, 'linguas.resultados');
  assert.equal(x.exportadoEm, '2026-12-12T20:00:00.000Z');
  assert.match(x.paraOAvaliador.instrucoes, /PACOTE NOVO por idioma/);
  assert.equal((x.paraOAvaliador.formatoDoPacote as { properties: { formato: { const: string } } }).properties.formato.const, 'linguas.pacote');
  assert.equal(validarPacote(x.paraOAvaliador.exemploDePacote).ok, true);
  assert.equal(x.aluno.nome, 'Lucas');
});

test('resume módulos, erros, habilidades, pronúncia e escrita por idioma', () => {
  const x = gerarExportacao(progressoDeExemplo());
  const en = x.idiomas.en;
  const mod = en.modulos.find((m) => m.id === 'base-en-a1-primeiros-passos') as { status: string; licoes: { id: string; melhor?: number; erros?: unknown[] }[] };
  assert.equal(mod.status, 'em-andamento');
  const licao = mod.licoes.find((l) => l.id === 'cumprimentos')!;
  assert.equal(licao.melhor, 82);
  assert.equal(licao.erros!.length, 1);
  assert.deepEqual(en.habilidades.gramatica, { acertos: 2, total: 3, pct: 67 });
  assert.equal(en.pronuncia.tentativas, 2);
  assert.equal(en.pronuncia.media, 61);
  // exemplos: das gravações mais recentes para as mais antigas
  assert.deepEqual(en.pronuncia.sonsProblematicos[0], { esperado: 'θ', ouvido: 't', vezes: 2, exemplos: ['Thursday', 'think'] });
  assert.equal(en.escrita[0].texto, 'My name are Lucas.');
  // a gravação ruim do italiano não entra na média
  assert.equal(x.idiomas.it.pronuncia.media, null);
  assert.equal(x.atividade.minutosTotais, 12);
});

test('o arquivo vira JSON e volta igual', () => {
  const x = gerarExportacao(progressoDeExemplo());
  assert.deepEqual(JSON.parse(JSON.stringify(x)), x);
});
