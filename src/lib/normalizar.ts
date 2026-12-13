// Correção das respostas digitadas: ignora maiúsculas, pontuação e contrações do inglês,
// avisa sobre acentos e aceita pequenos erros de digitação em frases mais longas.
import type { Idioma } from '../../shared/pacote.mjs';

export type Veredito = 'certo' | 'quase' | 'errado';
/** idioma do texto comparado ('pt' nas traduções para o português) */
export type IdiomaTexto = Idioma | 'pt';

export interface Correcao {
  veredito: Veredito;
  /** 0 a 1 */
  nota: number;
  /** a resposta aceita mais parecida com a do aluno */
  esperado: string;
  aviso?: string;
}

const CONTRACOES_EN: [RegExp, string][] = [
  [/\b(he|she|it|that|there|who|what)'s (been|got|gone|done|had)\b/g, '$1 has $2'],
  [/\b(i|you|he|she|it|we|they)'d (better|been|gone|had|done|seen|known)\b/g, '$1 had $2'],
  [/\b(i|you|he|she|it|we|they)'d\b/g, '$1 would'],
  [/\bi'm\b/g, 'i am'],
  [/\b(you|we|they)'re\b/g, '$1 are'],
  [/\b(he|she|it|that|there|what|where|who|how|here)'s\b/g, '$1 is'],
  [/\b(i|you|we|they|could|would|should|might|must)'ve\b/g, '$1 have'],
  [/\b(i|you|he|she|it|we|they|that|there)'ll\b/g, '$1 will'],
  [/\bcan't\b/g, 'cannot'],
  [/\bcan not\b/g, 'cannot'],
  [/\bwon't\b/g, 'will not'],
  [/\bshan't\b/g, 'shall not'],
  [/\b(is|are|was|were|do|does|did|has|have|had|could|would|should|must|need|might)n't\b/g, '$1 not'],
  [/\blet's\b/g, 'let us'],
  [/\bgonna\b/g, 'going to'],
  [/\bwanna\b/g, 'want to'],
];

export const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Forma comparável de um texto. */
export function normalizar(s: string, idioma: IdiomaTexto): string {
  let t = s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[“”«»"]/g, ' ')
    .replace(/[.,!?;:()¿¡…\[\]{}]/g, ' ')
    .replace(/[-–—/]/g, ' ')
    .replace(/'\s+/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
  if (idioma === 'en') for (const [re, sub] of CONTRACOES_EN) t = t.replace(re, sub);
  return t.replace(/\s+/g, ' ').trim();
}

export function levenshtein<T>(a: ArrayLike<T>, b: ArrayLike<T>): number {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

/** Distância com transposição (Damerau, versão OSA): "Lodnon" → "London" custa 1. */
export function damerau(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + custo);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[m][n];
}

/** Erro de digitação pequeno: mesma quantidade de palavras e no máximo uma letra trocada (ou duas invertidas) nas palavras longas. */
function quaseIgual(a: string, b: string) {
  const pa = a.split(' ');
  const pb = b.split(' ');
  if (pa.length !== pb.length || pa.length < 2) return false;
  let diferentes = 0;
  for (let i = 0; i < pa.length; i++) {
    if (pa[i] === pb[i]) continue;
    if (pb[i].length < 5 || damerau(pa[i], pb[i]) > 1) return false;
    diferentes++;
  }
  return diferentes > 0 && diferentes <= Math.max(1, Math.floor(pa.length / 4));
}

/**
 * Corrige uma resposta digitada contra a lista de respostas aceitas.
 * `tolerante`: aceita (como "quase") pequenos erros de digitação em frases de 2+ palavras.
 */
export function corrigirTexto(resposta: string, aceitas: string[], idioma: IdiomaTexto, { tolerante = true } = {}): Correcao {
  const r = normalizar(resposta, idioma);
  const lista = aceitas.map((a) => ({ original: a, norm: normalizar(a, idioma) }));
  if (!r) return { veredito: 'errado', nota: 0, esperado: aceitas[0] ?? '' };
  const exata = lista.find((a) => a.norm === r);
  if (exata) return { veredito: 'certo', nota: 1, esperado: exata.original };
  const acento = lista.find((a) => semAcento(a.norm) === semAcento(r));
  if (acento) return { veredito: 'quase', nota: 0.75, esperado: acento.original, aviso: `Atenção aos acentos: ${acento.original}` };
  if (tolerante) {
    const digit = lista.find((a) => quaseIgual(semAcento(r), semAcento(a.norm)));
    if (digit) return { veredito: 'quase', nota: 0.75, esperado: digit.original, aviso: 'Um errinho de digitação. Confira a grafia abaixo.' };
  }
  // a mais parecida, para mostrar na correção
  let melhor = lista[0];
  let dist = Infinity;
  for (const a of lista) {
    const d = levenshtein(r, a.norm);
    if (d < dist) {
      dist = d;
      melhor = a;
    }
  }
  return { veredito: 'errado', nota: 0, esperado: melhor?.original ?? '' };
}

export type EstadoPalavra = 'ok' | 'errada' | 'faltou' | 'sobrou';
export interface PalavraDiff {
  palavra: string;
  estado: EstadoPalavra;
  /** o que o aluno escreveu no lugar (quando errada) */
  escrito?: string;
}

/** Alinha palavras (Levenshtein) e marca o que faltou, sobrou ou veio errado. */
export function diffPalavras(escrito: string, esperado: string, idioma: IdiomaTexto): { diff: PalavraDiff[]; acertos: number; total: number } {
  const a = normalizar(escrito, idioma).split(' ').filter(Boolean);
  const bOrig = esperado.trim().split(/\s+/);
  const b = bOrig.map((w) => normalizar(w, idioma)).map((w) => w || '·');
  const m = a.length;
  const n = b.length;
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  const igual = (x: string, y: string) => semAcento(x) === semAcento(y) || (y.length >= 5 && damerau(x, y) <= 1);
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (igual(a[i - 1], b[j - 1]) ? 0 : 1));
  const out: PalavraDiff[] = [];
  let i = m;
  let j = n;
  let acertos = 0;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (igual(a[i - 1], b[j - 1]) ? 0 : 1)) {
      const ok = igual(a[i - 1], b[j - 1]);
      if (ok) acertos++;
      out.push({ palavra: bOrig[j - 1], estado: ok ? 'ok' : 'errada', escrito: ok ? undefined : a[i - 1] });
      i--;
      j--;
    } else if (j > 0 && d[i][j] === d[i][j - 1] + 1) {
      out.push({ palavra: bOrig[j - 1], estado: 'faltou' });
      j--;
    } else {
      out.push({ palavra: a[i - 1], estado: 'sobrou' });
      i--;
    }
  }
  return { diff: out.reverse(), acertos, total: n };
}

/** Ditado: nota proporcional às palavras certas (descontando as que sobraram). */
export function corrigirDitado(escrito: string, esperado: string, idioma: IdiomaTexto): Correcao & { diff: PalavraDiff[] } {
  const { diff, acertos, total } = diffPalavras(escrito, esperado, idioma);
  const sobras = diff.filter((p) => p.estado === 'sobrou').length;
  const nota = total ? Math.max(0, (acertos - sobras * 0.5) / total) : 0;
  const veredito: Veredito = nota >= 0.95 ? 'certo' : nota >= 0.7 ? 'quase' : 'errado';
  return { veredito, nota: Math.round(nota * 100) / 100, esperado, diff };
}

/** Semelhança de 0 a 1 entre duas frases, palavra por palavra (usada no reconhecimento de voz do navegador). */
export function semelhanca(a: string, b: string, idioma: IdiomaTexto) {
  const { acertos, total, diff } = diffPalavras(a, b, idioma);
  const sobras = diff.filter((p) => p.estado === 'sobrou').length;
  return total ? Math.max(0, (acertos - sobras * 0.5) / total) : 0;
}
