// Avaliação da pronúncia: pelo OpenPronounce (servidor) ou, como reserva, pelo reconhecimento
// de voz do navegador (bem menos preciso: só confere se as palavras foram entendidas).
import type { Idioma } from '../../shared/pacote.mjs';
import type { PalavraPronuncia, PronunciaRegistro } from '../../shared/progresso.mjs';
import { ErroApi, getToken } from './api';
import type { Gravacao, Reconhecido } from './gravador';
import { diffPalavras, semelhanca } from './normalizar';
import { atualizarProgresso } from './store';
import { clamp, novoId } from './util';

export interface ResultadoPronuncia {
  nota: number | null;
  notas?: PronunciaRegistro['notas'];
  confiavel: boolean;
  motivos: string[];
  palavras: PalavraPronuncia[];
  transcricao?: string | null;
  fonte: 'openpronounce' | 'navegador';
}

export async function avaliarNoServidor(g: Gravacao, texto: string, idioma: Idioma): Promise<ResultadoPronuncia> {
  const headers: Record<string, string> = { 'Content-Type': g.tipo || 'audio/webm' };
  const t = getToken();
  if (t) headers.Authorization = `Bearer ${t}`;
  const qs = new URLSearchParams({ idioma, texto });
  const res = await fetch(`./api/pronuncia?${qs}`, { method: 'POST', headers, body: g.blob });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new ErroApi(j.error ?? `Erro ${res.status}`, res.status);
  return {
    nota: typeof j.nota === 'number' ? Math.round(j.nota * 10) / 10 : null,
    notas: j.notas,
    confiavel: j.confiavel !== false,
    motivos: Array.isArray(j.motivos) ? j.motivos : [],
    palavras: Array.isArray(j.palavras) ? j.palavras : [],
    transcricao: j.transcricao ?? null,
    fonte: 'openpronounce',
  };
}

/** Reserva: compara o que o navegador entendeu com a frase esperada. */
export function avaliarNoNavegador(rec: Reconhecido, texto: string, idioma: Idioma): ResultadoPronuncia {
  // usa a alternativa mais parecida com a frase (o reconhecedor costuma acertar numa delas)
  const alternativas = rec.alternativas.length ? rec.alternativas : [rec.texto];
  let melhor = alternativas[0];
  let sim = -1;
  for (const a of alternativas) {
    const s = semelhanca(a, texto, idioma);
    if (s > sim) {
      sim = s;
      melhor = a;
    }
  }
  const { diff } = diffPalavras(melhor, texto, idioma);
  const palavras: PalavraPronuncia[] = diff
    .filter((p) => p.estado !== 'sobrou')
    .map((p) => ({ palavra: p.palavra, erro: p.estado !== 'ok', faltou: p.estado === 'faltou', ouvido: p.escrito }));
  return {
    nota: Math.round(clamp(sim, 0, 1) * 100),
    confiavel: true,
    motivos: [],
    palavras,
    transcricao: melhor,
    fonte: 'navegador',
  };
}

/** Converte a nota de pronúncia em nota de exercício (0 a 1). No OpenPronounce, ~80 já é uma leitura muito boa. */
export function notaExercicio(r: ResultadoPronuncia): number {
  if (r.nota === null) return 0;
  if (r.fonte === 'navegador') return clamp(r.nota / 100, 0, 1);
  return Math.round(clamp((r.nota - 35) / 45, 0, 1) * 100) / 100;
}

export function faixa(r: Pick<ResultadoPronuncia, 'nota' | 'fonte'>): { rotulo: string; cor: string } {
  const n = r.nota ?? 0;
  if (r.fonte === 'navegador') {
    if (n >= 90) return { rotulo: 'Entendido', cor: 'var(--verde)' };
    if (n >= 70) return { rotulo: 'Quase tudo entendido', cor: 'var(--amarelo)' };
    return { rotulo: 'Pouco entendido', cor: 'var(--vermelho)' };
  }
  if (n >= 75) return { rotulo: 'Muito boa', cor: 'var(--verde)' };
  if (n >= 60) return { rotulo: 'Boa', cor: 'var(--verde-2)' };
  if (n >= 45) return { rotulo: 'Compreensível', cor: 'var(--amarelo)' };
  return { rotulo: 'Precisa praticar', cor: 'var(--vermelho)' };
}

export function registrarPronuncia(r: ResultadoPronuncia, texto: string, idioma: Idioma, ref: string): PronunciaRegistro {
  const agora = Date.now();
  const reg: PronunciaRegistro = {
    id: novoId('pr-'),
    idioma,
    texto,
    nota: r.nota,
    notas: r.notas,
    confiavel: r.confiavel,
    motivos: r.motivos,
    palavras: r.palavras.map((p) => ({ ...p, sons: p.sons?.slice(0, 6) })),
    transcricao: r.transcricao ?? null,
    fonte: r.fonte,
    ref,
    em: agora,
    at: agora,
  };
  atualizarProgresso((p) => {
    p.pronuncias[reg.id] = reg;
  });
  return reg;
}
