// Correção das respostas digitadas (src/lib/normalizar.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { corrigirDitado, corrigirTexto, normalizar, semelhanca } from '../src/lib/normalizar';

test('ignora maiúsculas, pontuação e espaços', () => {
  assert.equal(normalizar('  Hello,   WORLD!! ', 'en'), 'hello world');
  assert.equal(corrigirTexto('nice to meet you', ['Nice to meet you.'], 'en').veredito, 'certo');
});

test('contrações do inglês valem igual à forma longa', () => {
  assert.equal(corrigirTexto("I'm from Brazil", ['I am from Brazil.'], 'en').veredito, 'certo');
  assert.equal(corrigirTexto('They do not like it', ["They don't like it."], 'en').veredito, 'certo');
  assert.equal(corrigirTexto("She's been there", ['She has been there.'], 'en').veredito, 'certo');
  assert.equal(corrigirTexto("It's cold", ['It is cold.'], 'en').veredito, 'certo');
  assert.equal(corrigirTexto('I cant go', ['I cannot go.'], 'en').veredito, 'errado', 'sem apóstrofo não é contração');
});

test('acentos faltando: quase certo, com aviso', () => {
  const c = corrigirTexto('perche', ['perché'], 'it', { tolerante: false });
  assert.equal(c.veredito, 'quase');
  assert.equal(c.nota, 0.75);
  assert.match(c.aviso ?? '', /acentos/);
});

test('apóstrofo do italiano, com ou sem espaço', () => {
  assert.equal(corrigirTexto("l' ho", ["l'ho"], 'it', { tolerante: false }).veredito, 'certo');
  assert.equal(corrigirTexto('l’ho', ["l'ho"], 'it', { tolerante: false }).veredito, 'certo');
});

test('lacuna não aceita forma parecida (walk ≠ walks)', () => {
  assert.equal(corrigirTexto('walk', ['walks'], 'en', { tolerante: false }).veredito, 'errado');
});

test('tradução aceita um erro de digitação numa palavra longa', () => {
  const c = corrigirTexto('They lived in Lodnon', ['They lived in London.'], 'en');
  assert.equal(c.veredito, 'quase');
  assert.equal(c.esperado, 'They lived in London.');
  assert.equal(corrigirTexto('They lived in Paris', ['They lived in London.'], 'en').veredito, 'errado');
});

test('mostra a resposta aceita mais parecida', () => {
  const c = corrigirTexto('Io sono brasilian', ['Sono brasiliano.', 'Io sono brasiliano.'], 'it', { tolerante: false });
  assert.equal(c.veredito, 'errado');
  assert.equal(c.esperado, 'Io sono brasiliano.');
});

test('ditado dá nota proporcional e marca o que faltou', () => {
  const c = corrigirDitado('we are happy today', 'We are very happy today.', 'en');
  assert.equal(c.veredito, 'quase');
  assert.equal(c.nota, 0.8);
  assert.deepEqual(
    c.diff.map((p) => p.estado),
    ['ok', 'ok', 'faltou', 'ok', 'ok'],
  );
  assert.equal(corrigirDitado('We are very happy today', 'We are very happy today.', 'en').veredito, 'certo');
});

test('semelhança para o reconhecimento de voz do navegador', () => {
  assert.equal(semelhanca('nice to meet you', 'Nice to meet you.', 'en'), 1);
  assert.ok(semelhanca('nice to eat you', 'Nice to meet you.', 'en') < 1);
  assert.equal(semelhanca('', 'Nice to meet you.', 'en'), 0);
});

test('português nas traduções para o português', () => {
  assert.equal(corrigirTexto('ele está cansado', ['Ele está cansado.'], 'pt').veredito, 'certo');
  assert.equal(corrigirTexto('ele esta cansado', ['Ele está cansado.'], 'pt').veredito, 'quase');
});
