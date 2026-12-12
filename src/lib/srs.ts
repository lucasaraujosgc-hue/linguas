// Repetição espaçada (variação do SM-2, o algoritmo clássico do Anki) para o vocabulário
// e as frases das lições.
import type { CartaoSrs } from '../../shared/progresso.mjs';
import type { Idioma } from '../../shared/pacote.mjs';
import { hash } from './util';

const DIA = 24 * 60 * 60 * 1000;

/** Id estável: a mesma palavra vira um cartão só, mesmo vindo de lições diferentes. */
export const idCartao = (idioma: Idioma, frente: string) => `${idioma}:${hash(frente.trim().toLowerCase()).toString(36)}`;

export function novoCartao(dados: Omit<CartaoSrs, 'id' | 'due' | 'ivl' | 'ease' | 'reps' | 'lapses' | 'at'>): CartaoSrs {
  const agora = Date.now();
  return { ...dados, id: idCartao(dados.idioma, dados.frente), due: agora, ivl: 0, ease: 2.5, reps: 0, lapses: 0, at: agora };
}

/** qualidade: 5 = fácil, 4 = bom, 3 = difícil, 1 = errei. */
export function revisar(c: CartaoSrs, qualidade: number): CartaoSrs {
  const r = { ...c };
  const agora = Date.now();
  if (qualidade < 3) {
    r.lapses += 1;
    r.reps = 0;
    r.ivl = 0;
    r.ease = Math.max(1.3, r.ease - 0.2);
    r.due = agora + 10 * 60 * 1000; // volta em 10 minutos
  } else {
    r.reps += 1;
    if (r.reps === 1) r.ivl = qualidade === 5 ? 3 : 1;
    else if (r.reps === 2) r.ivl = qualidade === 5 ? 6 : 3;
    else r.ivl = Math.round(r.ivl * r.ease * (qualidade === 3 ? 0.8 : qualidade === 5 ? 1.3 : 1));
    r.ease = Math.max(1.3, r.ease + (0.1 - (5 - qualidade) * (0.08 + (5 - qualidade) * 0.02)));
    const fuzz = r.ivl > 2 ? Math.round((Math.random() - 0.5) * Math.min(4, r.ivl * 0.1)) : 0;
    r.due = agora + (r.ivl + fuzz) * DIA;
  }
  r.at = agora;
  return r;
}

export const vencido = (c: CartaoSrs, agora = Date.now()) => c.due <= agora;

export function descreverIntervalo(c: CartaoSrs) {
  if (c.ivl <= 0) return 'hoje';
  if (c.ivl === 1) return 'amanhã';
  if (c.ivl < 30) return `em ${c.ivl} dias`;
  return `em ${Math.round(c.ivl / 30)} mês(es)`;
}
