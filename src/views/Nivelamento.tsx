// Teste de nivelamento: escolha do idioma, execução (com retomada) e resultado.
import { useEffect, useState } from 'react';
import type { Idioma } from '../../shared/pacote.mjs';
import type { Nivelamento as TNivelamento, RespostaNivelamento } from '../../shared/progresso.mjs';
import { NIVELAMENTOS } from '../content';
import { Exercicio } from '../components/exercicios/Exercicio';
import type { ResultadoExercicio } from '../components/exercicios/tipos';
import { IconErrado, IconSeta } from '../components/Icons';
import { Barra, COR_IDIOMA, Titulo } from '../components/ui';
import { calcularResultado, iniciarTeste, passoAtual, pularSecao, responder, terminou, type EstadoTeste } from '../lib/nivelamento';
import { faixa } from '../lib/pronuncia';
import { navigate } from '../lib/router';
import { atualizarProgresso, registrarAtividade, useProgresso } from '../lib/store';
import { nivelamentosDe } from '../lib/trilha';
import { dataCurta, DESCRICAO_NIVEL, NOME_IDIOMA } from '../lib/util';

const chaveAndamento = (i: Idioma) => `linguas.nivelamento.andamento.${i}`;
function carregarAndamento(i: Idioma): EstadoTeste | null {
  try {
    const raw = localStorage.getItem(chaveAndamento(i));
    return raw ? (JSON.parse(raw) as EstadoTeste) : null;
  } catch {
    return null;
  }
}
function salvarAndamento(i: Idioma, e: EstadoTeste | null) {
  try {
    if (e) localStorage.setItem(chaveAndamento(i), JSON.stringify(e));
    else localStorage.removeItem(chaveAndamento(i));
  } catch {}
}

export default function Nivelamento({ idioma }: { idioma?: Idioma }) {
  if (idioma === 'en' || idioma === 'it') return <Executar key={idioma} idioma={idioma} />;
  return <Escolher />;
}

function Escolher() {
  const p = useProgresso((s) => s);
  return (
    <div className="pagina">
      <Titulo sub="Descubra seu nível (QECR, de A1 a C1) em cada idioma. O resultado define por onde começar e é a base da primeira avaliação.">Teste de nivelamento</Titulo>
      <div className="grade-2">
        {(['en', 'it'] as Idioma[]).map((i) => {
          const ultimo = nivelamentosDe(p, i)[0];
          const andamento = carregarAndamento(i);
          return (
            <div key={i} className="cartao cartao-idioma" style={{ borderTopColor: COR_IDIOMA[i] }}>
              <h2>{NOME_IDIOMA[i]}</h2>
              {ultimo ? (
                <p>
                  Último resultado: <b>{ultimo.nivelGeral === 'A0' ? 'Iniciante' : ultimo.nivelGeral}</b> em {dataCurta(ultimo.concluidoEm)}
                </p>
              ) : (
                <p className="muted">Ainda não feito.</p>
              )}
              <button type="button" className="btn btn-primario btn-bloco" onClick={() => navigate(`/nivelamento/${i}`)}>
                {andamento ? 'Continuar o teste' : ultimo ? 'Refazer o teste' : 'Fazer o teste'}
              </button>
              {ultimo && <ResultadoNivelamento n={ultimo} compacto />}
            </div>
          );
        })}
      </div>
      <div className="cartao">
        <h3>Como funciona</h3>
        <ul className="lista">
          <li>
            <b>Gramática e vocabulário, escuta e leitura</b> são adaptativas: as perguntas sobem de nível em blocos e a seção acaba quando o nível fica difícil demais. Use "Não sei" em vez de chutar.
          </li>
          <li>
            <b>Pronúncia</b>: você lê 5 frases em voz alta e o OpenPronounce dá a nota. Sem microfone, dá para pular.
          </li>
          <li>
            <b>Escrita</b>: dois textos curtos, sem nota automática. Eles vão na exportação para serem corrigidos na avaliação.
          </li>
          <li>Leva de 15 a 25 minutos por idioma. Se sair no meio, o teste continua de onde parou.</li>
        </ul>
      </div>
    </div>
  );
}

