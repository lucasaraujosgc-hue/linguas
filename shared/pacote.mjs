// Formato dos "pacotes de módulos" (arquivos JSON que você importa no app).
// Este arquivo é usado pelo servidor (Node) e pelo app (navegador): a mesma validação nos dois lados.
// A documentação completa do formato está em docs/formato-pacote.md.

export const FORMATO_PACOTE = 'linguas.pacote';
export const VERSAO_PACOTE = 1;
export const IDIOMAS = ['en', 'it'];
export const NIVEIS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
export const HABILIDADES = ['vocabulario', 'gramatica', 'escuta', 'leitura', 'escrita', 'pronuncia'];
export const TIPOS_EXERCICIO = [
  'apresentacao',
  'vocabulario',
  'multipla',
  'lacuna',
  'traducao',
  'ordenar',
  'ditado',
  'escuta',
  'leitura',
  'pronuncia',
  'escrita',
];

/** Habilidade usada quando o exercício não informa uma. */
export const HABILIDADE_PADRAO = {
  apresentacao: 'vocabulario',
  vocabulario: 'vocabulario',
  multipla: 'gramatica',
  lacuna: 'gramatica',
  traducao: 'escrita',
  ordenar: 'gramatica',
  ditado: 'escuta',
  escuta: 'escuta',
  leitura: 'leitura',
  pronuncia: 'pronuncia',
  escrita: 'escrita',
};

export const LIMITES = {
  bytes: 3 * 1024 * 1024,
  modulos: 40,
  licoes: 30,
  exercicios: 60,
  opcoes: 6,
  respostas: 30,
  itens: 40,
  perguntas: 10,
  texto: 6000,
  curto: 300,
  palavrasPronuncia: 12,
};

const ID_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
const LACUNA = '___';

const CAMPOS = {
  pacote: ['formato', 'versao', 'id', 'idioma', 'titulo', 'criadoEm', 'autor', 'baseadoEm', 'descricao', 'avaliacao', 'modulos'],
  avaliacao: ['resumo', 'nivelEstimado', 'pontosFortes', 'aMelhorar', 'modulos', 'proximosPassos'],
  modulo: ['id', 'idioma', 'nivel', 'titulo', 'descricao', 'objetivos', 'habilidades', 'ordem', 'licoes'],
  licao: ['id', 'titulo', 'explicacao', 'exercicios'],
  comuns: ['id', 'tipo', 'habilidade'],
  apresentacao: ['texto', 'traducao', 'nota', 'revisar'],
  vocabulario: ['itens'],
  multipla: ['enunciado', 'ouvir', 'opcoes', 'correta', 'explicacao'],
  lacuna: ['frase', 'respostas', 'traducao', 'dica', 'explicacao'],
  traducao: ['origem', 'sentido', 'respostas', 'dica', 'explicacao'],
  ordenar: ['resposta', 'traducao', 'extras', 'explicacao'],
  ditado: ['texto', 'traducao'],
  escuta: ['ouvir', 'pergunta', 'opcoes', 'correta', 'explicacao'],
  leitura: ['texto', 'traducao', 'perguntas'],
  pronuncia: ['texto', 'traducao', 'foco'],
  escrita: ['proposta', 'minPalavras', 'dica'],
};

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const contarPalavras = (s) => s.trim().split(/\s+/).filter(Boolean).length;

function criarContexto() {
  const erros = [];
  const avisos = [];
  return {
    erros,
    avisos,
    erro: (caminho, msg) => {
      if (erros.length < 200) erros.push(`${caminho}: ${msg}`);
    },
    aviso: (caminho, msg) => {
      if (avisos.length < 200) avisos.push(`${caminho}: ${msg}`);
    },
  };
}

function camposDesconhecidos(ctx, obj, permitidos, caminho) {
  for (const k of Object.keys(obj)) {
    if (!permitidos.includes(k)) ctx.aviso(caminho, `campo "${k}" desconhecido (será ignorado)`);
  }
}

