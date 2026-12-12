// Atalhos para escrever os itens dos testes de nivelamento.
// Nas listas de opções, a correta vem primeiro: o app embaralha na tela.
import type { Nivel } from '../../../shared/pacote.mjs';
import type { ItemTeste } from '../../lib/nivelamento';

export const mc = (id: string, nivel: Nivel, enunciado: string, opcoes: string[]): ItemTeste => ({
  id,
  nivel,
  ex: { id, tipo: 'multipla', habilidade: 'gramatica', enunciado, opcoes, correta: 0 },
});

export const ouvir = (id: string, nivel: Nivel, audio: string, pergunta: string, opcoes: string[]): ItemTeste => ({
  id,
  nivel,
  ex: { id, tipo: 'escuta', habilidade: 'escuta', ouvir: audio, pergunta, opcoes, correta: 0 },
});

export const ler = (id: string, nivel: Nivel, texto: string, perguntas: [string, string[]][]): ItemTeste => ({
  id,
  nivel,
  ex: { id, tipo: 'leitura', habilidade: 'leitura', texto, perguntas: perguntas.map(([pergunta, opcoes]) => ({ pergunta, opcoes, correta: 0 })) },
});

export const falarFrase = (id: string, nivel: Nivel, texto: string, traducao: string, foco: string): ItemTeste => ({
  id,
  nivel,
  ex: { id, tipo: 'pronuncia', habilidade: 'pronuncia', texto, traducao, foco },
});

export const escrever = (id: string, nivel: Nivel, proposta: string, minPalavras: number): ItemTeste => ({
  id,
  nivel,
  ex: { id, tipo: 'escrita', habilidade: 'escrita', proposta, minPalavras },
});
