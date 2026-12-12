// Validação dos pacotes de módulos (shared/pacote.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validarPacote } from '../shared/pacote.mjs';
import { EXEMPLO_PACOTE } from '../shared/esquema.mjs';

const exemploEn = JSON.parse(readFileSync(new URL('../docs/exemplos/pacote-exemplo-en.json', import.meta.url), 'utf8'));
const copia = (x) => structuredClone(x);

test('os pacotes de exemplo são válidos', () => {
  for (const p of [EXEMPLO_PACOTE, exemploEn]) {
    const v = validarPacote(p);
    assert.equal(v.ok, true, v.erros.join('\n'));
    assert.equal(v.erros.length, 0);
  }
});

test('aceita o JSON como texto e preenche a habilidade padrão', () => {
  const v = validarPacote(JSON.stringify(EXEMPLO_PACOTE));
  assert.equal(v.ok, true);
  const ex = v.pacote.modulos[0].licoes[0].exercicios;
  assert.equal(ex[0].habilidade, 'vocabulario');
  assert.equal(ex[2].habilidade, 'pronuncia');
});

test('JSON quebrado e arquivo de resultados têm mensagens claras', () => {
  assert.match(validarPacote('{ isto não é json').erros[0], /não é um JSON válido/);
  assert.match(validarPacote({ formato: 'linguas.resultados' }).erros[0], /RESULTADOS/);
});

test('versão mais nova pede atualização do app', () => {
  const p = copia(EXEMPLO_PACOTE);
  p.versao = 2;
  assert.ok(validarPacote(p).erros.some((e) => e.includes('Atualize o app')));
});

test('aponta o caminho exato de cada erro', () => {
  const p = copia(EXEMPLO_PACOTE);
  p.modulos[0].licoes[0].exercicios[1].correta = 7;
  p.modulos[0].licoes[0].exercicios.push({ id: 'ap1', tipo: 'lacuna', frase: 'Sem lacuna aqui', respostas: [] });
  p.modulos[0].idioma = 'it';
  const v = validarPacote(p);
  assert.equal(v.ok, false);
  const tudo = v.erros.join('\n');
  assert.match(tudo, /exercicios\[1\]\.correta: índice 7 fora das opções/);
  assert.match(tudo, /exercicios\[3\]\.id: id "ap1" repetido/);
  assert.match(tudo, /exercicios\[3\]\.frase: precisa ter exatamente uma lacuna/);
  assert.match(tudo, /exercicios\[3\]\.respostas: precisa de pelo menos 1/);
  assert.match(tudo, /modulos\[0\]\.idioma: o módulo é "it", mas o pacote é "en"/);
});

test('rejeita tipos, níveis e ids inválidos', () => {
  const p = copia(EXEMPLO_PACOTE);
  p.id = 'Pacote Com Espaço';
  p.modulos[0].nivel = 'B3';
  p.modulos[0].licoes[0].exercicios[0].tipo = 'quiz';
  const t = validarPacote(p).erros.join('\n');
  assert.match(t, /pacote\.id/);
  assert.match(t, /nivel: use um nível do QECR/);
  assert.match(t, /tipo inválido "quiz"/);
});

test('opções repetidas e respostas vazias são erro; campos desconhecidos são só aviso', () => {
  const p = copia(EXEMPLO_PACOTE);
  p.modulos[0].licoes[0].exercicios[1].opcoes = ['are', 'Are', 'am'];
  p.modulos[0].licoes[0].exercicios[1].corBonita = 'azul';
  const v = validarPacote(p);
  assert.ok(v.erros.some((e) => e.includes('opção repetida')));
  assert.ok(v.avisos.some((a) => a.includes('"corBonita" desconhecido')));
});

test('frase de pronúncia longa gera aviso, não erro', () => {
  const p = copia(EXEMPLO_PACOTE);
  p.modulos[0].licoes[0].exercicios[2].texto = 'one two three four five six seven eight nine ten eleven twelve thirteen';
  const v = validarPacote(p);
  assert.equal(v.ok, true);
  assert.ok(v.avisos.some((a) => a.includes('OpenPronounce')));
});

test('avaliação: nota de 0 a 10 e nível válido', () => {
  const p = copia(EXEMPLO_PACOTE);
  p.avaliacao = { resumo: 'ok', nivelEstimado: 'Z9', modulos: [{ id: 'x', nota: 12, comentario: 'bom' }] };
  const t = validarPacote(p).erros.join('\n');
  assert.match(t, /nivelEstimado/);
  assert.match(t, /nota: deve ser um número de 0 a 10/);
});
