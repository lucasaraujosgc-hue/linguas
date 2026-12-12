// Motor do teste de nivelamento (src/lib/nivelamento.ts) com os testes reais de inglês e italiano.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { RespostaNivelamento } from '../shared/progresso.mjs';
import { NIVELAMENTOS } from '../src/content';
import { calcularResultado, indiceParaNivel, iniciarTeste, passoAtual, pularSecao, responder, terminou, type EstadoTeste, type TesteNivelamento } from '../src/lib/nivelamento';

/** Responde o teste inteiro: `acerta(nivel)` decide se acerta os itens de cada nível. */
function simular(teste: TesteNivelamento, acerta: (nivel: string, secao: string) => boolean, pron = 72): EstadoTeste {
  let e = iniciarTeste(teste, 1000);
  for (let guarda = 0; guarda < 500 && !terminou(teste, e); guarda++) {
    const passo = passoAtual(teste, e)!;
    const { secao, item } = passo;
    const ok = acerta(item.nivel, secao.id);
    let r: RespostaNivelamento;
    if (secao.id === 'leitura' && item.ex.tipo === 'leitura') {
      const n = item.ex.perguntas.length;
      r = { secao: secao.id, itemId: item.id, nivel: item.nivel, acertos: ok ? n : 0, total: n, pergunta: 'p', resposta: 'r', correta: 'c', em: 1 };
    } else if (secao.id === 'pronuncia') {
      r = { secao: secao.id, itemId: item.id, nivel: item.nivel, acertos: 0.8, total: 1, nota: pron, confiavel: true, pergunta: 'frase', resposta: '', correta: 'openpronounce', em: 1 };
    } else if (secao.id === 'escrita') {
      r = { secao: secao.id, itemId: item.id, nivel: item.nivel, acertos: 0, total: 0, pergunta: 'proposta', resposta: 'My name is Lucas.', correta: '', em: 1 };
    } else {
      r = { secao: secao.id, itemId: item.id, nivel: item.nivel, acertos: ok ? 1 : 0, total: 1, pergunta: 'p', resposta: 'r', correta: 'c', em: 1 };
    }
    e = responder(teste, e, r);
  }
  return e;
}

const ordem = ['A1', 'A2', 'B1', 'B2', 'C1'];
const ate = (max: string) => (nivel: string) => ordem.indexOf(nivel) <= ordem.indexOf(max);

test('índice → nível, com folga de 0,2', () => {
  assert.equal(indiceParaNivel(0), 'A0');
  assert.equal(indiceParaNivel(0.79), 'A0');
  assert.equal(indiceParaNivel(0.8), 'A1');
  assert.equal(indiceParaNivel(1.8), 'A2');
  assert.equal(indiceParaNivel(2.79), 'A2');
  assert.equal(indiceParaNivel(3.0), 'B1');
  assert.equal(indiceParaNivel(5), 'C1');
});

for (const idioma of ['en', 'it'] as const) {
  const teste = NIVELAMENTOS[idioma];

  test(`${idioma}: quem acerta até B1 sai B1 e a seção para no bloco seguinte`, () => {
    const e = simular(teste, ate('B1'));
    const r = calcularResultado(teste, e, 5000);
    assert.equal(r.nivelGeral, 'B1');
    assert.equal(r.recomendacao, 'B1');
    assert.equal(r.secoes.gramatica.nivel, 'B1');
    assert.equal(r.secoes.gramatica.indice, 3);
    // respondeu A1, A2, B1 e B2 (onde errou tudo e parou): nada de C1
    assert.ok(!e.respostas.some((x) => x.secao === 'gramatica' && x.nivel === 'C1'));
    assert.ok(e.respostas.some((x) => x.secao === 'gramatica' && x.nivel === 'B2'));
    assert.equal(r.secoes.pronuncia.media, 72);
    assert.equal(r.secoes.escrita.textos.length, 2);
    assert.equal(r.concluidoEm, 5000);
  });

  test(`${idioma}: iniciante absoluto termina rápido e começa no A1`, () => {
    const e = simular(teste, () => false);
    const r = calcularResultado(teste, e);
    assert.equal(r.nivelGeral, 'A0');
    assert.equal(r.recomendacao, 'A1');
    const gram = e.respostas.filter((x) => x.secao === 'gramatica');
    assert.equal(gram.length, teste.secoes[0].itens.filter((i) => i.nivel === 'A1').length, 'só o bloco A1');
  });

  test(`${idioma}: quem acerta tudo chega ao C1`, () => {
    const r = calcularResultado(teste, simular(teste, () => true));
    assert.equal(r.nivelGeral, 'C1');
    assert.equal(r.indiceGeral, 5);
  });

  test(`${idioma}: seção pulada não entra na média`, () => {
    let e = iniciarTeste(teste);
    e = pularSecao(teste, e); // pula gramática
    assert.equal(passoAtual(teste, e)!.secao.id, 'escuta');
    const r = calcularResultado(teste, e);
    assert.equal(r.secoes.gramatica.pulada, true);
  });
}

test('aproveitamento parcial: 3 de 5 no B1 passa, 2 de 5 no B2 para', () => {
  const teste = NIVELAMENTOS.en;
  let contB1 = 0;
  let contB2 = 0;
  const e = simular(teste, (nivel, secao) => {
    if (secao !== 'gramatica') return ate('A2')(nivel);
    if (nivel === 'B1') return contB1++ < 3;
    if (nivel === 'B2') return contB2++ < 2;
    return ate('A2')(nivel);
  });
  const r = calcularResultado(teste, e);
  assert.equal(r.secoes.gramatica.indice, 3);
  assert.equal(r.secoes.gramatica.nivel, 'B1');
  assert.deepEqual(r.secoes.gramatica.porNivel.B2, { acertos: 2, total: 5 });
  assert.equal(r.secoes.gramatica.porNivel.C1, undefined);
});
