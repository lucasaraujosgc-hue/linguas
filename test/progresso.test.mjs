// Mescla do progresso entre aparelhos (shared/progresso.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mesclarProgresso, normalizarProgresso, progressoVazio, MAX_HISTORICO } from '../shared/progresso.mjs';

test('em cada registro vence o mais recente', () => {
  const a = progressoVazio();
  const b = progressoVazio();
  a.licoes['m/l1'] = { melhor: 0.5, at: 100 };
  b.licoes['m/l1'] = { melhor: 0.9, at: 200 };
  a.licoes['m/l2'] = { melhor: 1, at: 50 };
  a.ajustes = { ...a.ajustes, nome: 'Velho', at: 10 };
  b.ajustes = { ...b.ajustes, nome: 'Novo', at: 20 };
  const m = mesclarProgresso(a, b);
  assert.equal(m.licoes['m/l1'].melhor, 0.9);
  assert.equal(m.licoes['m/l2'].melhor, 1);
  assert.equal(m.ajustes.nome, 'Novo');
});

test('históricos são unidos e aparados aos mais recentes', () => {
  const a = progressoVazio();
  const b = progressoVazio();
  for (let i = 0; i < MAX_HISTORICO.pronuncias; i++) a.pronuncias[`a${i}`] = { id: `a${i}`, em: i, at: i };
  b.pronuncias.novo = { id: 'novo', em: 10_000, at: 10_000 };
  const m = mesclarProgresso(a, b);
  assert.equal(Object.keys(m.pronuncias).length, MAX_HISTORICO.pronuncias);
  assert.ok(m.pronuncias.novo);
  assert.ok(!m.pronuncias.a0, 'o mais antigo sai');
});

test('normaliza entradas incompletas ou inválidas', () => {
  const n = normalizarProgresso({ v: 1, licoes: null, ajustes: { idiomaAtivo: 'it' } });
  assert.deepEqual(n.licoes, {});
  assert.equal(n.ajustes.idiomaAtivo, 'it');
  assert.equal(n.ajustes.velocidade, 0.95);
  assert.deepEqual(normalizarProgresso('lixo'), progressoVazio());
});
