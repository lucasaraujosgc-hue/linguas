// Exportação dos resultados (formato "linguas.resultados"): o arquivo que você envia para avaliação.
// Ele leva junto as instruções e o esquema do pacote, então se explica sozinho em qualquer conversa.
import { ESQUEMA_PACOTE, EXEMPLO_PACOTE, INSTRUCOES_AVALIADOR } from '../../shared/esquema.mjs';
import type { Idioma } from '../../shared/pacote.mjs';
import type { ContagemHabilidade, Progresso, PronunciaRegistro } from '../../shared/progresso.mjs';
import { listarPacotes } from './pacotes';
import { sequenciaDias } from './store';
import { estadoModulo, modulosDaTrilha, nivelAtual, nivelamentosDe, resultadoLicao } from './trilha';
import { hoje } from './util';

export const FORMATO_RESULTADOS = 'linguas.resultados';
const VERSAO_APP = '0.1.0';

const iso = (ms: number) => new Date(ms).toISOString();
const p100 = (x: number) => Math.round(x * 100);
const ADAPTATIVAS = new Set(['gramatica', 'escuta', 'leitura']);

function sonsProblematicos(regs: PronunciaRegistro[]) {
  const mapa = new Map<string, { esperado: string; ouvido: string; vezes: number; exemplos: string[] }>();
  for (const r of regs) {
    if (r.fonte !== 'openpronounce' || !r.confiavel) continue;
    for (const p of r.palavras) {
      for (const s of p.sons ?? []) {
        const k = `${s.esperado}→${s.ouvido}`;
        const e = mapa.get(k) ?? { esperado: s.esperado, ouvido: s.ouvido, vezes: 0, exemplos: [] };
        e.vezes++;
        if (e.exemplos.length < 5 && !e.exemplos.includes(p.palavra)) e.exemplos.push(p.palavra);
        mapa.set(k, e);
      }
    }
  }
  return [...mapa.values()].sort((a, b) => b.vezes - a.vezes).slice(0, 15);
}

function blocoIdioma(p: Progresso, idioma: Idioma) {
  const nivel = nivelAtual(p, idioma);

  const nivelamentos = nivelamentosDe(p, idioma).map((n) => ({
    id: n.id,
    data: iso(n.concluidoEm),
    duracaoMin: Math.round((n.concluidoEm - n.iniciadoEm) / 60000),
    nivelGeral: n.nivelGeral,
    indiceGeral: n.indiceGeral,
    recomendacao: n.recomendacao,
    secoes: n.secoes,
    respostasErradas: n.respostas
      .filter((r) => ADAPTATIVAS.has(r.secao) && r.acertos < r.total)
      .map((r) => ({ secao: r.secao, nivel: r.nivel, pergunta: r.pergunta, resposta: r.resposta, correta: r.correta })),
  }));

  const habilidades: Record<string, ContagemHabilidade & { pct: number }> = {};
  const modulos = modulosDaTrilha(idioma).map((info) => {
    const est = estadoModulo(p, info);
    const m = info.modulo;
    const base = { id: m.id, titulo: m.titulo, nivel: m.nivel, origem: info.origem, status: est.status };
    if (est.status === 'nao-iniciado') return base;
    return {
      ...base,
      nota: est.nota === null ? null : p100(est.nota),
      licoesConcluidas: est.feitas,
      totalLicoes: est.total,
      licoes: m.licoes.map((l) => {
        const r = resultadoLicao(p, m.id, l.id);
        if (!r) return { id: l.id, titulo: l.titulo, feita: false };
        for (const [h, c] of Object.entries(r.porHabilidade)) {
          const acc = habilidades[h] ?? { acertos: 0, total: 0, pct: 0 };
          acc.acertos += c!.acertos;
          acc.total += c!.total;
          habilidades[h] = acc;
        }
        return {
          id: l.id,
          titulo: l.titulo,
          melhor: p100(r.melhor),
          ultima: p100(r.ultima),
          tentativas: r.tentativas,
          concluida: r.concluida,
          ultimaEm: iso(r.at),
          duracaoMin: Math.round(r.duracaoSeg / 60),
          porHabilidade: r.porHabilidade,
          erros: r.erros,
        };
      }),
    };
  });
  for (const h of Object.values(habilidades)) h.pct = h.total ? p100(h.acertos / h.total) : 0;

  const regs = Object.values(p.pronuncias)
    .filter((r) => r.idioma === idioma)
    .sort((a, b) => b.em - a.em);
  const validas = regs.filter((r) => r.nota !== null && r.confiavel && r.fonte === 'openpronounce');
  const media = (rs: PronunciaRegistro[]) => (rs.length ? Math.round((rs.reduce((s, r) => s + (r.nota ?? 0), 0) / rs.length) * 10) / 10 : null);

  const cartoes = Object.values(p.cartoes).filter((c) => c.idioma === idioma);
  const agora = Date.now();

  return {
    nivelAtual: nivel.nivel,
    fonteDoNivel: nivel.fonte,
    nivelamentos,
    modulos,
    habilidades,
    pronuncia: {
      tentativas: regs.length,
      media: media(validas),
      mediaUltimas10: media(validas.slice(0, 10)),
      ultimas: regs.slice(0, 25).map((r) => ({
        texto: r.texto,
        nota: r.nota,
        notas: r.notas,
        confiavel: r.confiavel,
        fonte: r.fonte,
        origem: r.ref,
        em: iso(r.em),
        palavrasComErro: r.palavras.filter((w) => w.erro).map((w) => ({ palavra: w.palavra, faltou: !!w.faltou, esperado: w.esperado, ouvido: w.ouvido, sons: w.sons })),
      })),
      sonsProblematicos: sonsProblematicos(regs),
    },
    escrita: Object.values(p.escritas)
      .filter((e) => e.idioma === idioma)
      .sort((a, b) => b.em - a.em)
      .slice(0, 25)
      .map((e) => ({ origem: e.ref, proposta: e.proposta, texto: e.texto, em: iso(e.em) })),
    revisoes: {
      cartoes: cartoes.length,
      vencidos: cartoes.filter((c) => c.due <= agora).length,
      maduros: cartoes.filter((c) => c.ivl >= 21).length,
      comLapsos: cartoes.filter((c) => c.lapses >= 2).map((c) => c.frente).slice(0, 30),
    },
  };
}

