// Esquema (JSON Schema) do pacote de módulos e as instruções para quem avalia os resultados.
// Vai embutido em cada exportação, para que o arquivo de resultados se explique sozinho,
// e também é gravado em docs/esquema-pacote.schema.json (npm run schema).
import { HABILIDADES, IDIOMAS, NIVEIS, LIMITES } from './pacote.mjs';

const texto = (max, description) => ({ type: 'string', minLength: 1, maxLength: max, ...(description ? { description } : {}) });
const id = { type: 'string', pattern: '^[a-z0-9][a-z0-9-]{0,79}$', description: 'letras minúsculas, números e hífens' };
const opcoes = { type: 'array', items: texto(1000), minItems: 2, maxItems: LIMITES.opcoes, uniqueItems: true, description: 'o app embaralha as opções na tela' };
const correta = { type: 'integer', minimum: 0, maximum: LIMITES.opcoes - 1, description: 'índice (a partir de 0) da opção correta dentro de "opcoes"' };
const respostas = { type: 'array', items: texto(1000), minItems: 1, maxItems: LIMITES.respostas, description: 'todas as respostas aceitas; o app ignora maiúsculas, pontuação final e contrações do inglês' };

function exercicio(tipo, descricao, props, obrigatorios) {
  return {
    type: 'object',
    description: descricao,
    properties: { id, tipo: { const: tipo }, habilidade: { enum: HABILIDADES }, ...props },
    required: ['id', 'tipo', ...obrigatorios],
    additionalProperties: false,
  };
}

