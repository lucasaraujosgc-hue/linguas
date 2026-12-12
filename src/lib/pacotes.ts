// Biblioteca de pacotes de módulos importados (arquivos JSON gerados na avaliação).
// Fica no aparelho (localStorage) e, com o servidor, sincroniza entre aparelhos.
import { useSyncExternalStore } from 'react';
import { validarPacote } from '../../shared/pacote.mjs';
import type { Avaliacao, Idioma, Modulo, Pacote } from '../../shared/pacote.mjs';
import { MODULOS_BASE } from '../content';
import { api, conectado, definirAoConectar } from './api';

export interface EntradaPacote {
  pacote: Pacote;
  importadoEm: number;
  at: number;
}
interface Biblioteca {
  pacotes: Record<string, EntradaPacote>;
  removidos: Record<string, number>;
}

const KEY = 'linguas.pacotes.v1';

function carregar(): Biblioteca {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const b = JSON.parse(raw);
      return { pacotes: b.pacotes ?? {}, removidos: b.removidos ?? {} };
    }
  } catch {}
  return { pacotes: {}, removidos: {} };
}

let bib: Biblioteca = carregar();
let versao = 0;
const ouvintes = new Set<() => void>();
let cacheModulos: ModuloInfo[] | null = null;

function salvar() {
  try {
    localStorage.setItem(KEY, JSON.stringify(bib));
  } catch {
    throw new Error('Sem espaço no armazenamento do navegador para guardar o pacote.');
  }
  versao++;
  cacheModulos = null;
  ouvintes.forEach((l) => l());
}

function assinar(l: () => void) {
  ouvintes.add(l);
  return () => {
    ouvintes.delete(l);
  };
}

export function listarPacotes(): EntradaPacote[] {
  return Object.values(bib.pacotes).sort((a, b) => a.importadoEm - b.importadoEm);
}

export function usePacotes() {
  useSyncExternalStore(assinar, () => versao, () => versao);
  return listarPacotes();
}

export interface ModuloInfo {
  modulo: Modulo;
  /** 'base' = vem com o app; senão, o id do pacote */
  origem: string;
  tituloOrigem: string;
  importadoEm: number;
}

/** Todos os módulos: os que vêm com o app e os importados (um id repetido é substituído pelo mais novo). */
export function todosModulos(): ModuloInfo[] {
  if (cacheModulos) return cacheModulos;
  const porId = new Map<string, ModuloInfo>();
  for (const m of MODULOS_BASE) porId.set(m.id, { modulo: m, origem: 'base', tituloOrigem: 'Vem com o app', importadoEm: 0 });
  for (const e of listarPacotes()) {
    for (const m of e.pacote.modulos) porId.set(m.id, { modulo: m, origem: e.pacote.id, tituloOrigem: e.pacote.titulo, importadoEm: e.importadoEm });
  }
  cacheModulos = [...porId.values()];
  return cacheModulos;
}

export function useModulos(idioma?: Idioma) {
  useSyncExternalStore(assinar, () => versao, () => versao);
  const todos = todosModulos();
  return idioma ? todos.filter((m) => m.modulo.idioma === idioma) : todos;
}

export function moduloPorId(id: string) {
  return todosModulos().find((m) => m.modulo.id === id) ?? null;
}

export interface AvaliacaoRecebida {
  avaliacao: Avaliacao;
  pacoteId: string;
  titulo: string;
  idioma: Idioma;
  importadoEm: number;
}

/** Avaliações do professor que vieram nos pacotes, da mais nova para a mais antiga. */
export function avaliacoes(idioma?: Idioma): AvaliacaoRecebida[] {
  return listarPacotes()
    .filter((e) => e.pacote.avaliacao && (!idioma || e.pacote.idioma === idioma))
    .map((e) => ({ avaliacao: e.pacote.avaliacao!, pacoteId: e.pacote.id, titulo: e.pacote.titulo, idioma: e.pacote.idioma, importadoEm: e.importadoEm }))
    .reverse();
}

/** Comentário mais recente do professor sobre um módulo. */
export function comentarioModulo(moduloId: string) {
  for (const a of avaliacoes()) {
    const c = a.avaliacao.modulos?.find((m) => m.id === moduloId);
    if (c) return { ...c, importadoEm: a.importadoEm };
  }
  return null;
}

