// Pequenas funções usadas em vários lugares.
import type { Habilidade, Idioma, Nivel } from '../../shared/pacote.mjs';

export const NOME_IDIOMA: Record<Idioma, string> = { en: 'Inglês', it: 'Italiano' };
export const SIGLA_IDIOMA: Record<Idioma, string> = { en: 'EN', it: 'IT' };
export const NIVEIS_ORDEM: Nivel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const NOME_HAB: Record<Habilidade, string> = {
  vocabulario: 'Vocabulário',
  gramatica: 'Gramática',
  escuta: 'Escuta',
  leitura: 'Leitura',
  escrita: 'Escrita',
  pronuncia: 'Pronúncia',
};

export const DESCRICAO_NIVEL: Record<string, string> = {
  A0: 'Iniciante',
  A1: 'Básico',
  A2: 'Básico avançado',
  B1: 'Intermediário',
  B2: 'Intermediário avançado',
  C1: 'Avançado',
  C2: 'Proficiente',
};

/** Data local no formato AAAA-MM-DD (nunca toISOString, que usa UTC). */
export function hoje(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dia}`;
}

export function novoId(prefixo = '') {
  const r = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().slice(0, 13) : Math.random().toString(36).slice(2, 15);
  return `${prefixo}${Date.now().toString(36)}-${r}`;
}

/** Hash simples (FNV-1a) para sementes e ids estáveis. */
export function hash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Embaralha de forma estável a partir de uma semente (a mesma semente dá a mesma ordem). */
export function embaralhar<T>(lista: T[], semente: string): T[] {
  const a = [...lista];
  let s = hash(semente) || 1;
  const rnd = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 1_000_000) / 1_000_000;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Índices embaralhados: ordem[i] = índice original exibido na posição i. */
export function ordemEmbaralhada(n: number, semente: string) {
  return embaralhar(
    Array.from({ length: n }, (_, i) => i),
    semente,
  );
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export function dataCurta(ms: number) {
  return new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function baixarArquivo(nome: string, conteudo: string, tipo = 'application/json') {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function copiarTexto(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = texto;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {}
    ta.remove();
    return ok;
  }
}