function texto(ctx, obj, campo, caminho, { obrigatorio = true, max = LIMITES.texto } = {}) {
  const v = obj[campo];
  if (v === undefined || v === null || v === '') {
    if (obrigatorio) ctx.erro(`${caminho}.${campo}`, 'obrigatório (texto)');
    return undefined;
  }
  if (!isStr(v)) {
    ctx.erro(`${caminho}.${campo}`, 'deve ser um texto não vazio');
    return undefined;
  }
  if (v.length > max) ctx.erro(`${caminho}.${campo}`, `texto longo demais (máximo ${max} caracteres)`);
  return v.trim();
}

function listaTextos(ctx, obj, campo, caminho, { obrigatorio = true, min = 1, max = LIMITES.respostas, unicos = false } = {}) {
  const v = obj[campo];
  if (v === undefined || v === null) {
    if (obrigatorio) ctx.erro(`${caminho}.${campo}`, 'obrigatório (lista de textos)');
    return undefined;
  }
  if (!Array.isArray(v)) {
    ctx.erro(`${caminho}.${campo}`, 'deve ser uma lista');
    return undefined;
  }
  if (v.length < min) ctx.erro(`${caminho}.${campo}`, `precisa de pelo menos ${min} item(ns)`);
  if (v.length > max) ctx.erro(`${caminho}.${campo}`, `no máximo ${max} itens`);
  const out = [];
  v.forEach((s, i) => {
    if (!isStr(s)) ctx.erro(`${caminho}.${campo}[${i}]`, 'deve ser um texto não vazio');
    else if (s.length > LIMITES.texto) ctx.erro(`${caminho}.${campo}[${i}]`, 'texto longo demais');
    else out.push(s.trim());
  });
  if (unicos) {
    const vistos = new Set();
    out.forEach((s, i) => {
      const k = s.toLowerCase();
      if (vistos.has(k)) ctx.erro(`${caminho}.${campo}[${i}]`, `opção repetida ("${s}")`);
      vistos.add(k);
    });
  }
  return out;
}

function indiceCorreta(ctx, obj, caminho, opcoes) {
  const c = obj.correta;
  if (!Number.isInteger(c)) {
    ctx.erro(`${caminho}.correta`, 'deve ser o índice (0, 1, 2…) da opção correta');
    return 0;
  }
  if (opcoes && (c < 0 || c >= opcoes.length)) ctx.erro(`${caminho}.correta`, `índice ${c} fora das opções (0 a ${opcoes.length - 1})`);
  return c;
}

function validarId(ctx, v, caminho, vistos) {
  if (!isStr(v) || !ID_RE.test(v)) {
    ctx.erro(`${caminho}.id`, 'use letras minúsculas, números e hífens (ex.: "en-a2-passado-simples"), até 80 caracteres');
    return null;
  }
  if (vistos) {
    if (vistos.has(v)) ctx.erro(`${caminho}.id`, `id "${v}" repetido`);
    vistos.add(v);
  }
  return v;
}

function validarOpcoes(ctx, ex, caminho) {
  const opcoes = listaTextos(ctx, ex, 'opcoes', caminho, { min: 2, max: LIMITES.opcoes, unicos: true });
  const correta = indiceCorreta(ctx, ex, caminho, opcoes);
  return { opcoes, correta };
}