export interface AnaliseImportacao {
  ok: boolean;
  erros: string[];
  avisos: string[];
  pacote: Pacote | null;
  /** ids de módulos que já existem e serão substituídos */
  substitui: string[];
  jaImportado: boolean;
}

export function analisarImportacao(texto: string): AnaliseImportacao {
  const v = validarPacote(texto);
  if (!v.ok || !v.pacote) return { ok: false, erros: v.erros, avisos: v.avisos, pacote: null, substitui: [], jaImportado: false };
  const existentes = new Set(todosModulos().filter((m) => m.origem !== v.pacote!.id).map((m) => m.modulo.id));
  return {
    ok: true,
    erros: [],
    avisos: v.avisos,
    pacote: v.pacote,
    substitui: v.pacote.modulos.map((m) => m.id).filter((id) => existentes.has(id)),
    jaImportado: !!bib.pacotes[v.pacote.id],
  };
}

export function importarPacote(pacote: Pacote) {
  const agora = Date.now();
  bib.pacotes[pacote.id] = { pacote, importadoEm: agora, at: agora };
  delete bib.removidos[pacote.id];
  salvar();
  void sincronizarPacotes();
}

export function removerPacote(id: string) {
  delete bib.pacotes[id];
  bib.removidos[id] = Date.now();
  salvar();
  void sincronizarPacotes();
}

interface ItemIndice {
  id: string;
  idioma: Idioma;
  titulo: string;
  importadoEm: number;
  removidoEm: number | null;
  at: number;
}

let sincronizandoPacotes = false;

/**
 * Concilia a biblioteca local com a do servidor. Vale a versão mais recente de cada pacote (campo `at`):
 * baixa o que é novo ou foi reimportado em outro aparelho, envia o que é novo ou foi reimportado aqui
 * e propaga as remoções (lápides) nos dois sentidos.
 */
export async function sincronizarPacotes(): Promise<void> {
  if (!conectado() || sincronizandoPacotes) return;
  sincronizandoPacotes = true;
  try {
    const indice = await api<ItemIndice[]>('/pacotes');
    const doServidor = new Map(indice.map((i) => [i.id, i]));
    let mudou = false;
    // 1) o que mudou no servidor depois da cópia local
    for (const item of indice) {
      const local = bib.pacotes[item.id];
      const lapide = bib.removidos[item.id];
      if (item.removidoEm) {
        if (local && local.at <= item.removidoEm) {
          delete bib.pacotes[item.id];
          bib.removidos[item.id] = item.removidoEm;
          mudou = true;
        }
      } else if (local ? item.at > local.at : !(lapide && lapide >= item.at)) {
        const r = await api<{ pacote: Pacote; importadoEm: number; at?: number }>(`/pacotes/${encodeURIComponent(item.id)}`);
        const v = validarPacote(r.pacote);
        if (v.ok && v.pacote) {
          bib.pacotes[item.id] = { pacote: v.pacote, importadoEm: r.importadoEm, at: r.at ?? item.at };
          delete bib.removidos[item.id];
          mudou = true;
        }
      }
    }
    // 2) o que é novo ou mais recente aqui
    for (const e of listarPacotes()) {
      const s = doServidor.get(e.pacote.id);
      if (!s || e.at > (s.removidoEm ?? s.at)) {
        const r = await api<{ at?: number }>(`/pacotes/${encodeURIComponent(e.pacote.id)}`, {
          method: 'PUT',
          body: JSON.stringify({ pacote: e.pacote, importadoEm: e.importadoEm }),
        });
        // adota o relógio do servidor, para não baixar de volta o que acabou de enviar
        if (typeof r?.at === 'number' && bib.pacotes[e.pacote.id] === e) {
          e.at = r.at;
          mudou = true;
        }
      }
    }
    // 3) remoções feitas aqui
    for (const [id, quando] of Object.entries(bib.removidos)) {
      const s = doServidor.get(id);
      if (s && !s.removidoEm && s.at < quando) await api(`/pacotes/${encodeURIComponent(id)}`, { method: 'DELETE' });
    }
    if (mudou) salvar();
  } catch {
    // sem conexão: tenta de novo na próxima vez
  } finally {
    sincronizandoPacotes = false;
  }
}

definirAoConectar(() => void sincronizarPacotes());
