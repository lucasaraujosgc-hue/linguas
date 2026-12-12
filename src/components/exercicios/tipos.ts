import { HABILIDADE_PADRAO } from '../../../shared/pacote.mjs';
import type { Exercicio, Habilidade, Idioma, TipoExercicio } from '../../../shared/pacote.mjs';
import type { ResultadoPronuncia } from '../../lib/pronuncia';

/** O que cada exercício devolve ao terminar. */
export interface ResultadoExercicio {
  exercicioId: string;
  tipo: TipoExercicio;
  habilidade: Habilidade;
  /** 0 a 1, ou null quando o exercício não tem nota (apresentação, vocabulário, escrita, pulado) */
  nota: number | null;
  /** peso na nota da lição (a leitura vale uma unidade por pergunta); 0 quando sem nota */
  unidades: number;
  acertos: number;
  pergunta: string;
  resposta: string;
  esperado: string;
  pronuncia?: ResultadoPronuncia;
  escrita?: string;
  pulado?: boolean;
}

export interface PropsExercicio<E extends Exercicio = Exercicio> {
  ex: E;
  idioma: Idioma;
  /** "licao" mostra a correção; "teste" (nivelamento) só registra e segue */
  modo: 'licao' | 'teste';
  /** semente para embaralhar as opções sempre do mesmo jeito */
  semente: string;
  /** de onde veio, para o histórico de pronúncia e de escrita */
  origem: string;
  onConcluir: (r: ResultadoExercicio) => void;
}

export function resultado(ex: Exercicio, campos: Partial<ResultadoExercicio>): ResultadoExercicio {
  const nota = campos.nota ?? null;
  const unidades = campos.unidades ?? (nota === null ? 0 : 1);
  return {
    exercicioId: ex.id,
    tipo: ex.tipo,
    habilidade: ex.habilidade ?? HABILIDADE_PADRAO[ex.tipo],
    nota,
    unidades,
    acertos: campos.acertos ?? (nota === null ? 0 : nota * unidades),
    pergunta: campos.pergunta ?? '',
    resposta: campos.resposta ?? '',
    esperado: campos.esperado ?? '',
    ...(campos.pronuncia ? { pronuncia: campos.pronuncia } : {}),
    ...(campos.escrita !== undefined ? { escrita: campos.escrita } : {}),
    ...(campos.pulado ? { pulado: true } : {}),
  };
}
