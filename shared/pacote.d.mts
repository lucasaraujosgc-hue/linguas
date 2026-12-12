// Tipos do formato de pacote (ver shared/pacote.mjs e docs/formato-pacote.md).

export type Idioma = 'en' | 'it';
export type Nivel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type Habilidade = 'vocabulario' | 'gramatica' | 'escuta' | 'leitura' | 'escrita' | 'pronuncia';
export type TipoExercicio =
  | 'apresentacao'
  | 'vocabulario'
  | 'multipla'
  | 'lacuna'
  | 'traducao'
  | 'ordenar'
  | 'ditado'
  | 'escuta'
  | 'leitura'
  | 'pronuncia'
  | 'escrita';

interface BaseExercicio {
  id: string;
  habilidade?: Habilidade;
}

export interface ExApresentacao extends BaseExercicio {
  tipo: 'apresentacao';
  texto: string;
  traducao: string;
  nota?: string;
  revisar?: boolean;
}
export interface ItemVocabulario {
  termo: string;
  traducao: string;
  exemplo?: string;
  exemploTraducao?: string;
}
export interface ExVocabulario extends BaseExercicio {
  tipo: 'vocabulario';
  itens: ItemVocabulario[];
}
export interface ExMultipla extends BaseExercicio {
  tipo: 'multipla';
  enunciado: string;
  ouvir?: string;
  opcoes: string[];
  correta: number;
  explicacao?: string;
}
export interface ExLacuna extends BaseExercicio {
  tipo: 'lacuna';
  frase: string;
  respostas: string[];
  traducao?: string;
  dica?: string;
  explicacao?: string;
}
export interface ExTraducao extends BaseExercicio {
  tipo: 'traducao';
  origem: string;
  sentido: 'para-alvo' | 'para-portugues';
  respostas: string[];
  dica?: string;
  explicacao?: string;
}
export interface ExOrdenar extends BaseExercicio {
  tipo: 'ordenar';
  resposta: string;
  traducao?: string;
  extras?: string[];
  explicacao?: string;
}
export interface ExDitado extends BaseExercicio {
  tipo: 'ditado';
  texto: string;
  traducao?: string;
}
export interface ExEscuta extends BaseExercicio {
  tipo: 'escuta';
  ouvir: string;
  pergunta: string;
  opcoes: string[];
  correta: number;
  explicacao?: string;
}
export interface PerguntaLeitura {
  pergunta: string;
  opcoes: string[];
  correta: number;
  explicacao?: string;
}
export interface ExLeitura extends BaseExercicio {
  tipo: 'leitura';
  texto: string;
  traducao?: string;
  perguntas: PerguntaLeitura[];
}
export interface ExPronuncia extends BaseExercicio {
  tipo: 'pronuncia';
  texto: string;
  traducao?: string;
  foco?: string;
}
export interface ExEscrita extends BaseExercicio {
  tipo: 'escrita';
  proposta: string;
  minPalavras?: number;
  dica?: string;
}

export type Exercicio =
  | ExApresentacao
  | ExVocabulario
  | ExMultipla
  | ExLacuna
  | ExTraducao
  | ExOrdenar
  | ExDitado
  | ExEscuta
  | ExLeitura
  | ExPronuncia
  | ExEscrita;

export interface Licao {
  id: string;
  titulo: string;
  explicacao?: string;
  exercicios: Exercicio[];
}

export interface Modulo {
  id: string;
  idioma: Idioma;
  nivel: Nivel;
  titulo: string;
  descricao: string;
  objetivos?: string[];
  habilidades?: Habilidade[];
  ordem?: number;
  licoes: Licao[];
}

export interface AvaliacaoModulo {
  id: string;
  nota?: number;
  comentario: string;
}

export interface Avaliacao {
  resumo: string;
  nivelEstimado?: Nivel;
  pontosFortes?: string[];
  aMelhorar?: string[];
  proximosPassos?: string[];
  modulos?: AvaliacaoModulo[];
}

export interface Pacote {
  formato: 'linguas.pacote';
  versao: 1;
  id: string;
  idioma: Idioma;
  titulo: string;
  criadoEm: string;
  autor?: string;
  baseadoEm?: string;
  descricao?: string;
  avaliacao?: Avaliacao;
  modulos: Modulo[];
}

export interface ResultadoValidacao {
  ok: boolean;
  erros: string[];
  avisos: string[];
  pacote: Pacote | null;
}

export const FORMATO_PACOTE: 'linguas.pacote';
export const VERSAO_PACOTE: 1;
export const IDIOMAS: Idioma[];
export const NIVEIS: Nivel[];
export const HABILIDADES: Habilidade[];
export const TIPOS_EXERCICIO: TipoExercicio[];
export const HABILIDADE_PADRAO: Record<TipoExercicio, Habilidade>;
export const LIMITES: Record<string, number>;
export function validarPacote(entrada: unknown): ResultadoValidacao;
export function validarModulos(modulos: unknown[]): { ok: boolean; erros: string[]; avisos: string[]; modulos: Modulo[] };
export function chaveLicao(moduloId: string, licaoId: string): string;
