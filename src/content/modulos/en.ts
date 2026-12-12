// Módulo inicial de inglês que vem com o app: mostra todos os tipos de exercício.
// Os próximos módulos chegam em pacotes JSON gerados a partir dos seus resultados.
import type { Modulo } from '../../../shared/pacote.mjs';

export const MODULO_EN: Modulo = {
  id: 'base-en-a1-primeiros-passos',
  idioma: 'en',
  nivel: 'A1',
  ordem: 0,
  titulo: 'Primeiros passos',
  descricao: 'Cumprimentos, apresentações e o verbo to be. Serve também para testar o áudio e o microfone.',
  objetivos: ['Cumprimentar e se apresentar', 'Usar am, is e are', 'Testar a voz do navegador e a gravação da pronúncia'],
  habilidades: ['vocabulario', 'gramatica', 'escuta', 'pronuncia', 'escrita'],
  licoes: [
    {
      id: 'cumprimentos',
      titulo: 'Cumprimentos e apresentações',
      explicacao:
        'Para cumprimentar: **Hello** (neutro), **Hi** (informal), **Good morning / afternoon / evening**. Para se apresentar: **I\'m Lucas** ou **My name is Lucas**. Ao conhecer alguém: **Nice to meet you**.',
      exercicios: [
        {
          id: 'vocab',
          tipo: 'vocabulario',
          itens: [
            { termo: 'hello', traducao: 'olá' },
            { termo: 'good morning', traducao: 'bom dia' },
            { termo: 'good evening', traducao: 'boa noite (ao chegar)', exemplo: 'Good evening, everyone!', exemploTraducao: 'Boa noite, pessoal!' },
            { termo: 'goodbye', traducao: 'tchau, até logo' },
            { termo: 'see you later', traducao: 'até mais' },
            { termo: 'nice to meet you', traducao: 'prazer em conhecer você' },
          ],
        },
        { id: 'apres', tipo: 'apresentacao', texto: "Hi, I'm Lucas. Nice to meet you.", traducao: 'Oi, eu sou o Lucas. Prazer em conhecer você.' },
        {
          id: 'escuta-kate',
          tipo: 'escuta',
          ouvir: "Good morning! My name is Kate and I'm from Canada.",
          pergunta: 'De onde Kate é?',
          opcoes: ['Do Canadá', 'Dos Estados Unidos', 'Da Inglaterra', 'Da Austrália'],
          correta: 0,
        },
        {
          id: 'resposta-how-are-you',
          tipo: 'multipla',
          habilidade: 'vocabulario',
          enunciado: 'Qual é uma boa resposta para "How are you?"',
          ouvir: 'How are you?',
          opcoes: ["I'm fine, thanks.", "I'm Lucas.", "I'm from Brazil.", 'Nice to meet you.'],
          correta: 0,
          explicacao: '"How are you?" pergunta como você está. As outras respostas dizem seu nome, sua origem ou são um cumprimento.',
        },
        { id: 'lacuna-meet', tipo: 'lacuna', frase: 'Nice to ___ you.', respostas: ['meet'], traducao: 'Prazer em conhecer você.' },
        { id: 'ordenar-where', tipo: 'ordenar', resposta: 'Where are you from?', traducao: 'De onde você é?' },
        { id: 'ditado-how', tipo: 'ditado', texto: 'How are you today?', traducao: 'Como você está hoje?' },
        { id: 'traduzir-brasil', tipo: 'traducao', origem: 'Eu sou do Brasil.', sentido: 'para-alvo', respostas: ['I am from Brazil.', 'I come from Brazil.'] },
        { id: 'pron-meet', tipo: 'pronuncia', texto: 'Nice to meet you.', traducao: 'Prazer em conhecer você.', foco: 'o "ee" longo de "meet"' },
        { id: 'escrita-apres', tipo: 'escrita', proposta: 'Escreva 2 ou 3 frases em inglês se apresentando: seu nome e de onde você é.', minPalavras: 10 },
      ],
    },
    {
      id: 'verbo-to-be',
      titulo: 'O verbo to be',
      explicacao:
        '**I am** · **you are** · **he / she / it is** · **we are** · **they are**.\n- Na fala, use as contrações: *I\'m, you\'re, he\'s, she\'s, it\'s, we\'re, they\'re*.\n- Negativa: *I\'m not, he isn\'t, they aren\'t*.\n- Pergunta: inverta: *Are you a teacher?*',
      exercicios: [
        { id: 'm-she', tipo: 'multipla', enunciado: 'She ___ my sister.', opcoes: ['is', 'are', 'am'], correta: 0 },
        { id: 'm-we', tipo: 'multipla', enunciado: 'We ___ from Brazil.', opcoes: ['are', 'is', 'am'], correta: 0 },
        { id: 'l-i', tipo: 'lacuna', frase: 'I ___ a student.', respostas: ['am'], dica: 'Com "I" usamos sempre a mesma forma.' },
        { id: 'l-they', tipo: 'lacuna', frase: 'They ___ not at home.', respostas: ['are'] },
        { id: 't-tired', tipo: 'traducao', origem: 'He is tired.', sentido: 'para-portugues', respostas: ['Ele está cansado.'] },
        { id: 'o-teacher', tipo: 'ordenar', resposta: 'Are you a teacher?', traducao: 'Você é professor?', extras: ['is'] },
        {
          id: 'e-mark',
          tipo: 'escuta',
          ouvir: "Hello, I'm Mark. I'm a doctor and I'm thirty years old.",
          pergunta: 'Qual é a profissão do Mark?',
          opcoes: ['Médico', 'Professor', 'Engenheiro', 'Estudante'],
          correta: 0,
        },
        { id: 'd-happy', tipo: 'ditado', texto: 'We are very happy today.', traducao: 'Estamos muito felizes hoje.' },
        { id: 'p-friends', tipo: 'pronuncia', texto: 'They are my best friends.', traducao: 'Eles são meus melhores amigos.', foco: 'o "th" de "they" (língua entre os dentes)' },
        {
          id: 'leitura-ana',
          tipo: 'leitura',
          texto: 'This is Ana. She is from Brazil, but she lives in London. She is a nurse. Her brother is a student. They are very happy in England.',
          perguntas: [
            { pergunta: 'Qual é a profissão da Ana?', opcoes: ['Enfermeira', 'Estudante', 'Médica', 'Professora'], correta: 0 },
            { pergunta: 'Onde Ana mora?', opcoes: ['Em Londres', 'No Brasil', 'Em Nova York', 'Em Roma'], correta: 0 },
          ],
        },
      ],
    },
  ],
};
