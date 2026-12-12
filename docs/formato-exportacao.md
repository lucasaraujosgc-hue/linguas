# Arquivo de resultados (`linguas.resultados`, versão 1)

É o arquivo que o botão **Baixar resultados** (tela Progresso) gera, com o nome `linguas-resultados-AAAA-MM-DD.json`. Ele foi pensado para ser lido por quem avalia, inclusive numa conversa nova com o Claude: as instruções e o formato do pacote vão dentro dele, no campo `paraOAvaliador`.

```text
resultados
├── formato: "linguas.resultados", versao: 1, exportadoEm (data ISO)
├── app: { nome, versao }
├── aluno: { nome, idiomaNativo: "pt-BR", metaMinutosPorDia }
├── paraOAvaliador
│   ├── instrucoes          ← o que fazer com este arquivo
│   ├── formatoDoPacote     ← JSON Schema do pacote (docs/esquema-pacote.schema.json)
│   └── exemploDePacote     ← um pacote mínimo válido
├── idiomas
│   ├── en
│   └── it
│       ├── nivelAtual, fonteDoNivel ("nivelamento" | "avaliacao" | "padrao")
│       ├── nivelamentos[]      ← cada teste: níveis por seção, respostas erradas,
│       │                          frases de pronúncia com nota e os textos escritos
│       ├── modulos[]           ← status e nota de cada módulo; nas lições feitas:
│       │                          melhor e última nota (0 a 100), tentativas,
│       │                          acertos por habilidade e os erros da última tentativa
│       ├── habilidades         ← acertos e total por habilidade, somando as lições
│       ├── pronuncia           ← média, últimas 25 gravações (palavras e sons trocados)
│       │                          e sonsProblematicos: [{ esperado, ouvido, vezes, exemplos }]
│       ├── escrita[]           ← textos livres das lições, para correção
│       └── revisoes            ← cartões, vencidos, bem fixados e os que você mais erra
├── atividade              ← dias estudados, sequência, minutos e os últimos 14 dias
└── pacotesImportados[]    ← pacotes já importados e os módulos de cada um
```

Detalhes:

- As notas de lição vão de 0 a 100 (no app ficam de 0 a 1).
- Pronúncia: 0 a 100 na escala do OpenPronounce. `confiavel: false` indica gravação ruim (volume baixo, ruído) ou frase diferente da esperada. `fonte: "navegador"` é a estimativa do reconhecimento de voz do navegador, usada quando o serviço de pronúncia está fora do ar.
- No nivelamento, `indice` vai de 0 a 5: é a soma dos aproveitamentos em A1, A2, B1, B2 e C1. Os níveis de cada seção vão de `A0` (pré-A1) a `C1`.
- Nada é apagado entre exportações: cada arquivo traz todo o histórico. O avaliador usa `pacotesImportados` e as datas para saber o que é novo.
