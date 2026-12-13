// Guia da unidade: o que ela ensina, a avaliação do professor e as lições, com a explicação de cada uma.
import { IconCertoGrosso, IconVoltar } from '../components/Icons';
import { IconeLicao } from '../components/IconeLicao';
import { Mascote } from '../components/Mascote';
import { Texto } from '../components/Texto';
import { Barra, Vazio } from '../components/ui';
import { comentarioModulo, moduloPorId, useModulos } from '../lib/pacotes';
import { navigate } from '../lib/router';
import { useProgresso } from '../lib/store';
import { estadoModulo, licaoTemNota, modulosDaTrilha, NOTA_MINIMA, resultadoLicao } from '../lib/trilha';
import { dataCurta, DESCRICAO_NIVEL, pct } from '../lib/util';

export default function Modulo({ id }: { id: string }) {
  useModulos();
  const p = useProgresso((s) => s);
  const info = moduloPorId(id);
  if (!info) return <Vazio>Unidade não encontrada. Ela pode ter sido removida junto com o pacote.</Vazio>;
  const m = info.modulo;
  const est = estadoModulo(p, info);
  const coment = comentarioModulo(m.id);
  const numero = modulosDaTrilha(m.idioma).findIndex((i) => i.modulo.id === m.id) + 1;

  return (
    <div className="pagina estreita guia" data-nivel={m.nivel}>
      <button type="button" className="link voltar" onClick={() => navigate('/trilha')}>
        <IconVoltar /> Trilha
      </button>

      <header className="guia-topo">
        <p className="unidade-num">
          {numero > 0 ? `Unidade ${numero}, ` : ''}
          {DESCRICAO_NIVEL[m.nivel].toLowerCase()} ({m.nivel})
        </p>
        <h1>{m.titulo}</h1>
        <p>{m.descricao}</p>
        <div className="guia-progresso">
          <Barra valor={est.total ? est.feitas / est.total : 0} />
          <span>
            {est.feitas} de {est.total}
          </span>
        </div>
        <Mascote className="guia-mascote" pose={est.status === 'concluido' ? 'festa' : 'oi'} largura={92} cor="#fff" />
      </header>

      {m.objetivos && m.objetivos.length > 0 && (
        <section className="cartao">
          <h2>O que você vai aprender</h2>
          <ul className="lista-check">
            {m.objetivos.map((o, i) => (
              <li key={i}>
                <IconCertoGrosso />
                {o}
              </li>
            ))}
          </ul>
        </section>
      )}

      {coment && (
        <section className="cartao professor">
          <Mascote pose="oi" largura={58} cor="var(--u)" />
          <div>
            <div className="professor-topo">
              <h3>Avaliação do professor</h3>
              {coment.nota !== undefined && <span className="nota-pill">{coment.nota.toLocaleString('pt-BR')}/10</span>}
            </div>
            <p>{coment.comentario}</p>
            <p className="tiny muted">Recebida em {dataCurta(coment.importadoEm)}</p>
          </div>
        </section>
      )}

      <h2 className="guia-subtitulo">Lições</h2>
      <ol className="lista-licoes">
        {m.licoes.map((l) => {
          const r = resultadoLicao(p, m.id, l.id);
          return (
            <li key={l.id} className={'licao-item' + (r?.concluida ? ' feita' : '')}>
              <button type="button" className="licao-linha" onClick={() => navigate(`/licao/${encodeURIComponent(m.id)}/${encodeURIComponent(l.id)}`)}>
                <span className="licao-num">{r?.concluida ? <IconCertoGrosso /> : <IconeLicao licao={l} />}</span>
                <span className="licao-info">
                  <b>{l.titulo}</b>
                  <span className="small muted">{l.exercicios.length} exercícios</span>
                </span>
                <span className="licao-nota">
                  {r && licaoTemNota(l) ? <span className={r.melhor >= NOTA_MINIMA ? 'txt-certo' : 'txt-erro'}>{pct(r.melhor)}</span> : r ? <span className="txt-certo">feita</span> : null}
                </span>
              </button>
              {l.explicacao && (
                <details className="licao-explicacao">
                  <summary>Ver a explicação</summary>
                  <Texto texto={l.explicacao} />
                </details>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
