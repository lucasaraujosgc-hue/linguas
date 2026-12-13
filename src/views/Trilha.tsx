// A trilha do idioma ativo, desenhada como um caminho: cada módulo é uma unidade e cada lição, um círculo.
import { useEffect, useState, type CSSProperties } from 'react';
import type { Licao } from '../../shared/pacote.mjs';
import { IconCertoGrosso, IconEstrela, IconLivro, IconTrofeu } from '../components/Icons';
import { IconeLicao } from '../components/IconeLicao';
import { Mascote, type Pose } from '../components/Mascote';
import { useIdioma } from '../components/ui';
import { comentarioModulo, useModulos } from '../lib/pacotes';
import { navigate } from '../lib/router';
import { useProgresso } from '../lib/store';
import { estadoModulo, licaoTemNota, modulosDaTrilha, nivelamentosDe, proximaLicao, resultadoLicao } from '../lib/trilha';
import { DESCRICAO_NIVEL, pct } from '../lib/util';

/** Deslocamento horizontal (px) de cada círculo: desenha a curva do caminho. */
const ONDA = [0, 46, 72, 46, 0, -46, -72, -46];
const POSES: Pose[] = ['oi', 'fones', 'pensa'];

type EstadoNo = 'feito' | 'atual' | 'futuro';

const estrelasDe = (nota: number) => (nota >= 0.95 ? 3 : nota >= 0.8 ? 2 : 1);
const rotaLicao = (moduloId: string, licaoId: string) => `/licao/${encodeURIComponent(moduloId)}/${encodeURIComponent(licaoId)}`;
const estilo = (vars: Record<string, string | number>) => vars as CSSProperties;

function Estrelas({ n }: { n: number }) {
  return (
    <span className="estrelas" aria-label={`${n} de 3 estrelas`}>
      {[1, 2, 3].map((i) => (
        <IconEstrela key={i} className={i <= n ? 'ganha' : ''} />
      ))}
    </span>
  );
}

function NoLicao({
  licao,
  moduloId,
  indice,
  total,
  estado,
  melhor,
  temNota,
  aberto,
  onAbrir,
}: {
  licao: Licao;
  moduloId: string;
  indice: number;
  total: number;
  estado: EstadoNo;
  melhor: number | null;
  temNota: boolean;
  aberto: boolean;
  onAbrir: () => void;
}) {
  const rotulo = estado === 'feito' ? 'concluída' : estado === 'atual' ? 'próxima lição' : 'ainda não feita';
  return (
    <>
      {estado === 'atual' && !aberto && (
        <span className="no-bolha" aria-hidden>
          {melhor !== null ? 'Continuar' : 'Começar'}
        </span>
      )}
      <button type="button" className={`no no-${estado}`} aria-expanded={aberto} aria-label={`${licao.titulo}, ${rotulo}`} onClick={onAbrir}>
        {estado === 'feito' ? <IconCertoGrosso /> : <IconeLicao licao={licao} />}
      </button>
      {estado === 'feito' && melhor !== null && <Estrelas n={temNota ? estrelasDe(melhor) : 3} />}
      {aberto && (
        <div className="no-pop" role="dialog" aria-label={licao.titulo}>
          <p className="no-pop-num">
            Lição {indice + 1} de {total}
          </p>
          <h3>{licao.titulo}</h3>
          <p className="no-pop-info">
            {licao.exercicios.length} exercícios
            {melhor !== null && temNota ? `, melhor nota ${pct(melhor)}` : ''}
          </p>
          <button type="button" className="btn btn-bloco no-pop-btn" onClick={() => navigate(rotaLicao(moduloId, licao.id))}>
            {estado === 'feito' ? 'Refazer' : melhor !== null ? 'Continuar' : 'Começar'}
          </button>
        </div>
      )}
    </>
  );
}

