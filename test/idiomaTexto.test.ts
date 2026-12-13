import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pareceIdioma, pedacos } from '../src/lib/idiomaTexto';

const tocaveis = (texto: string, idioma: 'en' | 'it', detectar = true) =>
  pedacos(texto, idioma, detectar)
    .filter((p) => p.palavra)
    .map((p) => p.texto);

test('frases no idioma estudado: todas as palavras ficam tocáveis', () => {
  assert.deepEqual(tocaveis('Last night I ___ TV for two hours.', 'en'), ['Last', 'night', 'I', 'TV', 'for', 'two', 'hours']);
  assert.deepEqual(tocaveis("I'm from Brazil, and Kate's brother doesn't work.", 'en'), ["I'm", 'from', 'Brazil', 'and', "Kate's", 'brother', "doesn't", 'work']);
  assert.deepEqual(tocaveis("Ieri siamo andati al mercato con l'amico di Marco.", 'it'), ['Ieri', 'siamo', 'andati', 'al', 'mercato', 'con', "l'amico", 'di', 'Marco']);
  assert.deepEqual(tocaveis('watched', 'en'), ['watched']);
});

test('português não fica tocável', () => {
  assert.equal(pareceIdioma('De onde Kate é?', 'en'), false);
  assert.equal(pareceIdioma('Do Canadá', 'en'), false);
  assert.equal(pareceIdioma('Eu sou do Brasil.', 'en'), false);
  assert.equal(pareceIdioma('Prazer em conhecer você.', 'it'), false);
  assert.deepEqual(tocaveis('Onde Ana mora?', 'en'), []);
});

test('trechos entre aspas são julgados separados', () => {
  assert.deepEqual(tocaveis("Como você responde a 'How are you?'", 'en'), ['How', 'are', 'you']);
  assert.deepEqual(tocaveis('Como se diz "good morning" em inglês?', 'en'), ['good', 'morning']);
  assert.deepEqual(tocaveis("Come si dice 'obrigado' in italiano?", 'it'), ['Come', 'si', 'dice', 'in', 'italiano']);
});

test('sem detectar, o texto vem inteiro e na ordem', () => {
  const p = pedacos('Nice to meet you, Kate!', 'en');
  assert.equal(p.map((x) => x.texto).join(''), 'Nice to meet you, Kate!');
  assert.deepEqual(
    p.filter((x) => x.palavra).map((x) => x.texto),
    ['Nice', 'to', 'meet', 'you', 'Kate'],
  );
});