function validarExercicio(ctx, ex, caminho, vistos) {
  if (!isObj(ex)) {
    ctx.erro(caminho, 'deve ser um objeto');
    return null;
  }
  const id = validarId(ctx, ex.id, caminho, vistos);
  const tipo = ex.tipo;
  if (!TIPOS_EXERCICIO.includes(tipo)) {
    ctx.erro(`${caminho}.tipo`, `tipo inválido "${tipo}". Use um destes: ${TIPOS_EXERCICIO.join(', ')}`);
    return null;
  }
  camposDesconhecidos(ctx, ex, [...CAMPOS.comuns, ...CAMPOS[tipo]], caminho);
  let habilidade = ex.habilidade ?? HABILIDADE_PADRAO[tipo];
  if (!HABILIDADES.includes(habilidade)) {
    ctx.erro(`${caminho}.habilidade`, `habilidade inválida. Use: ${HABILIDADES.join(', ')}`);
    habilidade = HABILIDADE_PADRAO[tipo];
  }
  const out = { id, tipo, habilidade };
  const opc = (campo, max = LIMITES.texto) => {
    const v = texto(ctx, ex, campo, caminho, { obrigatorio: false, max });
    if (v !== undefined) out[campo] = v;
  };

  switch (tipo) {
    case 'apresentacao':
      out.texto = texto(ctx, ex, 'texto', caminho, { max: LIMITES.curto });
      out.traducao = texto(ctx, ex, 'traducao', caminho, { max: LIMITES.curto });
      opc('nota');
      if (ex.revisar !== undefined && typeof ex.revisar !== 'boolean') ctx.erro(`${caminho}.revisar`, 'deve ser true ou false');
      out.revisar = ex.revisar !== false;
      break;
    case 'vocabulario': {
      if (!Array.isArray(ex.itens) || ex.itens.length === 0) {
        ctx.erro(`${caminho}.itens`, 'obrigatório: lista com pelo menos 1 palavra');
        break;
      }
      if (ex.itens.length > LIMITES.itens) ctx.erro(`${caminho}.itens`, `no máximo ${LIMITES.itens} palavras por exercício`);
      out.itens = ex.itens.map((it, i) => {
        const c = `${caminho}.itens[${i}]`;
        if (!isObj(it)) {
          ctx.erro(c, 'deve ser um objeto { termo, traducao }');
          return null;
        }
        camposDesconhecidos(ctx, it, ['termo', 'traducao', 'exemplo', 'exemploTraducao'], c);
        const item = { termo: texto(ctx, it, 'termo', c, { max: LIMITES.curto }), traducao: texto(ctx, it, 'traducao', c, { max: LIMITES.curto }) };
        const exemplo = texto(ctx, it, 'exemplo', c, { obrigatorio: false, max: LIMITES.curto });
        const exemploTraducao = texto(ctx, it, 'exemploTraducao', c, { obrigatorio: false, max: LIMITES.curto });
        if (exemplo) item.exemplo = exemplo;
        if (exemploTraducao) item.exemploTraducao = exemploTraducao;
        return item;
      });
      break;
    }
    case 'multipla': {
      out.enunciado = texto(ctx, ex, 'enunciado', caminho, { max: 1000 });
      opc('ouvir', 1000);
      Object.assign(out, validarOpcoes(ctx, ex, caminho));
      opc('explicacao');
      break;
    }
    case 'lacuna': {
      out.frase = texto(ctx, ex, 'frase', caminho, { max: 1000 });
      if (out.frase && out.frase.split(LACUNA).length !== 2) ctx.erro(`${caminho}.frase`, `precisa ter exatamente uma lacuna "${LACUNA}" (três sublinhados)`);
      out.respostas = listaTextos(ctx, ex, 'respostas', caminho);
      opc('traducao', 1000);
      opc('dica', 500);
      opc('explicacao');
      break;
    }
    case 'traducao': {
      out.origem = texto(ctx, ex, 'origem', caminho, { max: 1000 });
      if (!['para-alvo', 'para-portugues'].includes(ex.sentido)) ctx.erro(`${caminho}.sentido`, 'use "para-alvo" (do português para o idioma) ou "para-portugues"');
      out.sentido = ex.sentido === 'para-portugues' ? 'para-portugues' : 'para-alvo';
      out.respostas = listaTextos(ctx, ex, 'respostas', caminho);
      opc('dica', 500);
      opc('explicacao');
      break;
    }
    case 'ordenar': {
      out.resposta = texto(ctx, ex, 'resposta', caminho, { max: 400 });
      if (out.resposta && contarPalavras(out.resposta) < 2) ctx.erro(`${caminho}.resposta`, 'a frase precisa ter pelo menos 2 palavras');
      if (out.resposta && contarPalavras(out.resposta) > 16) ctx.aviso(`${caminho}.resposta`, 'frases com mais de 16 palavras ficam difíceis de montar no celular');
      opc('traducao', 1000);
      if (ex.extras !== undefined) out.extras = listaTextos(ctx, ex, 'extras', caminho, { obrigatorio: false, min: 0, max: 6 });
      opc('explicacao');
      break;
    }
    case 'ditado':
      out.texto = texto(ctx, ex, 'texto', caminho, { max: 400 });
      opc('traducao', 1000);
      break;
    case 'escuta': {
      out.ouvir = texto(ctx, ex, 'ouvir', caminho, { max: 1500 });
      out.pergunta = texto(ctx, ex, 'pergunta', caminho, { max: 1000 });
      Object.assign(out, validarOpcoes(ctx, ex, caminho));
      opc('explicacao');
      break;
    }
    case 'leitura': {
      out.texto = texto(ctx, ex, 'texto', caminho);
      opc('traducao');
      if (!Array.isArray(ex.perguntas) || ex.perguntas.length === 0) {
        ctx.erro(`${caminho}.perguntas`, 'obrigatório: lista com pelo menos 1 pergunta');
        break;
      }
      if (ex.perguntas.length > LIMITES.perguntas) ctx.erro(`${caminho}.perguntas`, `no máximo ${LIMITES.perguntas} perguntas`);
      out.perguntas = ex.perguntas.map((q, i) => {
        const c = `${caminho}.perguntas[${i}]`;
        if (!isObj(q)) {
          ctx.erro(c, 'deve ser um objeto { pergunta, opcoes, correta }');
          return null;
        }
        camposDesconhecidos(ctx, q, ['pergunta', 'opcoes', 'correta', 'explicacao'], c);
        const r = { pergunta: texto(ctx, q, 'pergunta', c, { max: 1000 }), ...validarOpcoes(ctx, q, c) };
        const e = texto(ctx, q, 'explicacao', c, { obrigatorio: false });
        if (e) r.explicacao = e;
        return r;
      });
      break;
    }
    case 'pronuncia':
      out.texto = texto(ctx, ex, 'texto', caminho, { max: 200 });
      if (out.texto && contarPalavras(out.texto) > LIMITES.palavrasPronuncia)
        ctx.aviso(`${caminho}.texto`, `frase com mais de ${LIMITES.palavrasPronuncia} palavras: o OpenPronounce avalia melhor frases curtas (até ~10 palavras)`);
      opc('traducao', 1000);
      opc('foco', 500);
      break;
    case 'escrita':
      out.proposta = texto(ctx, ex, 'proposta', caminho, { max: 1500 });
      if (ex.minPalavras !== undefined) {
        if (!Number.isInteger(ex.minPalavras) || ex.minPalavras < 1 || ex.minPalavras > 500) ctx.erro(`${caminho}.minPalavras`, 'deve ser um número inteiro de 1 a 500');
        else out.minPalavras = ex.minPalavras;
      }
      opc('dica', 500);
      break;
  }
  return out;
}

