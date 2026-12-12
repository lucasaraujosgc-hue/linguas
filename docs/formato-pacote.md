# Formato do pacote de módulos (`linguas.pacote`, versão 1)

O pacote é o arquivo JSON que você importa na tela **Progresso** para ganhar módulos novos. Ele é gerado na avaliação dos seus resultados (veja [ciclo-de-avaliacao.md](ciclo-de-avaliacao.md)) e o app confere tudo antes de importar: se algo estiver errado, ele mostra o caminho exato do problema, como `modulos[0].licoes[1].exercicios[3].correta: índice 4 fora das opções`.

- Esquema formal (JSON Schema): [esquema-pacote.schema.json](esquema-pacote.schema.json)
- Exemplos completos: [exemplos/pacote-exemplo-en.json](exemplos/pacote-exemplo-en.json) e [exemplos/pacote-exemplo-it.json](exemplos/pacote-exemplo-it.json)
- Validação no código: `shared/pacote.mjs` (a mesma no app e no servidor)

## Estrutura

```text
pacote
├── formato: "linguas.pacote"
├── versao: 1
├── id, idioma ("en" | "it"), titulo, criadoEm (data ISO)
├── autor?, baseadoEm?, descricao?
├── avaliacao?            ← avaliação do professor, mostrada no app
│   ├── resumo
│   ├── nivelEstimado?    ← A1…C2; o app passa a usar este nível
│   ├── pontosFortes?, aMelhorar?, proximosPassos?   (listas de textos)
│   └── modulos?: [{ id, nota? (0 a 10), comentario }]
└── modulos[]
    ├── id, idioma, nivel (A1…C2), titulo, descricao
    ├── objetivos?, habilidades?, ordem?
    └── licoes[]
        ├── id, titulo, explicacao?   ← teoria curta em português
        └── exercicios[]              ← veja os tipos abaixo
```

Regras gerais:

- **Ids** usam letras minúsculas, números e hífens (até 80 caracteres). O id do módulo precisa ser único entre todos os pacotes; ids de lições são únicos dentro do módulo e ids de exercícios, dentro da lição.
- Um módulo com um **id que já existe substitui** o antigo. As notas ficam guardadas pela chave `idDoModulo/idDaLicao`, então refazer um módulo com os mesmos ids mantém o histórico.
- Textos de explicação aceitam `**negrito**`, `*itálico*`, quebras de linha e listas com `- `.
- Todo exercício pode ter `habilidade`: `vocabulario`, `gramatica`, `escuta`, `leitura`, `escrita` ou `pronuncia`. Sem ela, vale a habilidade padrão do tipo.
- Nas múltiplas escolhas, **o app embaralha as opções**: `correta` é o índice (a partir de 0) dentro da lista como ela foi escrita. Não use "todas as anteriores".
- Nas respostas digitadas, o app ignora maiúsculas, espaços e pontuação no fim, e trata as contrações do inglês como a forma longa (`I'm` = `I am`, `don't` = `do not`). Acentos faltando contam como "quase certo". Mesmo assim, liste todas as variações corretas em `respostas`.
- Limites: 40 módulos por pacote, 30 lições por módulo, 60 exercícios por lição, 6 opções por pergunta, 3 MB por arquivo.
- Campos desconhecidos são ignorados (com aviso).

## Tipos de exercício

| Tipo | Para quê | Nota | Habilidade padrão |
|---|---|---|---|
| `apresentacao` | Mostra uma frase com áudio e tradução | não (entra nas revisões) | vocabulario |
| `vocabulario` | Cartões de palavras com áudio | não (entram nas revisões) | vocabulario |
| `multipla` | Múltipla escolha (com áudio opcional) | sim | gramatica |
| `lacuna` | Completar a lacuna digitando | sim | gramatica |
| `traducao` | Traduzir digitando | sim | escrita |
| `ordenar` | Montar a frase com as palavras embaralhadas | sim | gramatica |
| `ditado` | Ouvir e escrever | sim (proporcional às palavras certas) | escuta |
| `escuta` | Ouvir e responder (o texto não aparece) | sim | escuta |
| `leitura` | Texto com perguntas | sim (uma unidade por pergunta) | leitura |
| `pronuncia` | Ler em voz alta; nota do OpenPronounce | sim | pronuncia |
| `escrita` | Texto livre; volta na exportação para correção | não | escrita |

