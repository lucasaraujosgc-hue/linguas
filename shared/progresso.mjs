// Modelo do progresso do aluno: o mesmo no app (localStorage) e no servidor (SQLite).
// A mescla permite estudar em vários aparelhos: em cada registro vence o mais recente (campo `at`).

export const VERSAO_PROGRESSO = 1;

/** Quantos registros de cada histórico guardamos (os mais recentes). */
export const MAX_HISTORICO = { pronuncias: 400, escritas: 200 };

export const AJUSTES_PADRAO = {
  idiomaAtivo: 'en',
  nome: '',
  /** nome da voz escolhida no navegador para cada idioma ('' = automática) */
  vozEn: '',
  vozIt: '',
  sotaqueEn: 'en-US',
  /** velocidade da fala sintetizada (0.5 a 1.3) */
  velocidade: 0.95,
  /** tocar o áudio sozinho quando um exercício abre */
  autoOuvir: true,
  metaMinutos: 20,
  /** aparência: 'auto' segue o sistema; 'claro' ou 'escuro' fixam o tema */
  tema: 'auto',
  /** sons de acerto, erro e fim de lição */
  sons: true,
  at: 0,
};

export function progressoVazio() {
  return {
    v: VERSAO_PROGRESSO,
    ajustes: { ...AJUSTES_PADRAO },
    licoes: {},
    nivelamentos: {},
    pronuncias: {},
    escritas: {},
    cartoes: {},
    dias: {},
    updatedAt: 0,
  };
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const rec = (v) => (isObj(v) ? v : {});

function escolher(x, y) {
  if (!x) return y;
  if (!y) return x;
  return (y.at ?? 0) > (x.at ?? 0) ? y : x;
}

function mesclarRegistros(a = {}, b = {}) {
  const out = { ...a };
  for (const k of Object.keys(b)) out[k] = escolher(a[k], b[k]);
  return out;
}

/** Mantém só os `max` registros mais recentes (pelo campo `em`, ou `at`). */
function aparar(registros, max) {
  const ids = Object.keys(registros);
  if (ids.length <= max) return registros;
  const ordenados = ids.sort((x, y) => (registros[y].em ?? registros[y].at ?? 0) - (registros[x].em ?? registros[x].at ?? 0));
  const out = {};
  for (const id of ordenados.slice(0, max)) out[id] = registros[id];
  return out;
}

export function normalizarProgresso(p) {
  const e = progressoVazio();
  if (!isObj(p)) return e;
  return {
    v: VERSAO_PROGRESSO,
    ajustes: { ...e.ajustes, ...rec(p.ajustes) },
    licoes: rec(p.licoes),
    nivelamentos: rec(p.nivelamentos),
    pronuncias: aparar(rec(p.pronuncias), MAX_HISTORICO.pronuncias),
    escritas: aparar(rec(p.escritas), MAX_HISTORICO.escritas),
    cartoes: rec(p.cartoes),
    dias: rec(p.dias),
    updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : 0,
  };
}

/** Mescla dois progressos: em cada registro vence o mais recente. */
export function mesclarProgresso(a, b) {
  if (!a && !b) return progressoVazio();
  if (!a) return normalizarProgresso(b);
  if (!b) return normalizarProgresso(a);
  const A = normalizarProgresso(a);
  const B = normalizarProgresso(b);
  return normalizarProgresso({
    v: VERSAO_PROGRESSO,
    ajustes: { ...AJUSTES_PADRAO, ...escolher(A.ajustes, B.ajustes) },
    licoes: mesclarRegistros(A.licoes, B.licoes),
    nivelamentos: mesclarRegistros(A.nivelamentos, B.nivelamentos),
    pronuncias: mesclarRegistros(A.pronuncias, B.pronuncias),
    escritas: mesclarRegistros(A.escritas, B.escritas),
    cartoes: mesclarRegistros(A.cartoes, B.cartoes),
    dias: mesclarRegistros(A.dias, B.dias),
    updatedAt: Math.max(A.updatedAt, B.updatedAt),
  });
}

export function progressoValido(p) {
  return isObj(p) && p.v === VERSAO_PROGRESSO;
}