export default function Trilha() {
  const idioma = useIdioma();
  useModulos(idioma);
  const p = useProgresso((s) => s);
  const [aberto, setAberto] = useState<string | null>(null);
  const infos = modulosDaTrilha(idioma);
  const prox = proximaLicao(p, idioma);
  const semNivelamento = nivelamentosDe(p, idioma).length === 0;

  useEffect(() => setAberto(null), [idioma]);
  // leva o próximo passo para o meio da tela, se ele estiver mais abaixo
  useEffect(() => {
    const no = document.querySelector('.no-atual');
    if (!no) return;
    const r = no.getBoundingClientRect();
    if (r.bottom > window.innerHeight - 120) no.scrollIntoView({ block: 'center' });
  }, [idioma]);

  return (
    <div className="trilha">
      {aberto && <button type="button" className="pop-fundo" aria-label="Fechar" onClick={() => setAberto(null)} />}

      {semNivelamento && (
        <section className="trilha-aviso">
          <Mascote pose="pensa" largura={86} cor="var(--prim)" />
          <div>
            <h2>Descubra seu nível</h2>
            <p>O teste leva de 15 a 25 minutos e mostra por onde começar.</p>
            <button type="button" className="btn btn-primario" onClick={() => navigate(`/nivelamento/${idioma}`)}>
              Fazer o teste de nivelamento
            </button>
          </div>
        </section>
      )}

      {infos.map((info, ui) => {
        const m = info.modulo;
        const est = estadoModulo(p, info);
        const lado = ui % 2 === 0 ? 1 : -1;
        const novoNivel = ui === 0 || infos[ui - 1].modulo.nivel !== m.nivel;
        const coment = comentarioModulo(m.id);
        const itens = m.licoes.length + 1;
        const concluida = est.status === 'concluido';
        return (
          <section key={m.id} className={'unidade' + (concluida ? ' concluida' : '')} data-nivel={m.nivel}>
            {novoNivel && (
              <div className="nivel-divisor">
                <span>
                  {DESCRICAO_NIVEL[m.nivel]} ({m.nivel})
                </span>
              </div>
            )}
            <header className="unidade-faixa">
              <div className="unidade-texto">
                <p className="unidade-num">Unidade {ui + 1}</p>
                <h2>{m.titulo}</h2>
                <p className="unidade-info">
                  <span>
                    {est.feitas} de {est.total} lições
                  </span>
                  {coment?.nota !== undefined && <span className="unidade-nota">Nota {coment.nota.toLocaleString('pt-BR')}</span>}
                </p>
              </div>
              <button type="button" className="unidade-guia" onClick={() => navigate(`/modulo/${encodeURIComponent(m.id)}`)} aria-label={`Guia da unidade ${ui + 1}: ${m.titulo}`}>
                <IconLivro />
                <span>Guia</span>
              </button>
            </header>

            <div className="caminho-area">
              <ol className="caminho">
                {m.licoes.map((l, i) => {
                  const r = resultadoLicao(p, m.id, l.id);
                  const estado: EstadoNo = r?.concluida ? 'feito' : prox && prox.info.modulo.id === m.id && prox.licao.id === l.id ? 'atual' : 'futuro';
                  const chave = `${m.id}/${l.id}`;
                  return (
                    <li
                      key={l.id}
                      className={[estado === 'atual' ? 'atual' : '', aberto === chave ? 'com-pop' : ''].filter(Boolean).join(' ') || undefined}
                      style={estilo({ '--x': `${lado * ONDA[i % ONDA.length]}px` })}
                    >
                      <NoLicao
                        licao={l}
                        moduloId={m.id}
                        indice={i}
                        total={m.licoes.length}
                        estado={estado}
                        melhor={r ? r.melhor : null}
                        temNota={licaoTemNota(l)}
                        aberto={aberto === chave}
                        onAbrir={() => setAberto((a) => (a === chave ? null : chave))}
                      />
                    </li>
                  );
                })}
                <li style={estilo({ '--x': `${lado * ONDA[m.licoes.length % ONDA.length]}px` })}>
                  <button
                    type="button"
                    className={'no no-trofeu' + (concluida ? ' feito' : '')}
                    onClick={() => navigate(`/modulo/${encodeURIComponent(m.id)}`)}
                    aria-label={concluida ? `Unidade ${ui + 1} concluída${est.nota !== null ? `, média ${pct(est.nota)}` : ''}` : `Fim da unidade ${ui + 1}`}
                  >
                    <IconTrofeu />
                  </button>
                </li>
              </ol>
              <Mascote
                className="caminho-mascote"
                pose={concluida ? 'festa' : POSES[ui % POSES.length]}
                largura={104}
                cor="var(--u)"
                style={estilo({ '--lado': -lado, top: `calc(var(--passo) * ${Math.min(1.5, (itens - 1) / 2)} + 10px)` })}
              />
            </div>
          </section>
        );
      })}

      <section className="proxima-unidade">
        <Mascote pose="pensa" largura={84} cor="var(--prim)" />
        <div>
          <h2>Próxima unidade</h2>
          <p>
            {prox
              ? 'Ela é montada a partir das suas notas. Termine as lições acima e envie seus resultados para avaliação.'
              : 'Você fez tudo o que tinha aqui. Exporte seus resultados e envie para o Claude montar a próxima unidade.'}
          </p>
          <button type="button" className={'btn' + (prox ? '' : ' btn-primario')} onClick={() => navigate('/progresso')}>
            Exportar resultados
          </button>
        </div>
      </section>
    </div>
  );
}