/** Valida um módulo. Usado nos pacotes e no conteúdo que já vem com o app. */
export function validarModulo(ctx, m, caminho, { idioma, vistosModulos } = {}) {
  if (!isObj(m)) {
    ctx.erro(caminho, 'deve ser um objeto');
    return null;
  }
  camposDesconhecidos(ctx, m, CAMPOS.modulo, caminho);
  const out = { id: validarId(ctx, m.id, caminho, vistosModulos) };
  if (!IDIOMAS.includes(m.idioma)) ctx.erro(`${caminho}.idioma`, `use "en" (inglês) ou "it" (italiano)`);
  else if (idioma && m.idioma !== idioma) ctx.erro(`${caminho}.idioma`, `o módulo é "${m.idioma}", mas o pacote é "${idioma}"`);
  out.idioma = m.idioma;
  if (!NIVEIS.includes(m.nivel)) ctx.erro(`${caminho}.nivel`, `use um nível do QECR: ${NIVEIS.join(', ')}`);
  out.nivel = m.nivel;
  out.titulo = texto(ctx, m, 'titulo', caminho, { max: 120 });
  out.descricao = texto(ctx, m, 'descricao', caminho, { max: 1000 });
  if (m.objetivos !== undefined) out.objetivos = listaTextos(ctx, m, 'objetivos', caminho, { obrigatorio: false, min: 0, max: 12 });
  if (m.habilidades !== undefined) {
    if (!Array.isArray(m.habilidades) || m.habilidades.some((h) => !HABILIDADES.includes(h)))
      ctx.erro(`${caminho}.habilidades`, `lista com algumas destas: ${HABILIDADES.join(', ')}`);
    else out.habilidades = [...new Set(m.habilidades)];
  }
  if (m.ordem !== undefined) {
    if (typeof m.ordem !== 'number' || !Number.isFinite(m.ordem)) ctx.erro(`${caminho}.ordem`, 'deve ser um número');
    else out.ordem = m.ordem;
  }
  if (!Array.isArray(m.licoes) || m.licoes.length === 0) {
    ctx.erro(`${caminho}.licoes`, 'obrigatório: lista com pelo menos 1 lição');
    out.licoes = [];
    return out;
  }
  if (m.licoes.length > LIMITES.licoes) ctx.erro(`${caminho}.licoes`, `no máximo ${LIMITES.licoes} lições por módulo`);
  const vistosLicoes = new Set();
  out.licoes = m.licoes.map((l, i) => {
    const c = `${caminho}.licoes[${i}]`;
    if (!isObj(l)) {
      ctx.erro(c, 'deve ser um objeto');
      return null;
    }
    camposDesconhecidos(ctx, l, CAMPOS.licao, c);
    const licao = { id: validarId(ctx, l.id, c, vistosLicoes), titulo: texto(ctx, l, 'titulo', c, { max: 120 }) };
    const explicacao = texto(ctx, l, 'explicacao', c, { obrigatorio: false });
    if (explicacao) licao.explicacao = explicacao;
    if (!Array.isArray(l.exercicios) || l.exercicios.length === 0) {
      ctx.erro(`${c}.exercicios`, 'obrigatório: lista com pelo menos 1 exercício');
      licao.exercicios = [];
      return licao;
    }
    if (l.exercicios.length > LIMITES.exercicios) ctx.erro(`${c}.exercicios`, `no máximo ${LIMITES.exercicios} exercícios por lição`);
    const vistosEx = new Set();
    licao.exercicios = l.exercicios.map((ex, j) => validarExercicio(ctx, ex, `${c}.exercicios[${j}]`, vistosEx));
    return licao;
  });
  return out;
}

