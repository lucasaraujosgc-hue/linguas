// Início: os dois cursos lado a lado, o lembrete de avaliação e a última avaliação recebida.
import type { Idioma } from '../../shared/pacote.mjs';
import { Bandeira } from '../components/Bandeira';
import { IconCartoes, IconEnviar } from '../components/Icons';
import { Mascote } from '../components/Mascote';
import { Barra } from '../components/ui';
import { ultimaExportacao } from '../lib/exportar';
import { avaliacoes, useModulos } from '../lib/pacotes';
import { navigate } from '../lib/router';
import { vencido } from '../lib/srs';
import { mudarAjustes, useProgresso } from '../lib/store';
import { estadoModulo, modulosDaTrilha, nivelAtual, nivelamentosDe, proximaLicao } from '../lib/trilha';
import { DESCRICAO_NIVEL, NOME_IDIOMA } from '../lib/util';

function CartaoCurso({ idioma }: { idioma: Idioma }) {
  const p = useProgresso((s) => s);
  useModulos(idioma);
  const nivel = nivelAtual(p, idioma);
  const semNivelamento = nivelamentosDe(p, idioma).length === 0;
  const infos = modulosDaTrilha(idioma);
  const prox = proximaLicao(p, idioma);
  const vencidos = Object.values(p.cartoes).filter((c) => c.idioma === idioma && vencido(c)).length;
  const unidade = prox ? infos.findIndex((i) => i.modulo.id === prox.info.modulo.id) : -1;
  const est = prox ? estadoModulo(p, prox.info) : null;
  const ir = (rota: string) => {
    mudarAjustes({ idiomaAtivo: idioma });
    navigate(rota);
  };

  return (
    <article className="curso" data-idioma={idioma}>
      <header className="curso-topo">
        <Bandeira idioma={idioma} largura={46} />
        <div className="curso-nome">
          <h2>{NOME_IDIOMA[idioma]}</h2>
          <p>{nivel.fonte === 'padrao' ? 'Nível ainda não medido' : DESCRICAO_NIVEL[nivel.nivel]}</p>
        </div>
        <span className="selo-nivel">{nivel.fonte === 'padrao' ? '?' : nivel.nivel}</span>
      </header>

      {prox && est && (
        <div className="curso-unidade">
          <p className="curso-unidade-titulo">
            Unidade {unidade + 1}: {prox.info.modulo.titulo}
          </p>
          <Barra valor={est.total ? est.feitas / est.total : 0} />
          <p className="small muted">Próxima lição: {prox.licao.titulo}</p>
        </div>
      )}

      {semNivelamento ? (
        <button type="button" className="btn btn-primario btn-bloco" onClick={() => ir(`/nivelamento/${idioma}`)}>
          Fazer o teste de nivelamento
        </button>
      ) : prox ? (
        <button type="button" className="btn btn-primario btn-bloco" onClick={() => ir(`/licao/${encodeURIComponent(prox.info.modulo.id)}/${encodeURIComponent(prox.licao.id)}`)}>
          Continuar
        </button>
      ) : (
        <button type="button" className="btn btn-primario btn-bloco" onClick={() => navigate('/progresso')}>
          Pedir os próximos módulos
        </button>
      )}

      <div className="curso-rodape">
        <button type="button" className="btn btn-fantasma" onClick={() => ir('/revisoes')} disabled={!vencidos}>
          <IconCartoes /> {vencidos === 1 ? '1 revisão' : `${vencidos} revisões`}
        </button>
        <button type="button" className="btn btn-fantasma" onClick={() => ir('/trilha')}>
          Ver a trilha
        </button>
      </div>
    </article>
  );
}

export default function Inicio() {
  const p = useProgresso((s) => s);
  const hora = new Date().getHours();
  const ola = hora < 5 ? 'Boa noite' : hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
  const nome = p.ajustes.nome ? `, ${p.ajustes.nome.split(' ')[0]}` : '';
  const ultima = avaliacoes()[0];
  const ultExp = ultimaExportacao();
  const licoesDesde = Object.values(p.licoes).filter((l) => l.at > ultExp).length;

  return (
    <div className="pagina inicio">
      <section className="inicio-ola">
        <div>
          <h1>
            {ola}
            {nome}!
          </h1>
          <p>Inglês e italiano, um passo de cada vez.</p>
        </div>
        <Mascote pose="oi" largura={92} cor="var(--prim)" />
      </section>

      <div className="cursos">
        <CartaoCurso idioma="en" />
        <CartaoCurso idioma="it" />
      </div>

      {licoesDesde >= 5 && (
        <button type="button" className="cartao lembrete" onClick={() => navigate('/progresso')}>
          <span className="lembrete-icone">
            <IconEnviar />
          </span>
          <span>
            <b>Hora de uma avaliação</b>
            <span className="small muted">
              {licoesDesde} lições desde a última exportação. Envie seus resultados e receba os próximos módulos.
            </span>
          </span>
        </button>
      )}

      {ultima && (
        <section className="cartao professor" data-idioma={ultima.idioma}>
          <Mascote pose="oi" largura={58} cor="var(--prim)" />
          <div>
            <div className="professor-topo">
              <h3>Última avaliação de {NOME_IDIOMA[ultima.idioma].toLowerCase()}</h3>
              {ultima.avaliacao.nivelEstimado && <span className="nota-pill">{ultima.avaliacao.nivelEstimado}</span>}
            </div>
            <p>{ultima.avaliacao.resumo}</p>
            {ultima.avaliacao.proximosPassos?.[0] && <p className="small muted">Próximo passo: {ultima.avaliacao.proximosPassos[0]}</p>}
          </div>
        </section>
      )}
    </div>
  );
}
