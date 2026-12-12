// Cliente da API do servidor (VPS). O app funciona sem servidor (tudo fica no aparelho);
// com servidor, sincroniza o progresso e os pacotes entre aparelhos e avalia a pronúncia.
import { useSyncExternalStore } from 'react';
import { getProgresso, substituirProgresso, definirAoMudar } from './store';
import { mesclarProgresso } from '../../shared/progresso.mjs';
import type { Progresso } from '../../shared/progresso.mjs';

const TOKEN_KEY = 'linguas.token';

export interface StatusPronuncia {
  configurado: boolean;
  disponivel: boolean;
  pronto: boolean;
  modo: string | null;
  idiomas: string[];
  erro: string | null;
}

export interface StatusServidor {
  ok: boolean;
  versao: string;
  authRequired: boolean;
  authed: boolean;
  pronuncia: StatusPronuncia;
}

let status: StatusServidor | null = null;
let ultimaSync = 0;
let versaoStatus = 0;
const ouvintes = new Set<() => void>();
const avisar = () => {
  versaoStatus++;
  ouvintes.forEach((l) => l());
};

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
}
function setToken(t: string) {
  try {
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export class ErroApi extends Error {
  constructor(
    msg: string,
    public status: number,
    public detalhes?: string[],
  ) {
    super(msg);
  }
}

export async function api<T = unknown>(caminho: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
  if (init.body && typeof init.body === 'string' && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  const t = getToken();
  if (t) headers.Authorization = `Bearer ${t}`;
  const res = await fetch(`./api${caminho}`, { ...init, headers });
  if (!res.ok) {
    let msg = `Erro ${res.status}`;
    let detalhes: string[] | undefined;
    try {
      const j = await res.json();
      msg = j.error ?? msg;
      detalhes = j.erros;
    } catch {}
    throw new ErroApi(msg, res.status, detalhes);
  }
  return (await res.json()) as T;
}

export const statusAtual = () => status;
export const ultimaSincronizacao = () => ultimaSync;
export function onStatus(cb: () => void) {
  ouvintes.add(cb);
  return () => {
    ouvintes.delete(cb);
  };
}
/** Status do servidor para o React (re-renderiza quando muda). */
export function useStatusServidor() {
  useSyncExternalStore(onStatus, () => versaoStatus, () => versaoStatus);
  return status;
}

/** O servidor está disponível e com login feito (ou sem senha). */
export const conectado = () => !!status && (!status.authRequired || status.authed);

export async function atualizarStatus(): Promise<StatusServidor | null> {
  try {
    status = await api<StatusServidor>('/status');
  } catch {
    status = null;
  }
  avisar();
  return status;
}

let aoConectar: (() => void) | null = null;
/** Chamado depois do login e quando a conexão volta (usado pela sincronização de pacotes). */
export function definirAoConectar(cb: () => void) {
  aoConectar = cb;
}

export async function entrar(senha: string) {
  const r = await api<{ token: string }>('/login', { method: 'POST', body: JSON.stringify({ password: senha }) });
  setToken(r.token);
  await atualizarStatus();
  await sincronizar();
  aoConectar?.();
}

export function sair() {
  setToken('');
  void atualizarStatus();
}

let sincronizando = false;
let timer: number | null = null;

/** Envia o progresso local e recebe a versão mesclada do servidor. */
export async function sincronizar(): Promise<boolean> {
  const s = status ?? (await atualizarStatus());
  if (!s || (s.authRequired && !s.authed) || sincronizando) return false;
  sincronizando = true;
  try {
    const remoto = await api<Progresso>('/progresso', { method: 'PUT', body: JSON.stringify(getProgresso()) });
    substituirProgresso(mesclarProgresso(getProgresso(), remoto));
    ultimaSync = Date.now();
    avisar();
    return true;
  } catch {
    return false;
  } finally {
    sincronizando = false;
  }
}

/** Liga a sincronização automática (após mudanças, ao voltar para o app e periodicamente). */
export function iniciarSincronizacao() {
  definirAoMudar(() => {
    if (timer) clearTimeout(timer);
    timer = window.setTimeout(() => void sincronizar(), 4000);
  });
  void atualizarStatus().then(async () => {
    await sincronizar();
    if (conectado()) aoConectar?.();
  });
  window.addEventListener('online', () => {
    void sincronizar().then(() => conectado() && aoConectar?.());
  });
  document.addEventListener('visibilitychange', () => {
    // ao voltar para o app: traz o progresso e os pacotes importados em outro aparelho
    if (document.visibilityState === 'visible')
      void atualizarStatus()
        .then(() => sincronizar())
        .then(() => conectado() && aoConectar?.());
  });
  window.setInterval(() => void atualizarStatus(), 60_000);
}