function validarAvaliacao(ctx, a, caminho) {
  if (!isObj(a)) {
    ctx.erro(caminho, 'deve ser um objeto');
    return undefined;
  }
  camposDesconhecidos(ctx, a, CAMPOS.avaliacao, caminho);
  const out = { resumo: texto(ctx, a, 'resumo', caminho) };
  if (a.nivelEstimado !== undefined) {
    if (!NIVEIS.includes(a.nivelEstimado)) ctx.erro(`${caminho}.nivelEstimado`, `use: ${NIVEIS.join(', ')}`);
    else out.nivelEstimado = a.nivelEstimado;
  }
  for (const k of ['pontosFortes', 'aMelhorar', 'proximosPassos']) {
    if (a[k] !== undefined) out[k] = listaTextos(ctx, a, k, caminho, { obrigatorio: false, min: 0, max: 20 });
  }
  if (a.modulos !== undefined) {
    if (!Array.isArray(a.modulos)) ctx.erro(`${caminho}.modulos`, 'deve ser uma lista');
    else
      out.modulos = a.modulos.map((m, i) => {
        const c = `${caminho}.modulos[${i}]`;
        if (!isObj(m)) {
          ctx.erro(c, 'deve ser um objeto { id, nota, comentario }');
          return null;
        }
        camposDesconhecidos(ctx, m, ['id', 'nota', 'comentario'], c);
        const r = { id: isStr(m.id) ? m.id.trim() : (ctx.erro(`${c}.id`, 'obrigatório'), ''), comentario: texto(ctx, m, 'comentario', c, { max: 2000 }) };
        if (m.nota !== undefined) {
          if (typeof m.nota !== 'number' || m.nota < 0 || m.nota > 10) ctx.erro(`${c}.nota`, 'deve ser um número de 0 a 10');
          else r.nota = m.nota;
        }
        return r;
      });
  }
  return out;
}

/**
 * Valida um pacote de módulos.
 * Devolve { ok, erros, avisos, pacote } — `pacote` vem normalizado (textos sem espaços nas pontas,
 * habilidades preenchidas) quando não há erros.
 */
