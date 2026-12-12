// A trilha do idioma ativo: módulos agrupados por nível, com progresso e nota.
import type { Nivel } from '../../shared/pacote.mjs';
import { IconSeta } from '../components/Icons';
import { Barra, COR_IDIOMA, SeletorIdioma, Selo, Titulo, useIdioma } from '../components/ui';
import { useModulos } from '../lib/pacotes';
import { navigate } from '../lib/router';
import { useProgresso } from '../lib/store';
import { estadoModulo, modulosDaTrilha, nivelAtual, nivelamentosDe, proximaLicao, type EstadoModulo } from '../lib/trilha';
import { DESCRICAO_NIVEL, NIVEIS_ORDEM, NOME_IDIOMA, pct } from '../lib/util';

const ROTULO_STATUS = { 'nao-iniciado': 'Não iniciado', 'em-andamento': 'Em andamento', concluido: 'Concluído' };

export default function Trilha() {
  const idioma = useIdioma();
  useModulos(idioma);
  const p = useProgresso((s) => s);
  const estados = modulosDaTrilha(idioma).map((info) => estadoModulo(p, info));
  const nivel = nivelAtual(p, idioma);
  const prox = proximaLicao(p, idioma);
  const semNivelamento = nivelamentosDe(p, idioma).length === 0;
  const soBase = estados.every((e) => e.info.origem === 'base');
  const porNivel = NIVEIS_ORDEM.map((n) => [n, estados.filter((e) => e.info.modulo.nivel === n)] as [Nivel, EstadoModulo[]]).filter(([, l]) => l.length);

  return (
    <div className="pagina">
      <Titulo
        direita={<SeletorIdioma />}
        sub={nivel.fonte === 'padrao' ? 'Nível ainda não medido: faça o teste de nivelamento.' : `Nível atual: ${nivel.nivel} (${DESCRICAO_NIVEL[nivel.nivel]})${nivel.fonte === 'avaliacao' ? ', pela última avaliação' : ', pelo nivelamento'}.`}
      >
        Trilha de {NOME_IDIOMA[idioma].toLowerCase()}
      </Titulo>

      {prox && (
        <button type="button" className="cartao proximo" style={{ borderLeftColor: COR_IDIOMA[idioma] }} onClick={() => navigate(`/licao/${encodeURIComponent(prox.info.modulo.id)}/${encodeURIComponent(prox.licao.id)}`)}>
          <div>
            <div className="ex-rotulo">Próximo passo</div>
            <b>{prox.licao.titulo}</b>
            <div className="small muted">{prox.info.modulo.titulo}</div>
          </div>
          <IconSeta />
        </button>
      )}

      {(semNivelamento || soBase) && (
        <div className="cartao destaque">
          <h3>Como a trilha cresce</h3>
          <p>
            O app vem só com um módulo inicial. Os próximos são feitos sob medida: {semNivelamento ? 'faça o teste de nivelamento, ' : ''}exporte seus resultados e envie para o Claude. Ele avalia e devolve um pacote de módulos em JSON, que você importa na tela Progresso.
          </p>
          <div className="botoes-linha">
            {semNivelamento && (
              <button type="button" className="btn btn-primario" onClick={() => navigate(`/nivelamento/${idioma}`)}>
                Fazer o nivelamento
              </button>
            )}
            <button type="button" className="btn" onClick={() => navigate('/progresso')}>
              Exportar e importar
            </button>
          </div>
        </div>
      )}

      {porNivel.map(([n, lista]) => (
        <section key={n} className="nivel-bloco">
          <h2 className="nivel-titulo">
            <Selo cor={COR_IDIOMA[idioma]}>{n}</Selo> {DESCRICAO_NIVEL[n]}
          </h2>
          <div className="grade-2">
            {lista.map((e) => (
              <button key={e.info.modulo.id} type="button" className={`cartao modulo-card status-${e.status}`} onClick={() => navigate(`/modulo/${encodeURIComponent(e.info.modulo.id)}`)}>
                <div className="modulo-topo">
                  <b>{e.info.modulo.titulo}</b>
                  {e.nota !== null && <span className="nota-pill">{pct(e.nota)}</span>}
                </div>
                <p className="small muted">{e.info.modulo.descricao}</p>
                <Barra valor={e.total ? e.feitas / e.total : 0} fino />
                <div className="tiny muted modulo-rodape">
                  <span>
                    {ROTULO_STATUS[e.status]} · {e.feitas}/{e.total} lições
                  </span>
                  <span>{e.info.origem === 'base' ? 'Módulo inicial' : e.info.tituloOrigem}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
