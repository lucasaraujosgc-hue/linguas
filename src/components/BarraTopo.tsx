// Barra do topo: curso ativo (com troca de idioma), sequência de dias, revisões e a meta do dia.
import { useState, type ReactNode } from 'react';
import type { Idioma } from '../../shared/pacote.mjs';
import { useModulos } from '../lib/pacotes';
import { navigate } from '../lib/router';
import { vencido } from '../lib/srs';
import { mudarAjustes, sequenciaDias, useProgresso } from '../lib/store';
import { nivelAtual, nivelamentosDe, proximaLicao } from '../lib/trilha';
import { clamp, DESCRICAO_NIVEL, hoje, NOME_IDIOMA } from '../lib/util';
import { Bandeira } from './Bandeira';
import { IconCartoesCheio, IconChama, IconSetaBaixo } from './Icons';

/** Anel de progresso (0 a 1). */
export function Anel({ valor, tamanho = 28, espessura = 4, children }: { valor: number; tamanho?: number; espessura?: number; children?: ReactNode }) {
  const r = (tamanho - espessura) / 2;
  const c = 2 * Math.PI * r;
  const v = clamp(valor, 0, 1);
  return (
    <span className={'anel' + (v >= 1 ? ' completo' : '')} style={{ width: tamanho, height: tamanho }}>
      <svg viewBox={`0 0 ${tamanho} ${tamanho}`} width={tamanho} height={tamanho} aria-hidden>
        <circle cx={tamanho / 2} cy={tamanho / 2} r={r} className="anel-trilho" strokeWidth={espessura} fill="none" />
        <circle
          cx={tamanho / 2}
          cy={tamanho / 2}
          r={r}
          className="anel-valor"
          strokeWidth={espessura}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          transform={`rotate(-90 ${tamanho / 2} ${tamanho / 2})`}
        />
      </svg>
      {children && <span className="anel-dentro">{children}</span>}
    </span>
  );
}

function OpcaoCurso({ idioma, ativo, onEscolher }: { idioma: Idioma; ativo: boolean; onEscolher: () => void }) {
  const p = useProgresso((s) => s);
  useModulos(idioma);
  const nivel = nivelAtual(p, idioma);
  const prox = proximaLicao(p, idioma);
  const semTeste = nivelamentosDe(p, idioma).length === 0;
  return (
    <button type="button" role="menuitemradio" aria-checked={ativo} data-idioma={idioma} className={'opcao-curso' + (ativo ? ' ativo' : '')} onClick={onEscolher}>
      <Bandeira idioma={idioma} largura={40} />
      <span className="opcao-curso-texto">
        <b>{NOME_IDIOMA[idioma]}</b>
        <span>{semTeste ? 'Faça o teste de nivelamento' : prox ? `Próxima lição: ${prox.licao.titulo}` : 'Trilha em dia'}</span>
      </span>
      <span className="selo-nivel" title={nivel.fonte === 'padrao' ? 'Nível ainda não medido' : DESCRICAO_NIVEL[nivel.nivel]}>
        {nivel.fonte === 'padrao' ? '?' : nivel.nivel}
      </span>
    </button>
  );
}

export function BarraTopo() {
  const p = useProgresso((s) => s);
  const idioma = p.ajustes.idiomaAtivo;
  const [menu, setMenu] = useState(false);
  const seq = sequenciaDias(p);
  const minutos = Math.round(p.dias[hoje()]?.minutos ?? 0);
  const meta = p.ajustes.metaMinutos;
  const vencidos = Object.values(p.cartoes).filter((c) => c.idioma === idioma && vencido(c)).length;

  return (
    <header className="barra-topo">
      <div className="barra-topo-dentro">
        <button type="button" className="curso-botao" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
          <Bandeira idioma={idioma} largura={34} />
          <span>{NOME_IDIOMA[idioma]}</span>
          <IconSetaBaixo className={'curso-seta' + (menu ? ' aberta' : '')} />
        </button>
        <div className="stats">
          <span className={'stat stat-fogo' + (seq ? '' : ' apagado')} title="Dias seguidos estudando">
            <IconChama />
            {seq}
          </span>
          <button type="button" className={'stat stat-revisoes' + (vencidos ? '' : ' apagado')} title="Revisões para hoje" onClick={() => navigate('/revisoes')}>
            <IconCartoesCheio />
            {vencidos}
          </button>
          <span className="stat stat-meta" title={`Meta do dia: ${minutos} de ${meta} minutos`}>
            <Anel valor={meta ? minutos / meta : 0} />
            <span>
              {minutos}
              <small>/{meta}</small>
            </span>
          </span>
        </div>
      </div>
      {menu && (
        <>
          <button type="button" className="menu-fundo" aria-label="Fechar" onClick={() => setMenu(false)} />
          <div className="menu-curso" role="menu" aria-label="Escolher o curso">
            {(['en', 'it'] as Idioma[]).map((i) => (
              <OpcaoCurso
                key={i}
                idioma={i}
                ativo={i === idioma}
                onEscolher={() => {
                  mudarAjustes({ idiomaAtivo: i });
                  setMenu(false);
                }}
              />
            ))}
          </div>
        </>
      )}
    </header>
  );
}