export function validarPacote(entrada) {
  const ctx = criarContexto();
  if (typeof entrada === 'string') {
    if (entrada.length > LIMITES.bytes) return { ok: false, erros: [`arquivo grande demais (máximo ${LIMITES.bytes / 1024 / 1024} MB)`], avisos: [], pacote: null };
    try {
      entrada = JSON.parse(entrada);
    } catch (e) {
      return { ok: false, erros: [`o arquivo não é um JSON válido (${e.message})`], avisos: [], pacote: null };
    }
  }
  if (!isObj(entrada)) return { ok: false, erros: ['o arquivo deve conter um objeto JSON { ... }'], avisos: [], pacote: null };
  const p = entrada;
  if (p.formato === 'linguas.resultados')
    return { ok: false, erros: ['este é um arquivo de RESULTADOS exportado pelo app. Para importar, use um PACOTE de módulos (formato "linguas.pacote").'], avisos: [], pacote: null };
  if (p.formato !== FORMATO_PACOTE) ctx.erro('formato', `deve ser "${FORMATO_PACOTE}"`);
  if (typeof p.versao === 'number' && p.versao > VERSAO_PACOTE) ctx.erro('versao', `versão ${p.versao} é mais nova que este app (aceita até ${VERSAO_PACOTE}). Atualize o app.`);
  else if (p.versao !== VERSAO_PACOTE) ctx.erro('versao', `deve ser ${VERSAO_PACOTE}`);
  camposDesconhecidos(ctx, p, CAMPOS.pacote, 'pacote');
  const out = { formato: FORMATO_PACOTE, versao: VERSAO_PACOTE, id: validarId(ctx, p.id, 'pacote') };
  if (!IDIOMAS.includes(p.idioma)) ctx.erro('idioma', 'use "en" (inglês) ou "it" (italiano)');
  out.idioma = p.idioma;
  out.titulo = texto(ctx, p, 'titulo', 'pacote', { max: 160 });
  out.criadoEm = texto(ctx, p, 'criadoEm', 'pacote', { max: 40 });
  if (out.criadoEm && Number.isNaN(Date.parse(out.criadoEm))) ctx.erro('pacote.criadoEm', 'use uma data no formato ISO, ex.: "2026-12-12"');
  for (const k of ['autor', 'baseadoEm']) {
    const v = texto(ctx, p, k, 'pacote', { obrigatorio: false, max: 200 });
    if (v) out[k] = v;
  }
  const descricao = texto(ctx, p, 'descricao', 'pacote', { obrigatorio: false, max: 2000 });
  if (descricao) out.descricao = descricao;
  if (p.avaliacao !== undefined) out.avaliacao = validarAvaliacao(ctx, p.avaliacao, 'pacote.avaliacao');
  if (!Array.isArray(p.modulos) || p.modulos.length === 0) {
    ctx.erro('pacote.modulos', 'obrigatório: lista com pelo menos 1 módulo');
  } else {
    if (p.modulos.length > LIMITES.modulos) ctx.erro('pacote.modulos', `no máximo ${LIMITES.modulos} módulos por pacote`);
    const vistos = new Set();
    out.modulos = p.modulos.map((m, i) => validarModulo(ctx, m, `modulos[${i}]`, { idioma: IDIOMAS.includes(p.idioma) ? p.idioma : undefined, vistosModulos: vistos }));
  }
  const ok = ctx.erros.length === 0;
  return { ok, erros: ctx.erros, avisos: ctx.avisos, pacote: ok ? out : null };
}

/** Valida uma lista de módulos soltos (conteúdo que vem com o app). */
export function validarModulos(modulos) {
  const ctx = criarContexto();
  const vistos = new Set();
  const out = modulos.map((m, i) => validarModulo(ctx, m, `modulos[${i}]`, { vistosModulos: vistos }));
  return { ok: ctx.erros.length === 0, erros: ctx.erros, avisos: ctx.avisos, modulos: out };
}

/** Chave única de uma lição no progresso: "moduloId/licaoId". */
export const chaveLicao = (moduloId, licaoId) => `${moduloId}/${licaoId}`;
