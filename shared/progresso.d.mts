// Tipos do progresso (ver shared/progresso.mjs).
import type { Habilidade, Idioma, Nivel, TipoExercicio } from './pacote.mjs';

export interface Ajustes {
  idiomaAtivo: Idioma;
  nome: string;
  vozEn: string;
  vozIt: string;
  sotaqueEn: 'en-US' | 'en-GB';
  velocidade: number;
  autoOuvir: boolean;
  metaMinutos: number;
  tema: 'auto' | 'claro' | 'escuro';
  sons: boolean;
  at: number;
}

export interface ContagemHabilidade {
  acertos: number;
  total: number;
}

/** Um erro registrado numa lição (vai para a exportação). */
export interface ErroRegistrado {
  exercicioId: string;
  tipo: TipoExercicio;
  habilidade: Habilidade;
  pergunta: string;
  resposta: string;
  esperado: string;
}

export interface ResultadoLicao {
  idioma: Idioma;
  moduloId: string;
  licaoId: string;
  /** notas de 0 a 1 */
  melhor: number;
  ultima: number;
  tentativas: number;
  concluida: boolean;
  porHabilidade: Partial<Record<Habilidade, ContagemHabilidade>>;
  /** erros da última tentativa */
  erros: ErroRegistrado[];
  duracaoSeg: number;
  primeiraEm: number;
  at: number;
}

export interface PalavraPronuncia {
  palavra: string;
  erro: boolean;
  faltou?: boolean;
  esperado?: string;
  ouvido?: string;
  confianca?: number;
  sons?: { esperado: string; ouvido: string }[];
}

export interface PronunciaRegistro {
  id: string;
  idioma: Idioma;
  texto: string;
  /** 0 a 100 (escala do OpenPronounce: uma boa leitura de aprendiz fica perto de 80) */
  nota: number | null;
  notas?: { total?: number; precisao?: number; fluencia?: number; prosodia?: number };
  confiavel: boolean;
  motivos: string[];
  palavras: PalavraPronuncia[];
  transcricao?: string | null;
  fonte: 'openpronounce' | 'navegador';
  /** de onde veio: "licao:modulo/licao/exercicio", "nivelamento:id", "laboratorio" */
  ref: string;
  em: number;
  at: number;
}

export interface EscritaRegistro {
  id: string;
  idioma: Idioma;
  ref: string;
  proposta: string;
  texto: string;
  em: number;
  at: number;
}

export interface CartaoSrs {
  id: string;
  idioma: Idioma;
  frente: string;
  verso: string;
  exemplo?: string;
  exemploTraducao?: string;
  origem?: string;
  due: number;
  ivl: number;
  ease: number;
  reps: number;
  lapses: number;
  at: number;
}

export interface AtividadeDia {
  xp: number;
  minutos: number;
  exercicios: number;
  licoes: number;
  revisoes: number;
  revisoesCertas: number;
  at: number;
}

export type SecaoNivelamentoId = 'gramatica' | 'escuta' | 'leitura' | 'pronuncia' | 'escrita';
export type NivelOuA0 = Nivel | 'A0';

export interface RespostaNivelamento {
  secao: SecaoNivelamentoId;
  itemId: string;
  nivel: Nivel;
  acertos: number;
  total: number;
  pergunta: string;
  resposta: string;
  correta: string;
  nota?: number | null;
  confiavel?: boolean;
  em: number;
}

export interface ResultadoSecao {
  pulada: boolean;
  /** 0 a 5: soma dos aproveitamentos por nível (A1 + A2 + … + C1) */
  indice: number;
  nivel: NivelOuA0;
  acertos: number;
  total: number;
  porNivel: Partial<Record<Nivel, ContagemHabilidade>>;
}

export interface Nivelamento {
  id: string;
  idioma: Idioma;
  versao: number;
  iniciadoEm: number;
  concluidoEm: number;
  secoes: {
    gramatica: ResultadoSecao;
    escuta: ResultadoSecao;
    leitura: ResultadoSecao;
    pronuncia: { pulada: boolean; media: number | null; frases: { texto: string; nivel: Nivel; nota: number | null; confiavel: boolean; fonte: string }[] };
    escrita: { pulada: boolean; textos: { proposta: string; texto: string }[] };
  };
  indiceGeral: number;
  nivelGeral: NivelOuA0;
  recomendacao: Nivel;
  respostas: RespostaNivelamento[];
  at: number;
}

export interface Progresso {
  v: 1;
  ajustes: Ajustes;
  licoes: Record<string, ResultadoLicao>;
  nivelamentos: Record<string, Nivelamento>;
  pronuncias: Record<string, PronunciaRegistro>;
  escritas: Record<string, EscritaRegistro>;
  cartoes: Record<string, CartaoSrs>;
  dias: Record<string, AtividadeDia>;
  updatedAt: number;
}

export const VERSAO_PROGRESSO: 1;
export const MAX_HISTORICO: { pronuncias: number; escritas: number };
export const AJUSTES_PADRAO: Ajustes;
export function progressoVazio(): Progresso;
export function normalizarProgresso(p: unknown): Progresso;
export function mesclarProgresso(a: unknown, b: unknown): Progresso;
export function progressoValido(p: unknown): boolean;