Uma lição é **concluída** com nota a partir de 60%. Lições só com exercícios sem nota são concluídas ao terminar.

### apresentacao

```json
{ "id": "ap1", "tipo": "apresentacao", "texto": "Nice to meet you.", "traducao": "Prazer em conhecer você.", "nota": "Resposta comum: *Nice to meet you too.*", "revisar": true }
```

`revisar: false` evita que a frase entre nas revisões.

### vocabulario

```json
{
  "id": "vocab",
  "tipo": "vocabulario",
  "itens": [
    { "termo": "went", "traducao": "foi (go)" },
    { "termo": "had", "traducao": "teve (have)", "exemplo": "I had a great day.", "exemploTraducao": "Tive um ótimo dia." }
  ]
}
```

### multipla

```json
{ "id": "m1", "tipo": "multipla", "enunciado": "She ___ my sister.", "opcoes": ["is", "are", "am"], "correta": 0, "explicacao": "Com **she** usamos **is**." }
```

`ouvir` (opcional) é lido em voz alta antes da pergunta.

### lacuna

```json
{ "id": "l1", "tipo": "lacuna", "frase": "Nice to ___ you.", "respostas": ["meet"], "traducao": "Prazer em conhecer você.", "dica": "Verbo \"conhecer\"." }
```

A frase precisa ter **exatamente um** `___`. A lacuna não aceita erros de digitação (para não aceitar *walk* no lugar de *walks*).

### traducao

```json
{ "id": "t1", "tipo": "traducao", "origem": "Eu sou do Brasil.", "sentido": "para-alvo", "respostas": ["I am from Brazil.", "I come from Brazil."] }
```

`sentido`: `para-alvo` (do português para o idioma) ou `para-portugues`. Aceita um erro de digitação numa palavra longa como "quase certo".

### ordenar

```json
{ "id": "o1", "tipo": "ordenar", "resposta": "Where are you from?", "traducao": "De onde você é?", "extras": ["is"] }
```

As palavras são as da `resposta`, separadas por espaço; `extras` são palavras que sobram.

### ditado

```json
{ "id": "d1", "tipo": "ditado", "texto": "How are you today?", "traducao": "Como você está hoje?" }
```

### escuta

```json
{
  "id": "e1",
  "tipo": "escuta",
  "ouvir": "Good morning! My name is Kate and I'm from Canada.",
  "pergunta": "De onde Kate é?",
  "opcoes": ["Do Canadá", "Dos Estados Unidos", "Da Inglaterra"],
  "correta": 0
}
```

### leitura

```json
{
  "id": "r1",
  "tipo": "leitura",
  "texto": "This is Ana. She is from Brazil, but she lives in London.",
  "traducao": "Esta é a Ana…",
  "perguntas": [{ "pergunta": "Onde Ana mora?", "opcoes": ["Em Londres", "No Brasil"], "correta": 0 }]
}
```

### pronuncia

```json
{ "id": "p1", "tipo": "pronuncia", "texto": "I think this weather is better.", "traducao": "Acho que este tempo está melhor.", "foco": "o \"th\" de \"think\" e \"this\"" }
```

Use frases de até ~10 palavras: o OpenPronounce foi treinado com frases curtas. A nota vai de 0 a 100 (uma boa leitura de aprendiz fica perto de 80) e vira nota de exercício assim: 35 ou menos = 0%, 80 ou mais = 100%.

### escrita

```json
{ "id": "w1", "tipo": "escrita", "proposta": "Conte o que você fez no fim de semana (4 a 6 frases).", "minPalavras": 30, "dica": "Use o passado." }
```