/** Tira os campos undefined (o arquivo fica igual ao que volta de JSON.parse). */
const limpar = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

export function gerarExportacao(p: Progresso, agora = new Date()) {
  return limpar(montarExportacao(p, agora));
}

function montarExportacao(p: Progresso, agora: Date) {
  const dias = Object.entries(p.dias).sort(([a], [b]) => (a < b ? 1 : -1));
  return {
    formato: FORMATO_RESULTADOS,
    versao: 1,
    exportadoEm: agora.toISOString(),
    app: { nome: 'Academia de Línguas', versao: VERSAO_APP },
    aluno: { nome: p.ajustes.nome || null, idiomaNativo: 'pt-BR', metaMinutosPorDia: p.ajustes.metaMinutos },
    paraOAvaliador: {
      instrucoes: INSTRUCOES_AVALIADOR,
      formatoDoPacote: ESQUEMA_PACOTE,
      exemploDePacote: EXEMPLO_PACOTE,
    },
    idiomas: { en: blocoIdioma(p, 'en'), it: blocoIdioma(p, 'it') },
    atividade: {
      diasEstudados: dias.length,
      sequenciaAtual: sequenciaDias(p),
      minutosTotais: Math.round(dias.reduce((s, [, d]) => s + d.minutos, 0)),
      ultimos14Dias: dias.slice(0, 14).map(([data, d]) => ({ data, minutos: Math.round(d.minutos), exercicios: d.exercicios, licoes: d.licoes, revisoes: d.revisoes })),
    },
    pacotesImportados: listarPacotes().map((e) => ({
      id: e.pacote.id,
      idioma: e.pacote.idioma,
      titulo: e.pacote.titulo,
      importadoEm: iso(e.importadoEm),
      modulos: e.pacote.modulos.map((m) => m.id),
    })),
  };
}

export type Exportacao = ReturnType<typeof montarExportacao>;

export const nomeArquivoExportacao = () => `linguas-resultados-${hoje()}.json`;

const CHAVE_EXPORT = 'linguas.ultimaExportacao';
/** Quando foi a última exportação feita neste aparelho (0 = nunca). */
export function ultimaExportacao(): number {
  try {
    return Number(localStorage.getItem(CHAVE_EXPORT)) || 0;
  } catch {
    return 0;
  }
}
export function marcarExportacao() {
  try {
    localStorage.setItem(CHAVE_EXPORT, String(Date.now()));
  } catch {}
}

export const PEDIDO_AVALIACAO = `Segue o arquivo de resultados da minha Academia de Línguas (inglês e italiano). Avalie minha evolução em cada módulo, corrija meus textos e gere os próximos pacotes de módulos (um por idioma) seguindo as instruções e o formato que estão dentro do arquivo, no campo "paraOAvaliador".`;
