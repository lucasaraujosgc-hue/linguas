# 🗣️ Academia de Línguas

Plataforma pessoal para aprender **inglês e italiano ao mesmo tempo**. Roda na sua VPS e instala no celular como app (PWA). É uma trilha de aprendizagem que cresce com você:

- **testes de nivelamento** para descobrir onde começar em cada idioma;
- **lições com áudio**: a voz do navegador lê as frases (Web Speech API), e você faz ditados, exercícios e escrita livre;
- **avaliação da pronúncia** com o [OpenPronounce](https://github.com/OpenPronounce/OpenPronounce), que mostra quais palavras e sons saíram diferentes;
- **um ciclo de avaliação**: você exporta seus resultados, envia para o Claude e importa os módulos novos que ele gerar de acordo com a sua evolução.

---

## O que tem dentro

| Área | O que você faz |
|---|---|
| **Início** | Os dois idiomas lado a lado, com nível, módulos concluídos, revisões vencidas, sequência de dias, meta diária e a última avaliação recebida |
| **Nivelamento** | Um teste por idioma, de A1 a C1, em cinco partes: gramática e vocabulário, escuta, leitura, pronúncia e escrita. As três primeiras são adaptativas: param quando o nível fica difícil demais. Leva de 15 a 25 minutos e continua de onde parou |
| **Trilha** | Um caminho por idioma: cada módulo é uma unidade com a cor do seu nível, e cada lição é um círculo (feita, próxima ou por fazer) com até três estrelas. O guia de cada unidade traz os objetivos, a avaliação recebida e a explicação das lições |
| **Lições** | 11 tipos de exercício: apresentação com áudio, vocabulário, múltipla escolha, lacuna, tradução, montar a frase, ditado, escuta, leitura, pronúncia e escrita livre. No fim, a nota por habilidade e os erros para revisar |
| **Pronúncia** | Laboratório: escolha ou digite uma frase, ouça (normal ou a 0,7×), grave e veja a nota, as palavras e os sons trocados, com dicas em português de como acertar cada som |
| **Revisões** | Repetição espaçada, no estilo Anki, das palavras e frases das lições: o que você erra volta antes |
| **Progresso** | O ciclo de avaliação (exportar, enviar ao Claude, importar), as avaliações recebidas, as notas por habilidade e os pacotes importados |
| **Ajustes** | Tema claro, escuro ou automático, sons de acerto e erro, voz e velocidade da fala, sotaque do inglês (americano ou britânico), meta diária, sincronização com a VPS e status do serviço de pronúncia |

O app já vem com os dois testes de nivelamento e um módulo inicial por idioma (cumprimentos e o verbo *to be* / *essere*), que também serve para testar o áudio e o microfone. Os módulos seguintes chegam pelo ciclo de avaliação.

### O ciclo de avaliação

1. Na tela **Progresso**, toque em **Baixar resultados**. O arquivo `linguas-resultados-AAAA-MM-DD.json` leva os nivelamentos, as notas e os erros de cada lição, as notas de pronúncia com os sons trocados e os seus textos livres.
2. Numa conversa com o Claude, anexe o arquivo com a mensagem que o app sugere (tem um botão para copiar). O arquivo já leva as instruções e o formato que o Claude precisa seguir.
3. O Claude avalia cada módulo, corrige os seus textos e devolve **um pacote JSON por idioma**, com módulos novos no seu nível e a avaliação dele.
4. Importe o pacote na mesma tela (arquivo ou JSON colado). O app confere tudo antes, mostra uma prévia e aponta o caminho exato de qualquer erro.

O Início avisa quando você já fez 5 lições desde a última exportação. Detalhes em [docs/ciclo-de-avaliacao.md](docs/ciclo-de-avaliacao.md), [docs/formato-pacote.md](docs/formato-pacote.md) e [docs/formato-exportacao.md](docs/formato-exportacao.md).

### Pronúncia e voz

- **Com o OpenPronounce** (sobe junto, num contêiner): o app grava a sua voz, envia para a VPS e o serviço compara com a frase esperada, fonema por fonema. Volta uma nota de 0 a 100 (uma boa leitura de aprendiz fica perto de 80), as notas de precisão, fluência e prosódia, e as palavras e sons que saíram diferentes.
- **Sem o serviço** (fora do ar, ou se você não fizer login no aparelho): o app usa o reconhecimento de voz do navegador para uma estimativa. É menos preciso e não aponta os sons.
- **Para ouvir as frases**, o app usa as vozes instaladas no aparelho. Vale instalar vozes melhores: no Android, os dados de voz em inglês e italiano dos "Serviços de fala do Google" (Configurações → Sistema → Idiomas → Saída de texto para fala); no iPhone, uma voz "Aprimorada" de cada idioma (Ajustes → Acessibilidade → Conteúdo Falado → Vozes). Depois, escolha a voz em **Ajustes**.

---

## Instalar na VPS

O microfone e o PWA **precisam de HTTPS**, então você precisa de um domínio ou subdomínio apontando para o IP da VPS (registro **A**).

> Sem domínio? Use o [sslip.io](https://sslip.io): para o IP `203.0.113.10`, o domínio `linguas.203-0-113-10.sslip.io` já funciona.

**Memória e disco:** o serviço de pronúncia, no modo leve, usa cerca de **2 GB de RAM**, então uma VPS com 4 GB é o ideal. Reserve uns 5 GB de disco para as imagens e os modelos. Numa VPS menor, rode o app sem o serviço (veja a tabela abaixo): tudo funciona, e a pronúncia usa a estimativa do navegador.

### Opção A: Docker (recomendado)

Requisitos: Docker com o plugin Compose e as portas 80 e 443 liberadas no firewall.

```bash
git clone https://github.com/lucasaraujosgc-hue/linguas.git
cd linguas
cp .env.example .env
nano .env                    # preencha DOMAIN e APP_PASSWORD
docker compose up -d --build
```

Pronto: abra `https://SEU_DOMINIO`. O Caddy tira e renova o certificado HTTPS sozinho.

Na primeira subida, o serviço de pronúncia baixa os modelos (cerca de 1,2 GB, alguns minutos). O app já funciona enquanto isso, e **Ajustes → Serviço de pronúncia** mostra quando os modelos terminam de carregar. Para acompanhar: `docker compose logs -f pronuncia`.

| Para… | Faça |
|---|---|
| **Atualizar** | `git pull && docker compose up -d --build` |
| **Fazer backup** | Copie a pasta `data/`. Está tudo em `data/linguas.db`: progresso, nivelamentos e pacotes importados. Os modelos não precisam de backup: são baixados de novo se faltarem |
| **Usar o modo completo** | No `.env`, coloque `PRONUNCIA_MODO=completo` e `PRONUNCIA_MEMORIA=6g` e rode `docker compose up -d`. Ele também transcreve as palavras (mostra o que o modelo entendeu), mas baixa uns 3,6 GB e usa cerca de 5 GB de RAM |
| **Rodar sem o serviço de pronúncia** | `docker compose up -d --build --no-deps app caddy` |
| **Usar o Nginx/Traefik que já roda na VPS** | Apague o serviço `caddy` do `docker-compose.yml`, descomente a linha `ports: ["127.0.0.1:8080:8080"]` e aponte o seu proxy para `127.0.0.1:8080` |

### Opção B: sem Docker (Node + systemd)

Requisitos: **Node.js 22.15 ou mais novo** (`node -v`).

```bash
sudo git clone https://github.com/lucasaraujosgc-hue/linguas.git /opt/linguas
cd /opt/linguas
sudo npm ci && sudo npm run build
sudo cp .env.example .env && sudo nano .env
sudo useradd -r -s /usr/sbin/nologin linguas && sudo chown -R linguas /opt/linguas
sudo cp deploy/academia-linguas.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now academia-linguas
```

O app sobe em `http://127.0.0.1:8080`. Coloque um proxy com HTTPS na frente. Com o Caddy, basta isto:

```
linguas.seudominio.com.br {
	reverse_proxy 127.0.0.1:8080
}
```

O serviço de pronúncia é Python e roda melhor em contêiner. O serviço systemd já procura por ele em `127.0.0.1:8000`:

```bash
docker build -t linguas-pronuncia /opt/linguas/pronuncia
docker run -d --name linguas-pronuncia --restart unless-stopped \
  -p 127.0.0.1:8000:8000 -v linguas-modelos:/models --memory 3g \
  -e PRONUNCIA_MODO=leve linguas-pronuncia
```

Sem Docker nenhum, instale `ffmpeg`, `espeak-ng` e `libsndfile1`, crie um ambiente Python 3.12 com o `pronuncia/requirements.txt` e rode `uvicorn server:app --host 127.0.0.1 --port 8000` dentro de `pronuncia/`.

### Variáveis do `.env`

| Variável | Para quê |
|---|---|
| `DOMAIN` | Domínio do app (usado pelo Caddy) |
| `APP_PASSWORD` | Senha que protege o seu progresso, os pacotes e o serviço de pronúncia |
| `PRONUNCIA_MODO` | `leve` (padrão: só os fonemas, cerca de 2 GB de RAM) ou `completo` (também transcreve as palavras, cerca de 5 GB) |
| `PRONUNCIA_MEMORIA` | Limite de memória do contêiner de pronúncia (padrão `3g`; use `6g` no modo completo) |
| `PRONUNCIA_URL` | Só fora do Docker: endereço do serviço de pronúncia. Vazio, o app usa só a estimativa do navegador |
| `HOST`, `PORT` | Opcional: endereço e porta do app (padrão `0.0.0.0` e `8080`; o serviço systemd usa `127.0.0.1`) |
| `DATA_DIR` | Opcional: pasta do banco SQLite (padrão `./data`) |

O serviço de pronúncia também aceita `PRONUNCIA_MAX_SEGUNDOS` (duração máxima da gravação, padrão 30), `PRONUNCIA_MAX_MB` (tamanho máximo, padrão 8) e `PRONUNCIA_AQUECER=0` (para carregar os modelos só na primeira gravação, e não ao subir).

---

## Instalar o app no celular

1. Abra `https://SEU_DOMINIO`:
   - **Android (Chrome):** menu ⋮ → **Instalar app**.
   - **iPhone (Safari):** botão Compartilhar → **Adicionar à Tela de Início**.
   - **PC (Chrome/Edge):** ícone de instalar na barra de endereço.
2. Vá em **Ajustes → Sincronização com a VPS** (no celular, pelo botão **Mais**), digite a senha (`APP_PASSWORD`) e toque em **Entrar**.
3. Na primeira gravação, permita o uso do microfone.

Com isso, o progresso e os pacotes ficam salvos no servidor e sincronizam entre o celular e o computador, e a pronúncia passa a ser avaliada pelo OpenPronounce. Sem internet, as lições e as revisões continuam funcionando e tudo sincroniza quando a conexão volta; só a avaliação de pronúncia precisa de conexão.

---

## Rotina sugerida (20 minutos por dia)

1. **Revisões** vencidas, uns 5 minutos.
2. **Uma lição da trilha**, de 10 a 15 minutos. Para quem estuda os dois idiomas, alternar inglês e italiano a cada dia funciona bem.
3. **Pronúncia:** 3 a 5 frases no laboratório. Ouça, repita junto com o áudio e só depois grave.
4. A cada 5 a 10 lições (o Início avisa), **exporte os resultados** e mande para o Claude.

---

## Desenvolvimento

```bash
npm install
npm run dev:server     # API em http://localhost:8080
npm run dev            # app em http://localhost:5173 (repassa /api para o servidor)
```

| Comando | O que faz |
|---|---|
| `npm run validate` | Confere o conteúdo: módulos iniciais, testes de nivelamento, pacotes de exemplo e o esquema |
| `npm run typecheck` | Checa os tipos do TypeScript |
| `npm test` | Testes do formato, da correção de respostas, do nivelamento, da exportação e da API |
| `npm run build` | Gera o PWA em `dist/` |
| `npm run schema` | Gera `docs/esquema-pacote.schema.json` a partir de `shared/esquema.mjs` |
| `pytest -q pronuncia` | Testes do serviço de pronúncia, com o OpenPronounce simulado (`pip install fastapi httpx python-multipart pytest`) |

Estrutura:

- `src/content/`: testes de nivelamento e módulos iniciais, em TypeScript fácil de editar.
- `src/lib/`: a lógica (trilha, nivelamento, correção das respostas, repetição espaçada, voz, gravação, exportação e pacotes).
- `src/components/` e `src/views/`: os exercícios e as telas.
- `shared/`: o formato e a validação dos pacotes e do progresso, usados pelo app e pelo servidor.
- `server/`: API (Express + SQLite) e a ponte para o serviço de pronúncia.
- `pronuncia/`: o serviço de pronúncia (FastAPI + OpenPronounce).
- `docs/`: o ciclo de avaliação e os formatos dos arquivos.

---

## Créditos e licenças

O código é **AGPL-3.0-or-later** (veja `LICENSE`), a mesma licença do OpenPronounce. Componentes de terceiros:

- **[OpenPronounce](https://github.com/OpenPronounce/OpenPronounce)** (AGPL-3.0): avaliação da pronúncia.
- **Modelos Wav2Vec2** da Hugging Face, baixados na primeira subida: `facebook/wav2vec2-lv-60-espeak-cv-ft` (fonemas) e, no modo completo, os reconhecedores de inglês e italiano. Cada um tem a licença indicada na página do modelo.
- **eSpeak NG** (GPL-3.0): transcrição fonética, dentro do contêiner de pronúncia.
- **Nunito** (SIL Open Font License), a fonte do app.
- **React**, **Vite** e **Express** (MIT).
- **Web Speech API** do navegador, para a voz e para a estimativa de pronúncia sem o serviço.

Projeto pessoal, sem vínculo com o OpenPronounce.