function respostaDe(item: { id: string; nivel: RespostaNivelamento['nivel'] }, secao: RespostaNivelamento['secao'], r: ResultadoExercicio): RespostaNivelamento {
  const base = { secao, itemId: item.id, nivel: item.nivel, em: Date.now(), pergunta: r.pergunta, resposta: r.resposta, correta: r.esperado };
  if (secao === 'pronuncia') {
    if (r.pulado || !r.pronuncia) return { ...base, acertos: 0, total: 0, nota: null, confiavel: false, pergunta: r.esperado, resposta: '', correta: 'pulado' };
    return { ...base, acertos: r.nota ?? 0, total: 1, nota: r.pronuncia.nota, confiavel: r.pronuncia.confiavel, pergunta: r.esperado, resposta: r.pronuncia.transcricao ?? '', correta: r.pronuncia.fonte };
  }
  if (secao === 'escrita') return { ...base, acertos: 0, total: 0, resposta: r.escrita ?? '', correta: '' };
  if (secao === 'leitura') return { ...base, acertos: r.acertos, total: r.unidades };
  return { ...base, acertos: r.nota ?? 0, total: 1 };
}

function Executar({ idioma }: { idioma: Idioma }) {
  const teste = NIVELAMENTOS[idioma];
  const [estado, setEstado] = useState<EstadoTeste | null>(() => carregarAndamento(idioma));
  const [introSecao, setIntroSecao] = useState(true);
  const [final, setFinal] = useState<TNivelamento | null>(null);

  const mudar = (e: EstadoTeste | null) => {
    setEstado(e);
    salvarAndamento(idioma, e);
  };

  useEffect(() => {
    if (!estado || final || !terminou(teste, estado)) return;
    const n = calcularResultado(teste, estado);
    atualizarProgresso((p) => {
      p.nivelamentos[n.id] = n;
    });
    registrarAtividade({ xp: 30, minutos: Math.min(90, (n.concluidoEm - n.iniciadoEm) / 60000), exercicios: n.respostas.length });
    salvarAndamento(idioma, null);
    setFinal(n);
    window.scrollTo(0, 0);
  }, [estado, final]);

  if (final) {
    return (
      <div className="pagina estreita">
        <Titulo>Resultado: {NOME_IDIOMA[idioma]}</Titulo>
        <ResultadoNivelamento n={final} />
        <div className="cartao">
          <h3>Próximos passos</h3>
          <ol className="lista">
            <li>Exporte os resultados (tela Progresso) e envie o arquivo para o Claude: ele avalia e gera os seus primeiros módulos.</li>
            <li>Importe o pacote que ele devolver. Enquanto isso, faça o módulo inicial para se acostumar com o app.</li>
          </ol>
          <div className="botoes-linha">
            <button type="button" className="btn btn-primario" onClick={() => navigate('/progresso')}>
              Exportar resultados
            </button>
            <button type="button" className="btn" onClick={() => navigate('/trilha')}>
              Ir para a trilha
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!estado) {
    return (
      <div className="pagina estreita">
        <button type="button" className="link voltar" onClick={() => navigate('/nivelamento')}>
          ← Nivelamento
        </button>
        <div className="cartao">
          <div className="ex-rotulo">Teste de nivelamento</div>
          <h1>{NOME_IDIOMA[idioma]}</h1>
          <p>São 5 seções: {teste.secoes.map((s) => s.titulo.toLowerCase()).join(', ')}.</p>
          <ul className="lista">
            <li>Responda sem consultar nada: o objetivo é saber onde você está.</li>
            <li>Use fones de ouvido. Na pronúncia, fique num lugar silencioso.</li>
            <li>Dá para pular uma seção e sair no meio: o teste continua de onde parou.</li>
          </ul>
          <button type="button" className="btn btn-primario btn-bloco" onClick={() => mudar(iniciarTeste(teste))}>
            Começar <IconSeta />
          </button>
        </div>
      </div>
    );
  }

  const passo = passoAtual(teste, estado);
  if (!passo) return <div className="vazio">Calculando o resultado…</div>;
  const { secao, item, feitosNaSecao } = passo;
  const nSecao = estado.secaoIdx + 1;

  const encerrar = () => {
    if (!window.confirm('Encerrar o teste agora? As seções que faltam ficam como puladas.')) return;
    mudar({ ...estado, puladas: [...estado.puladas, ...teste.secoes.slice(estado.secaoIdx).map((s) => s.id)], secaoIdx: teste.secoes.length });
  };

  if (introSecao && feitosNaSecao === 0) {
    return (
      <div className="pagina estreita">
        <div className="licao-topo">
          <button type="button" className="icone-btn" onClick={() => navigate('/nivelamento')} aria-label="Sair (o teste fica salvo)">
            <IconErrado />
          </button>
          <Barra valor={estado.secaoIdx / teste.secoes.length} />
          <span className="tiny muted">
            Seção {nSecao}/{teste.secoes.length}
          </span>
        </div>
        <div className="cartao">
          <div className="ex-rotulo">
            Seção {nSecao} de {teste.secoes.length}
          </div>
          <h1>{secao.titulo}</h1>
          <p>{secao.descricao}</p>
          <div className="botoes-linha">
            <button type="button" className="btn btn-primario" onClick={() => setIntroSecao(false)}>
              Começar a seção
            </button>
            <button
              type="button"
              className="btn btn-fantasma"
              onClick={() => {
                mudar(pularSecao(teste, estado));
                setIntroSecao(true);
              }}
            >
              Pular esta seção
            </button>
          </div>
          <button type="button" className="link" onClick={encerrar}>
            Encerrar o teste agora
          </button>
        </div>
      </div>
    );
  }

  const concluir = (r: ResultadoExercicio) => {
    const prox = responder(teste, estado, respostaDe(item, secao.id, r));
    if (prox.secaoIdx !== estado.secaoIdx) setIntroSecao(true);
    mudar(prox);
    window.scrollTo(0, 0);
  };

  return (
    <div className="pagina estreita licao">
      <div className="licao-topo">
        <button type="button" className="icone-btn" onClick={() => navigate('/nivelamento')} aria-label="Sair (o teste fica salvo)">
          <IconErrado />
        </button>
        <Barra valor={(estado.secaoIdx + Math.min(0.95, feitosNaSecao / Math.max(1, secao.itens.length))) / teste.secoes.length} />
        <span className="tiny muted">
          {secao.titulo} · {item.nivel}
        </span>
      </div>
      <Exercicio key={`${secao.id}-${item.id}`} ex={item.ex} idioma={idioma} modo="teste" semente={estado.id} origem={`nivelamento:${estado.id}`} onConcluir={concluir} />
    </div>
  );
}

const ROTULO_SECAO = { gramatica: 'Gramática e vocabulário', escuta: 'Escuta', leitura: 'Leitura' } as const;

export function ResultadoNivelamento({ n, compacto }: { n: TNivelamento; compacto?: boolean }) {
  const pron = n.secoes.pronuncia;
  return (
    <div className={compacto ? 'resultado-niv compacto' : 'cartao resultado-niv'}>
      {!compacto && (
        <div className="niv-geral">
          <div className="nota-grande">{n.nivelGeral === 'A0' ? 'Pré-A1' : n.nivelGeral}</div>
          <div>
            <b>{DESCRICAO_NIVEL[n.nivelGeral]}</b>
            <p className="small muted">
              Comece pelo nível <b>{n.recomendacao}</b>. Teste feito em {dataCurta(n.concluidoEm)}.
            </p>
          </div>
        </div>
      )}
      {(['gramatica', 'escuta', 'leitura'] as const).map((id) => {
        const s = n.secoes[id];
        return (
          <div key={id} className="hab-linha">
            <span>{ROTULO_SECAO[id]}</span>
            {s.pulada ? <span className="muted small">pulada</span> : <Barra valor={s.indice / 5} />}
            <b>{s.pulada ? '–' : s.nivel === 'A0' ? 'Pré-A1' : s.nivel}</b>
          </div>
        );
      })}
      <div className="hab-linha">
        <span>Pronúncia</span>
        {pron.pulada || pron.media === null ? <span className="muted small">pulada</span> : <Barra valor={pron.media / 100} cor={faixa({ nota: pron.media, fonte: 'openpronounce' }).cor} />}
        <b>{pron.media === null ? '–' : Math.round(pron.media)}</b>
      </div>
      {!compacto && (
        <p className="small muted">
          {n.secoes.escrita.textos.length ? `${n.secoes.escrita.textos.length} texto(s) guardado(s) para correção na avaliação.` : 'Escrita pulada.'} Os níveis por seção vão de pré-A1 a C1.
        </p>
      )}
    </div>
  );
}
