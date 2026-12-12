// Início: o próximo passo em cada idioma, as revisões do dia e a última avaliação.
import type { Idioma } from '../../shared/pacote.mjs';
import { IconCartoes, IconFogo, IconProfessor, IconSeta } from '../components/Icons';
import { Barra, COR_IDIOMA, Selo } from '../components/ui';
import { avaliacoes, useModulos } from '../lib/pacotes';
import { navigate } from '../lib/router';
import { vencido } from '../lib/srs';
import { mudarAjustes, sequenciaDias, useProgresso } from '../lib/store';
import { estadoModulo, modulosDaTrilha, nivelAtual, nivelamentosDe, proximaLicao } from '../lib/trilha';
import { DESCRICAO_NIVEL, hoje, NOME_IDIOMA } from '../lib/util';
import { ultimaExportacao } from '../lib/exportar';

function CartaoIdioma({ idioma }: { idioma: Idioma }) {
  const p = useProgresso((s) => s);
  useModulos(idioma);
  const nivel = nivelAtual(p, idioma);
  const semNivelamento = nivelamentosDe(p, idioma).length === 0;
  const estados = modulosDaTrilha(idioma).map((i) => estadoModulo(p, i));
  const concluidos = estados.filter((e) => e.status === 'concluido').length;
  const prox = proximaLicao(p, idioma);
  const vencidos = Object.values(p.cartoes).filter((c) => c.idioma === idioma && vencido(c)).length;
  const ir = (rota: string) => {
    mudarAjustes({ idiomaAtivo: idioma });
    navigate(rota);
  };
  return (
    <div className="cartao cartao-idioma" style={{ borderTopColor: COR_IDIOMA[idioma] }}>
      <div className="linha-entre">
        <h2>{NOME_IDIOMA[idioma]}</h2>
        <Selo cor={COR_IDIOMA[idioma]}>{nivel.fonte === 'padrao' ? '?' : nivel.nivel}</Selo>
      </div>
      <p className="small muted">
        {nivel.fonte === 'padrao' ? 'Nível ainda não medido' : DESCRICAO_NIVEL[nivel.nivel]} · {concluidos}/{estados.length} módulos concluídos
      </p>
      <Barra valor={estados.length ? concluidos / estados.length : 0} fino cor={COR_IDIOMA[idioma]} />
      {semNivelamento ? (
        <button type="button" className="btn btn-primario btn-bloco" onClick={() => ir(`/nivelamento/${idioma}`)}>
          Fazer o teste de nivelamento
        </button>
      ) : prox ? (
        <button type="button" className="btn btn-primario btn-bloco" onClick={() => ir(`/licao/${encodeURIComponent(prox.info.modulo.id)}/${encodeURIComponent(prox.licao.id)}`)}>
          Continuar: {prox.licao.titulo} <IconSeta />
        </button>
      ) : (
        <button type="button" className="btn btn-primario btn-bloco" onClick={() => navigate('/progresso')}>
          Trilha em dia: pedir novos módulos
        </button>
      )}
      <div className="botoes-linha">
        <button type="button" className="btn btn-fantasma" onClick={() => ir('/revisoes')} disabled={!vencidos}>
          <IconCartoes /> {vencidos} revisões
        </button>
        <button type="button" className="btn btn-fantasma" onClick={() => ir('/trilha')}>
          Ver trilha
        </button>
      </div>
    </div>
  );
}

export default function Inicio() {
  const p = useProgresso((s) => s);
  const seq = sequenciaDias(p);
  const dia = p.dias[hoje()];
  const minutos = Math.round(dia?.minutos ?? 0);
  const meta = p.ajustes.metaMinutos;
  const hora = new Date().getHours();
  const ola = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
  const ultima = avaliacoes()[0];
  const ultExp = ultimaExportacao();
  const licoesDesde = Object.values(p.licoes).filter((l) => l.at > ultExp).length;

  return (
    <div className="pagina">
      <header className="inicio-topo">
        <div>
          <h1>
            {ola}
            {p.ajustes.nome ? `, ${p.ajustes.nome.split(' ')[0]}` : ''}!
          </h1>
          <p className="muted">Inglês e italiano, um passo de cada vez.</p>
        </div>
        <div className="inicio-numeros">
          <div title="Dias seguidos estudando" className={seq ? 'fogo' : ''}>
            <IconFogo /> <b>{seq}</b>
            <span>dias</span>
          </div>
          <div title="Minutos hoje">
            <b>
              {minutos}/{meta}
            </b>
            <span>min hoje</span>
          </div>
        </div>
      </header>
      <Barra valor={meta ? minutos / meta : 0} />

      <div className="grade-2">
        <CartaoIdioma idioma="en" />
        <CartaoIdioma idioma="it" />
      </div>

      {licoesDesde >= 5 && (
        <button type="button" className="cartao proximo" onClick={() => navigate('/progresso')}>
          <div>
            <div className="ex-rotulo">Hora de uma avaliação</div>
            <b>{licoesDesde} lições feitas desde a última exportação</b>
            <div className="small muted">Exporte os resultados e peça os próximos módulos.</div>
          </div>
          <IconSeta />
        </button>
      )}

      {ultima && (
        <div className="cartao professor">
          <div className="professor-topo">
            <IconProfessor />
            <b>Última avaliação · {NOME_IDIOMA[ultima.idioma]}</b>
            {ultima.avaliacao.nivelEstimado && <Selo cor={COR_IDIOMA[ultima.idioma]}>{ultima.avaliacao.nivelEstimado}</Selo>}
          </div>
          <p>{ultima.avaliacao.resumo}</p>
          {ultima.avaliacao.proximosPassos?.[0] && <p className="small">Próximo passo: {ultima.avaliacao.proximosPassos[0]}</p>}
        </div>
      )}
    </div>
  );
}
