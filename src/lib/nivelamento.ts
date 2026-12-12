// Motor do teste de nivelamento (funções puras, testadas em test/nivelamento.test.ts).
//
// Gramática, escuta e leitura são adaptativas: as perguntas vêm em blocos por nível (A1, A2, B1,
// B2, C1). Ao terminar um bloco, se o aproveitamento ficou abaixo de 50%, a seção acaba ali.
// O "índice" da seção é a soma dos aproveitamentos de cada nível (0 a 5): A1 100% + A2 80% +
// B1 40% = 2,2, ou seja, A2. Pronúncia e escrita não são adaptativas.
import type { Exercicio, Idioma, Nivel } from '../../shared/pacote.mjs';
import type { NivelOuA0, Nivelamento, RespostaNivelamento, ResultadoSecao, SecaoNivelamentoId } from '../../shared/progresso.mjs';
import { novoId } from './util';

export const NIVEIS_TESTE: Nivel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const LIMIAR_CONTINUAR = 0.5;
export const PESOS: Partial<Record<SecaoNivelamentoId, number>> = { gramatica: 0.4, leitura: 0.3, escuta: 0.3 };

export interface ItemTeste {
  id: string;
  nivel: Nivel;
  ex: Exercicio;
}
export interface SecaoTeste {
  id: SecaoNivelamentoId;
  titulo: string;
  descricao: string;
  adaptativa: boolean;
  itens: ItemTeste[];
}
export interface TesteNivelamento {
  idioma: Idioma;
  versao: number;
  secoes: SecaoTeste[];
}

export interface EstadoTeste {
  id: string;
  idioma: Idioma;
  versao: number;
  iniciadoEm: number;
  secaoIdx: number;
  respostas: RespostaNivelamento[];
  puladas: SecaoNivelamentoId[];
}

export function iniciarTeste(teste: TesteNivelamento, agora = Date.now()): EstadoTeste {
  return { id: novoId('niv-'), idioma: teste.idioma, versao: teste.versao, iniciadoEm: agora, secaoIdx: 0, respostas: [], puladas: [] };
}

const aproveitamento = (rs: RespostaNivelamento[]) => {
  const total = rs.reduce((s, r) => s + r.total, 0);
  return total ? rs.reduce((s, r) => s + r.acertos, 0) / total : 0;
};

/** Próximo item da seção, ou null se ela acabou (todos feitos ou parada adaptativa). */
export function proximoDaSecao(secao: SecaoTeste, respostas: RespostaNivelamento[]): ItemTeste | null {
  const daSecao = respostas.filter((r) => r.secao === secao.id);
  const feitos = new Set(daSecao.map((r) => r.itemId));
  if (!secao.adaptativa) return secao.itens.find((i) => !feitos.has(i.id)) ?? null;
  for (const nivel of NIVEIS_TESTE) {
    const doNivel = secao.itens.filter((i) => i.nivel === nivel);
    if (!doNivel.length) continue;
    const pendente = doNivel.find((i) => !feitos.has(i.id));
    if (pendente) return pendente;
    if (aproveitamento(daSecao.filter((r) => r.nivel === nivel)) < LIMIAR_CONTINUAR) return null;
  }
  return null;
}

/** Pula para a próxima seção que ainda tem itens. */
export function normalizarEstado(teste: TesteNivelamento, e: EstadoTeste): EstadoTeste {
  let idx = e.secaoIdx;
  while (idx < teste.secoes.length) {
    const s = teste.secoes[idx];
    if (!e.puladas.includes(s.id) && proximoDaSecao(s, e.respostas)) break;
    idx++;
  }
  return idx === e.secaoIdx ? e : { ...e, secaoIdx: idx };
}

export function passoAtual(teste: TesteNivelamento, e: EstadoTeste): { secao: SecaoTeste; item: ItemTeste; feitosNaSecao: number } | null {
  const s = teste.secoes[e.secaoIdx];
  if (!s) return null;
  const item = proximoDaSecao(s, e.respostas);
  if (!item) return null;
  return { secao: s, item, feitosNaSecao: e.respostas.filter((r) => r.secao === s.id).length };
}

export function responder(teste: TesteNivelamento, e: EstadoTeste, r: RespostaNivelamento): EstadoTeste {
  return normalizarEstado(teste, { ...e, respostas: [...e.respostas.filter((x) => !(x.secao === r.secao && x.itemId === r.itemId)), r] });
}