export const ESQUEMA_PACOTE = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://github.com/lucasaraujosgc-hue/linguas/docs/esquema-pacote.schema.json',
  title: 'Pacote de módulos da Academia de Línguas (formato linguas.pacote, versão 1)',
  type: 'object',
  required: ['formato', 'versao', 'id', 'idioma', 'titulo', 'criadoEm', 'modulos'],
  additionalProperties: false,
  properties: {
    formato: { const: 'linguas.pacote' },
    versao: { const: 1 },
    id: { ...id, description: 'id do pacote, ex.: "en-2026-12-20-a2"' },
    idioma: { enum: IDIOMAS, description: '"en" = inglês, "it" = italiano' },
    titulo: texto(160),
    criadoEm: { type: 'string', description: 'data ISO, ex.: "2026-12-20"' },
    autor: texto(200),
    baseadoEm: texto(200, 'data/hora da exportação de resultados que originou o pacote'),
    descricao: texto(2000),
    avaliacao: { $ref: '#/$defs/avaliacao' },
    modulos: { type: 'array', minItems: 1, maxItems: LIMITES.modulos, items: { $ref: '#/$defs/modulo' } },
  },
  $defs: {
    avaliacao: {
      type: 'object',
      description: 'avaliação do professor, mostrada no app (tela Progresso e na página de cada módulo)',
      required: ['resumo'],
      additionalProperties: false,
      properties: {
        resumo: texto(LIMITES.texto),
        nivelEstimado: { enum: NIVEIS, description: 'nível atual estimado; o app passa a usar este nível' },
        pontosFortes: { type: 'array', items: texto(LIMITES.texto), maxItems: 20 },
        aMelhorar: { type: 'array', items: texto(LIMITES.texto), maxItems: 20 },
        proximosPassos: { type: 'array', items: texto(LIMITES.texto), maxItems: 20 },
        modulos: {
          type: 'array',
          description: 'nota (0 a 10) e comentário de cada módulo já feito (ids de módulos anteriores)',
          items: {
            type: 'object',
            required: ['id', 'comentario'],
            additionalProperties: false,
            properties: { id: { type: 'string' }, nota: { type: 'number', minimum: 0, maximum: 10 }, comentario: texto(2000) },
          },
        },
      },
    },
    modulo: {
      type: 'object',
      required: ['id', 'idioma', 'nivel', 'titulo', 'descricao', 'licoes'],
      additionalProperties: false,
      properties: {
        id: { ...id, description: 'único entre todos os pacotes; um id já existente substitui o módulo antigo' },
        idioma: { enum: IDIOMAS, description: 'igual ao do pacote' },
        nivel: { enum: NIVEIS },
        titulo: texto(120),
        descricao: texto(1000),
        objetivos: { type: 'array', items: texto(LIMITES.texto), maxItems: 12 },
        habilidades: { type: 'array', items: { enum: HABILIDADES }, uniqueItems: true },
        ordem: { type: 'number', description: 'ordem dentro do pacote (menor primeiro)' },
        licoes: { type: 'array', minItems: 1, maxItems: LIMITES.licoes, items: { $ref: '#/$defs/licao' } },
      },
    },
    licao: {
      type: 'object',
      required: ['id', 'titulo', 'exercicios'],
      additionalProperties: false,
      properties: {
        id: { ...id, description: 'único dentro do módulo' },
        titulo: texto(120),
        explicacao: texto(LIMITES.texto, 'teoria curta em português; aceita **negrito**, *itálico* e listas com "- "'),
        exercicios: { type: 'array', minItems: 1, maxItems: LIMITES.exercicios, items: { $ref: '#/$defs/exercicio' } },
      },
    },
    exercicio: {
      oneOf: [
        exercicio('apresentacao', 'apresenta uma frase com áudio (sem nota); entra nas revisões se revisar != false', { texto: texto(LIMITES.curto), traducao: texto(LIMITES.curto), nota: texto(LIMITES.texto), revisar: { type: 'boolean' } }, ['texto', 'traducao']),
        exercicio(
          'vocabulario',
          'cartões de palavras com áudio (sem nota); todos entram nas revisões (repetição espaçada)',
          {
            itens: {
              type: 'array',
              minItems: 1,
              maxItems: LIMITES.itens,
              items: {
                type: 'object',
                required: ['termo', 'traducao'],
                additionalProperties: false,
                properties: { termo: texto(LIMITES.curto), traducao: texto(LIMITES.curto), exemplo: texto(LIMITES.curto), exemploTraducao: texto(LIMITES.curto) },
              },
            },
          },
          ['itens'],
        ),
        exercicio('multipla', 'múltipla escolha; "ouvir" (opcional) é lido em voz alta antes', { enunciado: texto(1000), ouvir: texto(1000), opcoes, correta, explicacao: texto(LIMITES.texto) }, ['enunciado', 'opcoes', 'correta']),
        exercicio('lacuna', 'completar a lacuna "___" digitando', { frase: texto(1000, 'com exatamente uma lacuna "___"'), respostas, traducao: texto(1000), dica: texto(500), explicacao: texto(LIMITES.texto) }, ['frase', 'respostas']),
        exercicio('traducao', 'traduzir digitando', { origem: texto(1000), sentido: { enum: ['para-alvo', 'para-portugues'] }, respostas, dica: texto(500), explicacao: texto(LIMITES.texto) }, ['origem', 'sentido', 'respostas']),
        exercicio('ordenar', 'montar a frase tocando nas palavras embaralhadas', { resposta: texto(400), traducao: texto(1000), extras: { type: 'array', items: texto(100), maxItems: 6, description: 'palavras que sobram (distratores)' }, explicacao: texto(LIMITES.texto) }, ['resposta']),
        exercicio('ditado', 'ouvir (voz do navegador) e escrever o que ouviu', { texto: texto(400), traducao: texto(1000) }, ['texto']),
        exercicio('escuta', 'compreensão auditiva: o texto "ouvir" não aparece na tela', { ouvir: texto(1500), pergunta: texto(1000), opcoes, correta, explicacao: texto(LIMITES.texto) }, ['ouvir', 'pergunta', 'opcoes', 'correta']),
        exercicio(
          'leitura',
          'texto com perguntas de múltipla escolha',
          {
            texto: texto(LIMITES.texto),
            traducao: texto(LIMITES.texto),
            perguntas: {
              type: 'array',
              minItems: 1,
              maxItems: LIMITES.perguntas,
              items: { type: 'object', required: ['pergunta', 'opcoes', 'correta'], additionalProperties: false, properties: { pergunta: texto(1000), opcoes, correta, explicacao: texto(LIMITES.texto) } },
            },
          },
          ['texto', 'perguntas'],
        ),
        exercicio('pronuncia', 'ler a frase em voz alta; o OpenPronounce dá a nota (até ~10 palavras)', { texto: texto(200), traducao: texto(1000), foco: texto(500, 'o som trabalhado, ex.: "th em think"') }, ['texto']),
        exercicio('escrita', 'texto livre (sem nota automática): volta na próxima exportação para correção', { proposta: texto(1500), minPalavras: { type: 'integer', minimum: 1, maximum: 500 }, dica: texto(500) }, ['proposta']),
      ],
    },
  },
};

