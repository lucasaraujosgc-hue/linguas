// Divide um texto em palavras que podem ser tocadas para ouvir a pronúncia.
// Em textos que podem estar em português (enunciados, respostas), só as palavras do idioma estudado ficam tocáveis:
// um palpite simples por palavras e acentos típicos de cada língua, que também olha separado os trechos entre aspas
// ("Como você responde a 'How are you?'" deixa tocável só o trecho em inglês).
import type { Idioma } from '../../shared/pacote.mjs';

const lista = (s: string) => new Set(s.split(/\s+/).filter(Boolean));

// palavras que só aparecem (ou quase só) em cada língua; as ambíguas (a, e, o, as, da, no, se, me, quando…) ficam de fora
const PT = lista(`
  você voce vocês voces não nao é está estão estou são sou somos foi ser estar ter tem têm tinha tenho
  de do dos das que os um uma umas uns para pra com como qual quais quem onde porque por isso isto
  essa esse esta este eu ele ela eles elas nós mas ou na nas ao aos à às muito muita muitos também já
  meu minha meus minhas seu sua seus suas nosso nossa em pelo pela sobre até sem mais menos hoje ontem amanhã
  bom boa dia noite tarde obrigado obrigada olá tudo bem prazer gosto quero vou ver ir aqui ali lá então depois
  antes agora sim pode posso faz fazer fiz disse dizer vez coisa gente
  frase palavra palavras resposta opção escolha complete traduza ouça leia escreva certo certa errado errada
  correta significa
`);
const EN = lista(`
  the is are am was were be been being i you he she it we they him her us them my your his its our their
  this that these those what where when why how who which there here have has had does did not yes to of and
  in on at for with from by about but or if so than then just can could will would should must may might
  shall don't doesn't didn't isn't aren't wasn't weren't i'm you're he's she's it's we're they're i've
  can't won't let's
`);
const IT = lista(`
  il lo la gli le un uno una è sono sei siamo siete ho hai ha abbiamo avete hanno che di del della dello dei
  degli delle non per con mi ti ci vi io tu lui lei noi voi loro questo questa quello quella molto anche come
  dove perché cosa chi ciao grazie buongiorno buonasera prego sì si ma al allo alla ai agli alle nel nella nei
  negli dal dalla dai su sul sulla tra fra più oggi ieri domani mai c'è
`);

const RE_PALAVRA = /[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*(?:-[\p{L}\p{M}\p{N}]+)*/gu;

/** Palpite: o trecho está no idioma estudado (e não em português)? Empate conta como idioma estudado. */
export function pareceIdioma(trecho: string, idioma: Idioma): boolean {
  const palavras = (trecho.toLowerCase().replace(/’/g, "'").match(RE_PALAVRA) ?? []) as string[];
  if (!palavras.length) return false;
  const alvo = idioma === 'en' ? EN : IT;
  let pt = 0;
  let al = 0;
  for (const w of palavras) {
    if (PT.has(w)) pt++;
    if (alvo.has(w)) al++;
  }
  pt += 2 * (trecho.match(/[ãõçâêôáíú]/gi)?.length ?? 0);
  if (idioma === 'it') al += trecho.match(/[èìòù]|\p{L}à\b/giu)?.length ?? 0;
  return al >= pt;
}

export interface Pedaco {
  texto: string;
  /** palavra do idioma estudado: pode ser tocada para ouvir */
  palavra: boolean;
}

function quebrar(trecho: string, tocavel: boolean, saida: Pedaco[]) {
  let ultimo = 0;
  for (const m of trecho.matchAll(RE_PALAVRA)) {
    const i = m.index ?? 0;
    if (i > ultimo) saida.push({ texto: trecho.slice(ultimo, i), palavra: false });
    saida.push({ texto: m[0], palavra: tocavel });
    ultimo = i + m[0].length;
  }
  if (ultimo < trecho.length) saida.push({ texto: trecho.slice(ultimo), palavra: false });
}

// aspas duplas, angulares ou tipográficas; aspas simples só quando não estão dentro de uma palavra (I'm, l'amico)
const RE_ASPAS = /(["“«])([^"”»]+?)(["”»])|(?<![\p{L}\p{N}])(['‘])(.+?)(['’])(?![\p{L}\p{N}])/gu;

/**
 * Divide o texto em pedaços. Com `detectar`, decide por trecho se ele está no idioma estudado;
 * sem `detectar`, todas as palavras ficam tocáveis (texto que já se sabe estar no idioma estudado).
 */
export function pedacos(texto: string, idioma: Idioma, detectar = false): Pedaco[] {
  const saida: Pedaco[] = [];
  if (!detectar) {
    quebrar(texto, true, saida);
    return saida;
  }
  // o que está fora das aspas é julgado junto; cada trecho entre aspas, separado
  const fora = texto.replace(RE_ASPAS, ' ');
  const foraNoIdioma = pareceIdioma(fora, idioma);
  let ultimo = 0;
  for (const m of texto.matchAll(RE_ASPAS)) {
    const i = m.index ?? 0;
    if (i > ultimo) quebrar(texto.slice(ultimo, i), foraNoIdioma, saida);
    const abre = m[1] ?? m[4];
    const meio = m[2] ?? m[5];
    const fecha = m[3] ?? m[6];
    saida.push({ texto: abre, palavra: false });
    quebrar(meio, pareceIdioma(meio, idioma), saida);
    saida.push({ texto: fecha, palavra: false });
    ultimo = i + m[0].length;
  }
  if (ultimo < texto.length) quebrar(texto.slice(ultimo), foraNoIdioma, saida);
  return saida;
}
