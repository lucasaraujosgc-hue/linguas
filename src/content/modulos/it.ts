// Módulo inicial de italiano que vem com o app: mostra todos os tipos de exercício.
// Os próximos módulos chegam em pacotes JSON gerados a partir dos seus resultados.
import type { Modulo } from '../../../shared/pacote.mjs';

export const MODULO_IT: Modulo = {
  id: 'base-it-a1-primi-passi',
  idioma: 'it',
  nivel: 'A1',
  ordem: 0,
  titulo: 'Primi passi',
  descricao: 'Cumprimentos, apresentações e o verbo essere. Serve também para testar o áudio e o microfone.',
  objetivos: ['Cumprimentar e se apresentar', 'Conjugar o verbo essere', 'Testar a voz do navegador e a gravação da pronúncia'],
  habilidades: ['vocabulario', 'gramatica', 'escuta', 'pronuncia', 'escrita'],
  licoes: [
    {
      id: 'saluti',
      titulo: 'Saluti e presentazioni',
      explicacao:
        '**Ciao** serve para chegar e para sair (informal). **Buongiorno** vale até a tarde e **buonasera** a partir do fim da tarde. Para se apresentar: **Mi chiamo Lucas** ou **Sono Lucas**. Ao conhecer alguém: **Piacere!**',
      exercicios: [
        {
          id: 'vocab',
          tipo: 'vocabulario',
          itens: [
            { termo: 'ciao', traducao: 'oi; tchau (informal)' },
            { termo: 'buongiorno', traducao: 'bom dia' },
            { termo: 'buonasera', traducao: 'boa tarde, boa noite (ao chegar)' },
            { termo: 'arrivederci', traducao: 'até logo' },
            { termo: 'piacere', traducao: 'prazer (em conhecer)' },
            { termo: 'grazie', traducao: 'obrigado, obrigada' },
            { termo: 'per favore', traducao: 'por favor', exemplo: 'Un caffè, per favore.', exemploTraducao: 'Um café, por favor.' },
          ],
        },
        { id: 'apres', tipo: 'apresentacao', texto: 'Ciao, mi chiamo Lucas. Piacere!', traducao: 'Oi, eu me chamo Lucas. Prazer!' },
        {
          id: 'escuta-chiara',
          tipo: 'escuta',
          ouvir: 'Buongiorno! Sono Chiara e sono di Napoli.',
          pergunta: 'De onde Chiara é?',
          opcoes: ['De Nápoles', 'De Roma', 'De Milão', 'De Veneza'],
          correta: 0,
        },
        {
          id: 'resposta-come-stai',
          tipo: 'multipla',
          habilidade: 'vocabulario',
          enunciado: 'Qual é uma boa resposta para "Come stai?"',
          ouvir: 'Come stai?',
          opcoes: ['Sto bene, grazie.', 'Mi chiamo Lucas.', 'Sono brasiliano.', 'Piacere.'],
          correta: 0,
          explicacao: '"Come stai?" pergunta como você está. As outras respostas dizem seu nome, sua nacionalidade ou são um cumprimento.',
        },
        { id: 'lacuna-chiamo', tipo: 'lacuna', frase: 'Mi ___ Lucas.', respostas: ['chiamo'], traducao: 'Eu me chamo Lucas.' },
        { id: 'ordenar-dove', tipo: 'ordenar', resposta: 'Di dove sei?', traducao: 'De onde você é?' },
        { id: 'ditado-stai', tipo: 'ditado', texto: 'Come stai oggi?', traducao: 'Como você está hoje?' },
        {
          id: 'traduzir-brasileiro',
          tipo: 'traducao',
          origem: 'Eu sou brasileiro.',
          sentido: 'para-alvo',
          respostas: ['Sono brasiliano.', 'Io sono brasiliano.', 'Sono brasiliana.', 'Io sono brasiliana.'],
        },
        { id: 'pron-piacere', tipo: 'pronuncia', texto: 'Piacere di conoscerti.', traducao: 'Prazer em te conhecer.', foco: 'o "sc" de "conoscerti", que soa como o "ch" de "chá"' },
        { id: 'escrita-apres', tipo: 'escrita', proposta: 'Escreva 2 ou 3 frases em italiano se apresentando: seu nome e de onde você é.', minPalavras: 10 },
      ],
    },
    {
      id: 'verbo-essere',
      titulo: 'Il verbo essere',
      explicacao:
        '**io sono** · **tu sei** · **lui / lei è** · **noi siamo** · **voi siete** · **loro sono**.\n- O sujeito costuma ficar oculto: *Sono brasiliano* (Sou brasileiro).\n- **è** (verbo, com acento) é diferente de **e** (conjunção "e").',
      exercicios: [
        { id: 'm-lei', tipo: 'multipla', enunciado: 'Lei ___ mia sorella.', opcoes: ['è', 'sono', 'sei'], correta: 0 },
        { id: 'm-noi', tipo: 'multipla', enunciado: 'Noi ___ brasiliani.', opcoes: ['siamo', 'siete', 'sono'], correta: 0 },
        { id: 'l-tu', tipo: 'lacuna', frase: 'Tu ___ molto gentile.', respostas: ['sei'] },
        { id: 'l-voi', tipo: 'lacuna', frase: 'Voi ___ di Roma?', respostas: ['siete'] },
        { id: 't-stanco', tipo: 'traducao', origem: 'Lui è stanco.', sentido: 'para-portugues', respostas: ['Ele está cansado.'] },
        { id: 'o-insegnante', tipo: 'ordenar', resposta: 'Sei un insegnante?', traducao: 'Você é professor?', extras: ['è'] },
        {
          id: 'e-marco',
          tipo: 'escuta',
          ouvir: "Ciao, sono Marco. Sono medico e ho trent'anni.",
          pergunta: 'Qual é a profissão do Marco?',
          opcoes: ['Médico', 'Professor', 'Engenheiro', 'Estudante'],
          correta: 0,
        },
        { id: 'd-felici', tipo: 'ditado', texto: 'Siamo molto felici oggi.', traducao: 'Estamos muito felizes hoje.' },
        { id: 'p-amici', tipo: 'pronuncia', texto: 'Loro sono i miei migliori amici.', traducao: 'Eles são os meus melhores amigos.', foco: 'o "gli" de "migliori" (parecido com o "lh" de "melhor")' },
        {
          id: 'leitura-ana',
          tipo: 'leitura',
          texto: 'Questa è Ana. È brasiliana, ma abita a Roma. È infermiera. Suo fratello è studente. Sono molto felici in Italia.',
          perguntas: [
            { pergunta: 'Qual é a profissão da Ana?', opcoes: ['Enfermeira', 'Estudante', 'Médica', 'Professora'], correta: 0 },
            { pergunta: 'Onde Ana mora?', opcoes: ['Em Roma', 'No Brasil', 'Em Milão', 'Em Lisboa'], correta: 0 },
          ],
        },
      ],
    },
  ],
};
