// Estado do progresso no navegador (localStorage), com assinatura para o React.
import { useSyncExternalStore } from 'react';
import { normalizarProgresso } from '../../shared/progresso.mjs';
import type { AtividadeDia, Progresso } from '../../shared/progresso.mjs';
import { hoje } from './util';

const KEY = 'linguas.progresso.v1';

function carregar(): Progresso {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return normalizarProgresso(JSON.parse(raw));
  } catch {}
  return normalizarProgresso(null);
}

let estado: Progresso = carregar();
const ouvintes = new Set<() => void>();
let aoMudar: (() => void) | null = null;

function salvar() {
  try {
    localStorage.setItem(KEY, JSON.stringify(estado));
  } catch {}
}

export const getProgresso = () => estado;

/** Substitui o estado inteiro (usado pela sincronização). */
export function substituirProgresso(p: Progresso) {
  estado = normalizarProgresso(p);
  salvar();
  ouvintes.forEach((l) => l());
}

export function atualizarProgresso(fn: (rascunho: Progresso) => void) {
  const prox = structuredClone(estado);
  fn(prox);
  prox.updatedAt = Date.now();
  estado = normalizarProgresso(prox);
  salvar();
  ouvintes.forEach((l) => l());
  aoMudar?.();
}

export function definirAoMudar(cb: () => void) {
  aoMudar = cb;
}

export function assinar(l: () => void) {
  ouvintes.add(l);
  return () => {
    ouvintes.delete(l);
  };
}

export function useProgresso<T>(seletor: (p: Progresso) => T): T {
  return useSyncExternalStore(assinar, () => seletor(estado), () => seletor(estado));
}

export const useAjustes = () => useProgresso((p) => p.ajustes);

export function mudarAjustes(parcial: Partial<Progresso['ajustes']>) {
  atualizarProgresso((p) => {
    Object.assign(p.ajustes, parcial, { at: Date.now() });
  });
}

/** Soma atividade no dia de hoje. */
export function registrarAtividade(soma: Partial<Omit<AtividadeDia, 'at'>>) {
  atualizarProgresso((p) => {
    const k = hoje();
    const d: AtividadeDia = p.dias[k] ?? { xp: 0, minutos: 0, exercicios: 0, licoes: 0, revisoes: 0, revisoesCertas: 0, at: 0 };
    for (const [campo, v] of Object.entries(soma)) (d as unknown as Record<string, number>)[campo] = ((d as unknown as Record<string, number>)[campo] ?? 0) + (v as number);
    d.at = Date.now();
    p.dias[k] = d;
  });
}

/** Dias seguidos estudando (contando hoje ou ontem como ponta). */
export function sequenciaDias(p: Progresso): number {
  let n = 0;
  const d = new Date();
  if (!p.dias[hoje(d)]) d.setDate(d.getDate() - 1);
  while (p.dias[hoje(d)]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Apaga tudo o que está salvo neste aparelho. */
export function apagarDadosLocais() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('linguas.')) localStorage.removeItem(k);
  } catch {}
  estado = normalizarProgresso(null);
  ouvintes.forEach((l) => l());
}
