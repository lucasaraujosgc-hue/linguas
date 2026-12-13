// Player de lição: explicação, exercícios um a um e resumo no final.
import { useMemo, useRef, useState } from 'react';
import { chaveLicao } from '../../shared/pacote.mjs';
import type { Exercicio as Ex, Habilidade, Licao as TLicao } from '../../shared/pacote.mjs';
import type { ContagemHabilidade, ErroRegistrado } from '../../shared/progresso.mjs';
import { Exercicio } from '../components/exercicios/Exercicio';
import type { ResultadoExercicio } from '../components/exercicios/tipos';
import { Confete } from '../components/Confete';
import { IconErrado, IconEstrela } from '../components/Icons';
import { Mascote } from '../components/Mascote';
import { Texto } from '../components/Texto';
import { Barra, Vazio } from '../components/ui';
import { moduloPorId, useModulos } from '../lib/pacotes';
import { navigate } from '../lib/router';
import { tocarSom } from '../lib/sons';
import { idCartao, novoCartao } from '../lib/srs';
import { atualizarProgresso, getProgresso, registrarAtividade } from '../lib/store';
import { NOTA_MINIMA, proximaLicao } from '../lib/trilha';
import { NOME_HAB, novoId, pct } from '../lib/util';

const corta = (s: string, n = 300) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

interface Resumo {
  nota: number | null;
  porHabilidade: Partial<Record<Habilidade, ContagemHabilidade>>;
  erros: ErroRegistrado[];
  minutos: number;
  xp: number;
}

/** Efeitos de cada exercício: cartões de revisão e textos livres. */
function registrarEfeitos(ex: Ex, r: ResultadoExercicio, idioma: 'en' | 'it', origem: string) {
  if (ex.tipo === 'vocabulario' || (ex.tipo === 'apresentacao' && ex.revisar !== false)) {
    const itens = ex.tipo === 'vocabulario' ? ex.itens : [{ termo: ex.texto, traducao: ex.traducao }];
    atualizarProgresso((p) => {
      for (const it of itens) {
        const id = idCartao(idioma, it.termo);
        if (p.cartoes[id]) continue;
        p.cartoes[id] = novoCartao({
          idioma,
          frente: it.termo,
          verso: it.traducao,
          ...('exemplo' in it && it.exemplo ? { exemplo: it.exemplo } : {}),
          ...('exemploTraducao' in it && it.exemploTraducao ? { exemploTraducao: it.exemploTraducao } : {}),
          origem,
        });
      }
    });
  }
  if (ex.tipo === 'escrita' && r.escrita) {
    const agora = Date.now();
    const id = novoId('es-');
    atualizarProgresso((p) => {
      p.escritas[id] = { id, idioma, ref: `${origem}/${ex.id}`, proposta: ex.proposta, texto: r.escrita!, em: agora, at: agora };
    });
  }
}

