// Dicas para os sons que o OpenPronounce marca como trocados (pensadas para quem fala português).
import type { Idioma } from '../../shared/pacote.mjs';

const EN: [RegExp, string][] = [
  [/^θ/, 'Ponta da língua entre os dentes, soprando o ar e sem voz, como em "think". Não troque por "t", "f" ou "s".'],
  [/^ð/, 'Ponta da língua entre os dentes, com voz, como em "this" e "they". Não troque por "d".'],
  [/^h/, 'O "h" do inglês é só um sopro suave, como embaçar um vidro; não é o "r" carioca.'],
  [/^[ɹr]/, 'O "r" do inglês: curve levemente a língua para trás, sem encostar no céu da boca.'],
  [/^iː/, 'Vogal longa: estique o "i", como em "sheep" e "meet".'],
  [/^ɪ/, 'Vogal curta e relaxada, entre "i" e "ê", como em "ship" e "sit".'],
  [/^æ/, 'Abra bem a boca, entre "é" e "a", como em "cat" e "bad".'],
  [/^ʌ/, 'Um "a" curto e fechado, como em "cup" e "but".'],
  [/^ɑ/, 'Um "a" aberto e no fundo da boca, como em "father".'],
  [/^ʊ/, 'Um "u" curto e relaxado, como em "book" e "good".'],
  [/^uː/, 'Um "u" longo, com os lábios arredondados, como em "food".'],
  [/^ə/, 'Vogal neutra e fraca (schwa), quase engolida, como o "a" de "about".'],
  [/^ɜː?/, 'Vogal central de "bird" e "world": nem "é" nem "ô".'],
  [/^ŋ/, 'No "ng" final, a parte de trás da língua toca o céu da boca. Não pronuncie o "g" nem nasalize a vogal antes.'],
  [/^z/, 'Som sonoro, como um zumbido: "is", "was", "please".'],
  [/^[td]$/, 'Pronuncie a consoante final sem acrescentar "i" depois ("cat", e não "catchi"; "red", e não "redji").'],
  [/^w/, 'Arredonde os lábios como para dizer "u" antes da vogal ("we", "would").'],
  [/^v/, 'Dentes de cima encostados no lábio de baixo, com voz ("very"). Não troque por "b".'],
];

const IT: [RegExp, string][] = [
  [/^ʎ/, 'O "gli" soa como o "lh" de "melhor".'],
  [/^ɲ/, 'O "gn" soa como o "nh" de "manhã".'],
  [/^([bcdfgklmnprstvz]|tʃ|dʒ|ts|dz|ʃ)ː/, 'Consoante dupla: segure o som um instante a mais ("fatto", "bello", "caffè"). Em italiano isso muda o sentido da palavra.'],
  [/^[rɾ]/, 'O "r" italiano é vibrado com a ponta da língua, como em "caro" e "terra"; nunca o "r" carioca.'],
  [/^ʃ/, '"sc" antes de "e" ou "i" soa como o "ch" de "chá" ("scena", "conoscere").'],
  [/^tʃ/, '"c" antes de "e" ou "i" soa como "tch" ("ciao", "cena").'],
  [/^dʒ/, '"g" antes de "e" ou "i" soa como "dj" ("gelato", "giorno").'],
  [/^ts|^dz/, 'O "z" italiano soa como "ts" ou "dz" ("pizza", "zero").'],
  [/^ɛ|^ɔ/, 'Vogal aberta ("è", "però"): abra mais a boca.'],
  [/^[eo]$/, 'Vogal fechada e limpa, sem nasalizar antes de "m" ou "n" ("con", "sono").'],
  [/^k/, '"ch" antes de "e" ou "i" soa como "k" ("che", "chi").'],
  [/^ɡ|^g/, '"gh" antes de "e" ou "i" soa como "g" de "gato" ("spaghetti").'],
];

export function dicaSom(esperado: string, idioma: Idioma): string | null {
  const regras = idioma === 'en' ? EN : IT;
  for (const [re, dica] of regras) if (re.test(esperado)) return dica;
  return null;
}
