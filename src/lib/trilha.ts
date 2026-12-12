// A trilha de cada idioma: a ordem dos módulos, o que já foi feito e o próximo passo.
import { chaveLicao } from '../../shared/pacote.mjs';
import type { Idioma, Licao, Nivel } from '../../shared/pacote.mjs';
import type { Nivelamento, Progresso } from '../../shared/progresso.mjs';
import { avaliacoes, todosModulos, type ModuloInfo } from './pacotes';
import { NIVEIS_ORDEM } from './util';

/** Nota mínima (0 a 1) para dar uma lição com nota como concluída. */
export const NOTA_MINIMA = 0.6;

export type StatusModulo = 'nao-iniciado' | 'em-andamento' | 'concluido';

export interface EstadoModulo {
  info: ModuloInfo;
  feitas: number;
  total: number;
  /** média das melhores notas das lições com nota (0 a 1), ou null */
  nota: number | null;
  status: StatusModulo;
}

/** Ordem: primeiro os módulos que vêm com o app, depois os pacotes na ordem em que foram importados. */
export function modulosDaTrilha(idioma: Idioma): ModuloInfo[] {
  return todosModulos()
    .filter((m) => m.modulo.idioma === idioma)
    .sort((a, b) => a.importadoEm - b.importadoEm || (a.modulo.ordem ?? 0) - (b.modulo.ordem ?? 0));
}

export const resultadoLicao = (p: Progresso, moduloId: string, licaoId: string) => p.licoes[chaveLicao(moduloId, licaoId)];

export function estadoModulo(p: Progresso, info: ModuloInfo): EstadoModulo {
  const m = info.modulo;
  let feitas = 0;
  const notas: number[] = [];
  let tentou = false;
  for (const l of m.licoes) {
    const r = resultadoLicao(p, m.id, l.id);
    if (!r) continue;
    tentou = true;
    if (r.concluida) feitas++;
    if (licaoTemNota(l)) notas.push(r.melhor);
  }
  const status: StatusModulo = feitas === m.licoes.length ? 'concluido' : tentou ? 'em-andamento' : 'nao-iniciado';
  return { info, feitas, total: m.licoes.length, nota: notas.length ? notas.reduce((s, x) => s + x, 0) / notas.length : null, status };
}

const SEM_NOTA = new Set(['apresentacao', 'vocabulario', 'escrita']);
export const licaoTemNota = (l: Licao) => l.exercicios.some((e) => !SEM_NOTA.has(e.tipo));

/** Próxima lição a fazer no idioma (primeiro módulo não concluído, primeira lição não concluída). */
export function proximaLicao(p: Progresso, idioma: Idioma): { info: ModuloInfo; licao: Licao } | null {
  for (const info of modulosDaTrilha(idioma)) {
    const l = info.modulo.licoes.find((x) => !resultadoLicao(p, info.modulo.id, x.id)?.concluida);
    if (l) return { info, licao: l };
  }
  return null;
}

export function nivelamentosDe(p: Progresso, idioma: Idioma): Nivelamento[] {
  return Object.values(p.nivelamentos)
    .filter((n) => n.idioma === idioma)
    .sort((a, b) => b.concluidoEm - a.concluidoEm);
}

export interface NivelAtual {
  nivel: Nivel;
  fonte: 'avaliacao' | 'nivelamento' | 'padrao';
  em: number;
}

/** Nível atual: a informação mais recente entre o último nivelamento e a última avaliação recebida num pacote. */
export function nivelAtual(p: Progresso, idioma: Idioma): NivelAtual {
  const niv = nivelamentosDe(p, idioma)[0];
  const av = avaliacoes(idioma).find((a) => a.avaliacao.nivelEstimado);
  const candidatos: NivelAtual[] = [];
  if (niv) candidatos.push({ nivel: niv.recomendacao, fonte: 'nivelamento', em: niv.concluidoEm });
  if (av) candidatos.push({ nivel: av.avaliacao.nivelEstimado!, fonte: 'avaliacao', em: av.importadoEm });
  candidatos.sort((a, b) => b.em - a.em);
  return candidatos[0] ?? { nivel: 'A1', fonte: 'padrao', em: 0 };
}

export const indiceNivel = (n: Nivel) => NIVEIS_ORDEM.indexOf(n);