export const EXEMPLO_PACOTE = {
  formato: 'linguas.pacote',
  versao: 1,
  id: 'en-exemplo-a1',
  idioma: 'en',
  titulo: 'Exemplo mínimo',
  criadoEm: '2026-12-12',
  autor: 'Claude',
  modulos: [
    {
      id: 'en-a1-exemplo-to-be',
      idioma: 'en',
      nivel: 'A1',
      titulo: 'O verbo to be',
      descricao: 'Am, is, are no presente.',
      licoes: [
        {
          id: 'afirmativa',
          titulo: 'Frases afirmativas',
          explicacao: 'Use **am** com I, **is** com he/she/it e **are** com you/we/they.',
          exercicios: [
            { id: 'ap1', tipo: 'apresentacao', texto: 'She is my sister.', traducao: 'Ela é minha irmã.' },
            { id: 'm1', tipo: 'multipla', enunciado: 'They ___ from Brazil.', opcoes: ['are', 'is', 'am'], correta: 0 },
            { id: 'p1', tipo: 'pronuncia', texto: 'We are happy to be here.', traducao: 'Estamos felizes por estar aqui.' },
          ],
        },
      ],
    },
  ],
};

export const INSTRUCOES_AVALIADOR = `Você é o professor de idiomas de um aluno brasileiro (português do Brasil) que estuda INGLÊS e ITALIANO no app "Academia de Línguas". Este arquivo traz tudo o que ele fez desde o início: testes de nivelamento, notas e erros de cada lição, notas de pronúncia do OpenPronounce, textos livres e estatísticas das revisões.

O QUE ENTREGAR
1. Uma avaliação em português, por idioma: nível estimado (QECR), pontos fortes, pontos a melhorar e uma nota de 0 a 10 com um comentário concreto para cada módulo feito desde a última avaliação. Corrija os textos livres (campo "escrita"), mostrando o erro, a forma correta e o porquê.
2. Um PACOTE NOVO por idioma, em JSON no formato "linguas.pacote" descrito em "formatoDoPacote" (JSON Schema). Preencha "avaliacao" (resumo, nivelEstimado, pontosFortes, aMelhorar, proximosPassos e modulos com { id, nota, comentario } dos módulos avaliados), "baseadoEm" com o valor de "exportadoEm" deste arquivo e "autor": "Claude".
3. Entregue cada pacote como arquivo .json para download (nome: linguas-pacote-<idioma>-<AAAA-MM-DD>.json) ou, se não for possível, num bloco de código só com o JSON, sem comentários.

COMO MONTAR OS MÓDULOS
- De 2 a 4 módulos por pacote, cada um com 2 a 5 lições de 8 a 15 exercícios variados. Toda lição deve ter pelo menos um exercício de pronúncia e um de escuta ou ditado.
- Nível: a maior parte no nível atual; cerca de 20% revisando os pontos fracos encontrados; suba um degrau quando a média do nível passar de 85%.
- Use os erros registrados ("erros", "respostasErradas"), os sons problemáticos da pronúncia ("sonsProblematicos") e as correções da escrita para escolher o conteúdo. Pares mínimos são ótimos para os sons trocados.
- Enunciados, explicações e traduções em português do Brasil; frases, textos e áudios no idioma estudado (inglês americano por padrão; italiano padrão).
- Ids únicos com letras minúsculas, números e hífens, com prefixo de idioma, nível e data (ex.: "en-a2-2027-01-10-passado"). Para refazer um módulo antigo, reutilize o id dele: o app substitui o módulo e mantém o histórico das lições com o mesmo id.
- Em "respostas" (lacuna e tradução), liste todas as variações corretas comuns. O app já ignora maiúsculas, pontuação no fim e contrações do inglês (I'm = I am).
- O app embaralha as opções: não use "todas as anteriores". "correta" é o índice dentro da lista "opcoes" como você a escreveu.
- "lacuna" precisa de exatamente um "___". Frases de "pronuncia" com até 10 palavras.
- Palavras de "vocabulario" e frases de "apresentacao" entram nas revisões diárias (repetição espaçada).
- Exercícios "escrita" não têm nota automática: o texto do aluno volta na próxima exportação para você corrigir.

COMO LER OS DADOS
- Notas de lições vão de 0 a 1 (melhor e última tentativa). "porHabilidade" soma acertos por habilidade.
- Pronúncia (OpenPronounce): 0 a 100, em que uma boa leitura de aprendiz fica perto de 80 e um nativo lendo com calma também fica perto de 80, não de 100. Abaixo de 60 merece atenção. "confiavel": false indica gravação ruim ou frase diferente da esperada; não pese essas notas. "fonte": "navegador" é uma estimativa feita pelo reconhecimento de voz do navegador, menos precisa.
- Nivelamento: "indice" vai de 0 a 5 (soma do aproveitamento em A1, A2, B1, B2 e C1).`;