export default function Licao({ moduloId, licaoId }: { moduloId: string; licaoId: string }) {
  useModulos();
  const info = moduloPorId(moduloId);
  const licao: TLicao | undefined = info?.modulo.licoes.find((l) => l.id === licaoId);
  const tentativasAntes = getProgresso().licoes[chaveLicao(moduloId, licaoId)]?.tentativas ?? 0;
  const [fase, setFase] = useState<'intro' | 'exercicios' | 'fim'>('intro');
  const [idx, setIdx] = useState(0);
  const [resultados, setResultados] = useState<ResultadoExercicio[]>([]);
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const inicio = useRef(0);
  const semente = useMemo(() => `${moduloId}/${licaoId}/${tentativasAntes}`, [moduloId, licaoId, tentativasAntes]);

  if (!info || !licao) return <Vazio>Lição não encontrada. Ela pode ter sido removida junto com o pacote.</Vazio>;
  const modulo = info.modulo;
  const idioma = modulo.idioma;
  const origem = `licao:${moduloId}/${licaoId}`;

  function comecar() {
    inicio.current = Date.now();
    setIdx(0);
    setResultados([]);
    setFase('exercicios');
    window.scrollTo(0, 0);
  }

  function finalizar(todos: ResultadoExercicio[]) {
    const comNota = todos.filter((r) => r.nota !== null && r.unidades > 0);
    const unidades = comNota.reduce((s, r) => s + r.unidades, 0);
    const acertos = comNota.reduce((s, r) => s + r.acertos, 0);
    const nota = unidades ? Math.round((acertos / unidades) * 100) / 100 : null;
    const porHabilidade: Resumo['porHabilidade'] = {};
    for (const r of comNota) {
      const c = porHabilidade[r.habilidade] ?? { acertos: 0, total: 0 };
      c.acertos = Math.round((c.acertos + r.acertos) * 100) / 100;
      c.total += r.unidades;
      porHabilidade[r.habilidade] = c;
    }
    // na pronúncia, notas a partir do mínimo não contam como erro (os detalhes já vão no histórico de pronúncia)
    const erros: ErroRegistrado[] = comNota
      .filter((r) => (r.nota ?? 0) < 1 && !(r.tipo === 'pronuncia' && (r.nota ?? 0) >= NOTA_MINIMA))
      .slice(0, 25)
      .map((r) => ({ exercicioId: r.exercicioId, tipo: r.tipo, habilidade: r.habilidade, pergunta: corta(r.pergunta), resposta: corta(r.resposta), esperado: corta(r.esperado) }));
    const segundos = Math.min(3600, Math.round((Date.now() - inicio.current) / 1000));
    const agora = Date.now();
    atualizarProgresso((p) => {
      const k = chaveLicao(moduloId, licaoId);
      const ant = p.licoes[k];
      const valor = nota ?? 1;
      p.licoes[k] = {
        idioma,
        moduloId,
        licaoId,
        melhor: Math.max(ant?.melhor ?? 0, valor),
        ultima: valor,
        tentativas: (ant?.tentativas ?? 0) + 1,
        concluida: !!ant?.concluida || nota === null || nota >= NOTA_MINIMA,
        porHabilidade,
        erros,
        duracaoSeg: (ant?.duracaoSeg ?? 0) + segundos,
        primeiraEm: ant?.primeiraEm ?? agora,
        at: agora,
      };
    });
    const xp = 10 + Math.round((nota ?? 1) * 10);
    registrarAtividade({ xp, minutos: segundos / 60, exercicios: todos.length, licoes: 1 });
    setResumo({ nota, porHabilidade, erros, minutos: Math.max(1, Math.round(segundos / 60)), xp });
    tocarSom(nota === null || nota >= NOTA_MINIMA ? 'fim' : 'quase');
    setFase('fim');
    window.scrollTo(0, 0);
  }

  function concluirExercicio(r: ResultadoExercicio) {
    const ex = licao!.exercicios[idx];
    registrarEfeitos(ex, r, idioma, `${moduloId}/${licaoId}`);
    const todos = [...resultados, r];
    setResultados(todos);
    if (idx + 1 < licao!.exercicios.length) {
      setIdx(idx + 1);
      window.scrollTo(0, 0);
    } else finalizar(todos);
  }

  function sair() {
    if (fase === 'exercicios' && resultados.length > 0 && !window.confirm('Sair da lição? Esta tentativa não será salva.')) return;
    navigate('/trilha');
  }

  const numero = modulo.licoes.findIndex((l) => l.id === licaoId) + 1;

  if (fase === 'intro') {
    return (
      <div className="pagina estreita licao licao-intro" data-nivel={modulo.nivel}>
        <div className="licao-topo">
          <button type="button" className="icone-btn" onClick={sair} aria-label="Voltar para a unidade">
            <IconErrado />
          </button>
          <span className="licao-topo-titulo">
            Lição {numero} de {modulo.licoes.length}
          </span>
        </div>
        <div className="intro-cabeca">
          <Mascote pose="fones" largura={104} cor="var(--u)" />
          <div>
            <p className="intro-modulo">{modulo.titulo}</p>
            <h1>{licao.titulo}</h1>
          </div>
        </div>
        {licao.explicacao ? (
          <div className="cartao explicacao">
            <Texto texto={licao.explicacao} />
          </div>
        ) : (
          <p className="muted">Sem teoria nesta lição: direto para a prática.</p>
        )}
        <p className="small muted">{licao.exercicios.length} exercícios. Use fones de ouvido e fique num lugar onde você possa falar em voz alta.</p>
        <div className="ex-acoes">
          <button type="button" className="btn btn-primario" onClick={comecar}>
            Começar
          </button>
        </div>
      </div>
    );
  }

  if (fase === 'exercicios') {
    const ex = licao.exercicios[idx];
    return (
      <div className="pagina estreita licao" data-nivel={modulo.nivel}>
        <div className="licao-topo">
          <button type="button" className="icone-btn" onClick={sair} aria-label="Sair da lição">
            <IconErrado />
          </button>
          <Barra valor={idx / licao.exercicios.length} />
          <span className="licao-topo-conta">
            {idx + 1}/{licao.exercicios.length}
          </span>
        </div>
        <Exercicio key={`${idx}-${ex.id}`} ex={ex} idioma={idioma} modo="licao" semente={semente} origem={origem} onConcluir={concluirExercicio} />
      </div>
    );
  }

  const proxNoModulo = modulo.licoes[numero];
  const proxTrilha = proximaLicao(getProgresso(), idioma);
  const r = resumo!;
  const concluiu = r.nota === null || r.nota >= NOTA_MINIMA;
  const estrelas = r.nota === null ? 3 : r.nota >= 0.95 ? 3 : r.nota >= 0.8 ? 2 : r.nota >= NOTA_MINIMA ? 1 : 0;
  return (
    <div className="pagina estreita fim-licao" data-nivel={modulo.nivel}>
      {concluiu && <Confete />}
      <Mascote pose={concluiu ? 'festa' : 'pensa'} largura={128} cor="var(--u)" />
      <h1>{concluiu ? 'Lição concluída!' : 'Quase lá'}</h1>
      <p className="fim-msg">
        {r.nota === null
          ? 'As palavras novas foram para as suas revisões.'
          : r.nota >= 0.85
            ? 'Excelente! Você domina este conteúdo.'
            : concluiu
              ? 'Boa! Os erros abaixo valem uma revisada.'
              : `Para concluir, você precisa de ${pct(NOTA_MINIMA)}. Refaça a lição com calma.`}
      </p>
      <div className="fim-estrelas" aria-label={`${estrelas} de 3 estrelas`}>
        {[1, 2, 3].map((i) => (
          <IconEstrela key={i} className={i <= estrelas ? 'ganha' : ''} style={{ animationDelay: `${0.15 + i * 0.18}s` }} />
        ))}
      </div>
      <div className="fim-blocos">
        <div className="bloco bloco-ouro">
          <span>Pontos</span>
          <b>+{r.xp}</b>
        </div>
        <div className="bloco bloco-certo">
          <span>Acertos</span>
          <b>{r.nota === null ? '100%' : pct(r.nota)}</b>
        </div>
        <div className="bloco bloco-azul">
          <span>Tempo</span>
          <b>{r.minutos} min</b>
        </div>
      </div>

      {Object.entries(r.porHabilidade).length > 0 && (
        <section className="cartao habilidades">
          <h2>Por habilidade</h2>
          {Object.entries(r.porHabilidade).map(([h, c]) => (
            <div key={h} className="hab-linha">
              <span>{NOME_HAB[h as Habilidade]}</span>
              <Barra valor={c!.total ? c!.acertos / c!.total : 0} />
              <b>{c!.total ? pct(c!.acertos / c!.total) : '–'}</b>
            </div>
          ))}
        </section>
      )}
      {r.erros.length > 0 && (
        <section className="cartao erros-lista">
          <h2>Para revisar</h2>
          {r.erros.map((e, i) => (
            <div key={i} className="erro-item">
              <div className="erro-pergunta">{e.pergunta}</div>
              {e.resposta && (
                <div className="small">
                  Você: <span className="txt-erro">{e.resposta}</span>
                </div>
              )}
              <div className="small">
                Certo: <span className="txt-certo">{e.esperado}</span>
              </div>
            </div>
          ))}
        </section>
      )}
      <div className="botoes-coluna">
        {proxNoModulo ? (
          <button type="button" className="btn btn-primario btn-bloco" onClick={() => navigate(`/licao/${encodeURIComponent(moduloId)}/${encodeURIComponent(proxNoModulo.id)}`)}>
            Próxima lição: {proxNoModulo.titulo}
          </button>
        ) : proxTrilha ? (
          <button
            type="button"
            className="btn btn-primario btn-bloco"
            onClick={() => navigate(`/licao/${encodeURIComponent(proxTrilha.info.modulo.id)}/${encodeURIComponent(proxTrilha.licao.id)}`)}
          >
            Continuar a trilha: {proxTrilha.licao.titulo}
          </button>
        ) : (
          <button type="button" className="btn btn-primario btn-bloco" onClick={() => navigate('/progresso')}>
            Exportar os resultados para avaliação
          </button>
        )}
        <button type="button" className="btn btn-bloco" onClick={comecar}>
          Refazer a lição
        </button>
        <button type="button" className="btn btn-fantasma btn-bloco" onClick={() => navigate('/trilha')}>
          Voltar para a trilha
        </button>
      </div>
    </div>
  );
}
