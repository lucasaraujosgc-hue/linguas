# Ciclo de avaliação

A trilha cresce a partir dos seus resultados. O app vem com os testes de nivelamento e um módulo inicial por idioma; os módulos seguintes são feitos sob medida, numa conversa com o Claude.

```text
 ┌──────────────┐   1. exportar    ┌──────────────┐   2. avaliar e   ┌──────────────┐
 │  Academia de │ ───────────────▶ │  conversa    │ ───────────────▶ │  pacote JSON │
 │   Línguas    │  resultados.json │  com Claude  │  gerar pacotes   │  por idioma  │
 └──────────────┘                  └──────────────┘                  └──────┬───────┘
        ▲                                                                   │
        └──────────────────────── 3. importar ──────────────────────────────┘
```

## Passo a passo

1. **Estude.** Faça o teste de nivelamento de cada idioma (na primeira vez) e as lições da trilha.
2. **Exporte.** Na tela **Progresso**, toque em **Baixar resultados**. No celular, **Copiar como texto** também funciona: depois é só colar na conversa.
3. **Envie para o Claude.** Numa conversa, anexe o arquivo (ou cole o texto) com a mensagem que o app sugere:

   > Segue o arquivo de resultados da minha Academia de Línguas (inglês e italiano). Avalie minha evolução em cada módulo, corrija meus textos e gere os próximos pacotes de módulos (um por idioma) seguindo as instruções e o formato que estão dentro do arquivo, no campo "paraOAvaliador".

4. **Leia a avaliação.** O Claude devolve a avaliação em texto (nível, pontos fortes, o que melhorar, nota de cada módulo e a correção dos seus textos) e um pacote por idioma.
5. **Importe.** Na tela **Progresso**, escolha o arquivo `.json` do pacote, ou toque em **Colar o JSON** e cole o bloco de código da resposta (as crases ``` do bloco podem vir junto). O app mostra uma prévia: quantos módulos, lições e exercícios, e se algum módulo será substituído. Toque em **Importar**.
6. **Continue.** Os módulos novos aparecem na trilha, a avaliação aparece no Início e na tela Progresso, e o nível estimado passa a valer.

Se o pacote vier com erro, o app lista cada problema com o caminho exato no JSON. Copie a lista e peça a correção na mesma conversa.

## Com que frequência

Uma boa medida é exportar quando terminar os módulos do último pacote, ou a cada 5 a 10 lições. O Início avisa quando você já fez 5 lições desde a última exportação.

## O que o avaliador recebe

Tudo o que está em [formato-exportacao.md](formato-exportacao.md): nivelamentos com as respostas erradas, notas e erros de cada lição, acertos por habilidade, notas de pronúncia com os sons trocados, textos livres e estatísticas das revisões. As instruções completas ficam em `shared/esquema.mjs` (`INSTRUCOES_AVALIADOR`) e vão dentro de cada exportação.