export function pularSecao(teste: TesteNivelamento, e: EstadoTeste): EstadoTeste {
  const s = teste.secoes[e.secaoIdx];
  if (!s) return e;
  return normalizarEstado(teste, { ...e, puladas: [...e.puladas, s.id], secaoIdx: e.secaoIdx + 1 });
}

export const terminou = (teste: TesteNivelamento, e: EstadoTeste) => e.secaoIdx >= teste.secoes.length;

/** Índice 0 a 5 → nível. Um pouco de folga: 1,8 já conta como A2. */
export function indiceParaNivel(indice: number): NivelOuA0 {
  if (indice < 0.8) return 'A0';
  const n = Math.min(NIVEIS_TESTE.length, Math.floor(indice + 0.2));
  return NIVEIS_TESTE[n - 1];
}

export function resultadoSecao(secao: SecaoTeste, respostas: RespostaNivelamento[], pulada: boolean): ResultadoSecao {
  const daSecao = respostas.filter((r) => r.secao === secao.id);
  const porNivel: ResultadoSecao['porNivel'] = {};
  let indice = 0;
  for (const nivel of NIVEIS_TESTE) {
    const rs = daSecao.filter((r) => r.nivel === nivel);
    if (!rs.length) continue;
    porNivel[nivel] = { acertos: Math.round(rs.reduce((s, r) => s + r.acertos, 0) * 100) / 100, total: rs.reduce((s, r) => s + r.total, 0) };
    indice += aproveitamento(rs);
  }
  return {
    pulada: pulada || !daSecao.length,
    indice: Math.round(indice * 100) / 100,
    nivel: indiceParaNivel(indice),
    acertos: Math.round(daSecao.reduce((s, r) => s + r.acertos, 0) * 100) / 100,
    total: daSecao.reduce((s, r) => s + r.total, 0),
    porNivel,
  };
}

export function calcularResultado(teste: TesteNivelamento, e: EstadoTeste, agora = Date.now()): Nivelamento {
  const secao = (id: SecaoNivelamentoId) => teste.secoes.find((s) => s.id === id);
  const adapt = (id: 'gramatica' | 'escuta' | 'leitura') => {
    const s = secao(id);
    return s
      ? resultadoSecao(s, e.respostas, e.puladas.includes(id))
      : { pulada: true, indice: 0, nivel: 'A0' as NivelOuA0, acertos: 0, total: 0, porNivel: {} };
  };
  const gramatica = adapt('gramatica');
  const escuta = adapt('escuta');
  const leitura = adapt('leitura');

  let soma = 0;
  let pesos = 0;
  for (const [id, r] of [
    ['gramatica', gramatica],
    ['escuta', escuta],
    ['leitura', leitura],
  ] as const) {
    if (r.pulada) continue;
    soma += r.indice * (PESOS[id] ?? 0);
    pesos += PESOS[id] ?? 0;
  }
  const indiceGeral = pesos ? Math.round((soma / pesos) * 100) / 100 : 0;
  const nivelGeral = indiceParaNivel(indiceGeral);

  // na pronúncia, `correta` guarda a fonte da nota ('openpronounce', 'navegador' ou 'pulado')
  const resPron = e.respostas.filter((r) => r.secao === 'pronuncia' && r.correta !== 'pulado');
  const frases = resPron.map((r) => ({ texto: r.pergunta, nivel: r.nivel, nota: r.nota ?? null, confiavel: r.confiavel !== false, fonte: r.correta }));
  const validas = frases.filter((f) => f.nota !== null && f.confiavel);
  const base = validas.length ? validas : frases.filter((f) => f.nota !== null);
  const media = base.length ? Math.round((base.reduce((s, f) => s + (f.nota ?? 0), 0) / base.length) * 10) / 10 : null;

  const textos = e.respostas.filter((r) => r.secao === 'escrita' && r.resposta.trim()).map((r) => ({ proposta: r.pergunta, texto: r.resposta }));

  return {
    id: e.id,
    idioma: e.idioma,
    versao: e.versao,
    iniciadoEm: e.iniciadoEm,
    concluidoEm: agora,
    secoes: {
      gramatica,
      escuta,
      leitura,
      pronuncia: { pulada: e.puladas.includes('pronuncia') || !resPron.length, media, frases },
      escrita: { pulada: e.puladas.includes('escrita') || !textos.length, textos },
    },
    indiceGeral,
    nivelGeral,
    recomendacao: nivelGeral === 'A0' ? 'A1' : nivelGeral,
    respostas: e.respostas,
    at: agora,
  };
}
