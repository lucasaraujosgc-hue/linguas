import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import type { Idioma } from '../shared/pacote.mjs';
import { BarraTopo } from './components/BarraTopo';
import { IconAjustes, IconCartoes, IconInicio, IconMic, IconProgresso, IconTeste, IconTrilha } from './components/Icons';
import { iniciarSincronizacao } from './lib/api';
import './lib/pacotes';
import { useRoute } from './lib/router';
import { useAjustes } from './lib/store';
import Inicio from './views/Inicio';
import Licao from './views/Licao';
import Modulo from './views/Modulo';
import Trilha from './views/Trilha';

const Nivelamento = lazy(() => import('./views/Nivelamento'));
const Pronuncia = lazy(() => import('./views/Pronuncia'));
const Revisoes = lazy(() => import('./views/Revisoes'));
const Progresso = lazy(() => import('./views/Progresso'));
const Ajustes = lazy(() => import('./views/Ajustes'));

const NAV: { href: string; rotulo: string; curto: string; icone: ReactNode; secoes: string[]; celular?: boolean }[] = [
  { href: '#/', rotulo: 'Início', curto: 'Início', icone: <IconInicio />, secoes: [''], celular: true },
  { href: '#/trilha', rotulo: 'Trilha', curto: 'Trilha', icone: <IconTrilha />, secoes: ['trilha', 'modulo', 'licao'], celular: true },
  { href: '#/nivelamento', rotulo: 'Nivelamento', curto: 'Teste', icone: <IconTeste />, secoes: ['nivelamento'] },
  { href: '#/pronuncia', rotulo: 'Pronúncia', curto: 'Pronúncia', icone: <IconMic />, secoes: ['pronuncia'], celular: true },
  { href: '#/revisoes', rotulo: 'Revisões', curto: 'Revisões', icone: <IconCartoes />, secoes: ['revisoes'], celular: true },
  { href: '#/progresso', rotulo: 'Progresso', curto: 'Progresso', icone: <IconProgresso />, secoes: ['progresso'], celular: true },
  { href: '#/ajustes', rotulo: 'Ajustes', curto: 'Ajustes', icone: <IconAjustes />, secoes: ['ajustes'] },
];

export default function App() {
  const { parts } = useRoute();
  const aj = useAjustes();
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    document.documentElement.dataset.tema = aj.tema;
  }, [aj.tema]);
  useEffect(() => {
    iniciarSincronizacao();
    let t: number | undefined;
    const aoToast = (e: Event) => {
      setToast((e as CustomEvent).detail);
      clearTimeout(t);
      t = window.setTimeout(() => setToast(null), 2600);
    };
    window.addEventListener('linguas-toast', aoToast);
    return () => window.removeEventListener('linguas-toast', aoToast);
  }, []);
  const secao = parts[0] ?? '';

  let pagina: ReactNode;
  switch (secao) {
    case '':
      pagina = <Inicio />;
      break;
    case 'trilha':
      pagina = <Trilha />;
      break;
    case 'modulo':
      pagina = <Modulo key={parts[1]} id={parts[1] ?? ''} />;
      break;
    case 'licao':
      pagina = <Licao key={`${parts[1]}/${parts[2]}`} moduloId={parts[1] ?? ''} licaoId={parts[2] ?? ''} />;
      break;
    case 'nivelamento':
      pagina = <Nivelamento key={parts[1] ?? ''} idioma={parts[1] as Idioma | undefined} />;
      break;
    case 'pronuncia':
      pagina = <Pronuncia />;
      break;
    case 'revisoes':
      pagina = <Revisoes />;
      break;
    case 'progresso':
      pagina = <Progresso />;
      break;
    case 'ajustes':
      pagina = <Ajustes />;
      break;
    default:
      pagina = <div className="vazio">Página não encontrada.</div>;
  }
  const emLicao = secao === 'licao' || (secao === 'nivelamento' && !!parts[1]);

  return (
    <div className={'app' + (emLicao ? ' em-licao' : '')} data-idioma={aj.idiomaAtivo}>
      <div className="faixa-status" aria-hidden />
      <aside className="barra-lateral">
        <a className="marca" href="#/">
          <span className="marca-logo" aria-hidden>
            <i className="m-en" />
            <i className="m-it" />
          </span>
          Línguas
        </a>
        {NAV.map((n) => (
          <a key={n.href} href={n.href} className={'nav-item' + (n.secoes.includes(secao) ? ' ativo' : '')}>
            {n.icone}
            {n.rotulo}
          </a>
        ))}
      </aside>
      <div className="coluna">
        {!emLicao && <BarraTopo />}
        <main className="principal">
          <Suspense fallback={<div className="vazio">Carregando…</div>}>{pagina}</Suspense>
        </main>
      </div>
      <nav className="nav-inferior" aria-label="Seções">
        {NAV.filter((n) => n.celular).map((n) => (
          <a key={n.href} href={n.href} className={n.secoes.includes(secao) ? 'ativo' : ''} aria-current={n.secoes.includes(secao) ? 'page' : undefined}>
            <span className="nav-icone">{n.icone}</span>
            {n.curto}
          </a>
        ))}
        <a href="#/ajustes" className={secao === 'ajustes' || secao === 'nivelamento' ? 'ativo' : ''} aria-current={secao === 'ajustes' ? 'page' : undefined}>
          <span className="nav-icone">
            <IconAjustes />
          </span>
          Mais
        </a>
      </nav>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
