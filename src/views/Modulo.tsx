// Página de um módulo: objetivos, comentário do professor e lista de lições.
import { IconCerto, IconProfessor } from '../components/Icons';
import { Barra, COR_IDIOMA, Selo, Vazio } from '../components/ui';
import { comentarioModulo, moduloPorId, useModulos } from '../lib/pacotes';
import { navigate } from '../lib/router';
import { useProgresso } from '../lib/store';
import { estadoModulo, licaoTemNota, NOTA_MINIMA, resultadoLicao } from '../lib/trilha';
import { dataCurta, NOME_IDIOMA, pct } from '../lib/util';

const NOME_TIPO: Record<string, string> = {
  apresentacao: 'frase',
  vocabulario: 'vocabulário',
  multipla: 'múltipla escolha',
  lacuna: 'lacuna',
  traducao: 'tradução',
  ordenar: 'montar frase',
  ditado: 'ditado',
  escuta: 'escuta',
  leitura: 'leitura',
  pronuncia: 'pronúncia',
  escrita: 'escrita',
};

export default function Modulo({ id }: { id: string }) {
  useModulos();
  const p = useProgresso((s) => s);
  const info = moduloPorId(id);
  if (!info) return <Vazio>Módulo não encontrado. Ele pode ter sido removido junto com o pacote.</Vazio>;
  const m = info.modulo;
  const est = estadoModulo(p, info);
  const coment = comentarioModulo(m.id);

  return (
    <div className="pagina estreita">
      <button type="button" className="link voltar" onClick={() => navigate('/trilha')}>
        ← Trilha de {NOME_IDIOMA[m.idioma].toLowerCase()}
      </button>
      <div className="cartao" style={{ borderTop: `4px solid ${COR_IDIOMA[m.idioma]}` }}>
        <div className="ex-rotulo">
          <Selo cor={COR_IDIOMA[m.idioma]}>{m.nivel}</Selo> {info.origem === 'base' ? 'Módulo inicial' : info.tituloOrigem}
        </div>
        <h1>{m.titulo}</h1>
        <p>{m.descricao}</p>
        {m.objetivos && m.objetivos.length > 0 && (
          <ul className="lista">
            {m.objetivos.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ul>
        )}
        <Barra valor={est.total ? est.feitas / est.total : 0} />
        <p className="tiny muted">
          {est.feitas} de {est.total} lições concluídas{est.nota !== null ? ` · média ${pct(est.nota)}` : ''}
        </p>
      </div>

      {coment && (
        <div className="cartao professor">
          <div className="professor-topo">
            <IconProfessor />
            <b>Avaliação do professor</b>
            {coment.nota !== undefined && <span className="nota-pill">{coment.nota.toLocaleString('pt-BR')}/10</span>}
          </div>
          <p>{coment.comentario}</p>
          <p className="tiny muted">Recebida em {dataCurta(coment.importadoEm)}</p>
        </div>
      )}

      <h2>Lições</h2>
      <div className="lista-licoes">
        {m.licoes.map((l, i) => {
          const r = resultadoLicao(p, m.id, l.id);
          const tipos = [...new Set(l.exercicios.map((e) => NOME_TIPO[e.tipo]))].join(', ');
          return (
            <button key={l.id} type="button" className={'licao-item' + (r?.concluida ? ' feita' : '')} onClick={() => navigate(`/licao/${encodeURIComponent(m.id)}/${encodeURIComponent(l.id)}`)}>
              <span className="licao-num">{r?.concluida ? <IconCerto /> : i + 1}</span>
              <span className="licao-info">
                <b>{l.titulo}</b>
                <span className="tiny muted">
                  {l.exercicios.length} exercícios · {tipos}
                </span>
              </span>
              <span className="licao-nota">
                {r && licaoTemNota(l) ? <span className={r.melhor >= NOTA_MINIMA ? 'txt-certo' : 'txt-erro'}>{pct(r.melhor)}</span> : r ? 'feita' : ''}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
