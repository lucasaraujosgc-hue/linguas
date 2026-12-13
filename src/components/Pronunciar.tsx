// Grava a pessoa lendo a frase e mostra a avaliação.
// Com o serviço de pronúncia no ar: OpenPronounce (nota de 0 a 100, palavras e sons trocados).
// Sem ele: reconhecimento de voz do navegador (só confere se as palavras foram entendidas).
import { Fragment, useEffect, useRef, useState } from 'react';
import type { Idioma } from '../../shared/pacote.mjs';
import type { PronunciaRegistro } from '../../shared/progresso.mjs';
import { useStatusServidor, type StatusServidor } from '../lib/api';
import { dicaSom } from '../lib/dicas';
import { gravar, microfoneDisponivel, reconhecer, reconhecimentoDisponivel, type ControleGravacao } from '../lib/gravador';
import { avaliarNoNavegador, avaliarNoServidor, faixa, registrarPronuncia, type ResultadoPronuncia } from '../lib/pronuncia';
import { getProgresso } from '../lib/store';
import { pararFala } from '../lib/tts';
import { IconMic, IconParar } from './Icons';
import { PalavraFalada } from './TextoFalado';

export type MetodoPronuncia = 'openpronounce' | 'navegador' | 'nenhum';

export function metodoPronuncia(st: StatusServidor | null): MetodoPronuncia {
  const conectado = !!st && (!st.authRequired || st.authed);
  if (microfoneDisponivel() && conectado && st!.pronuncia?.disponivel) return 'openpronounce';
  if (reconhecimentoDisponivel()) return 'navegador';
  return 'nenhum';
}

type Fase = 'pronto' | 'gravando' | 'analisando' | 'resultado' | 'erro';

export function Pronunciar({
  texto,
  idioma,
  origem,
  onResultado,
}: {
  texto: string;
  idioma: Idioma;
  /** de onde veio, para o histórico: "laboratorio", "licao:…", "nivelamento:…" */
  origem: string;
  onResultado?: (r: ResultadoPronuncia, reg: PronunciaRegistro) => void;
}) {
  const st = useStatusServidor();
  const metodo = metodoPronuncia(st);
  const [fase, setFase] = useState<Fase>('pronto');
  const [nivel, setNivel] = useState(0);
  const [segundos, setSegundos] = useState(0);
  const [res, setRes] = useState<ResultadoPronuncia | null>(null);
  const [erro, setErro] = useState('');
  const ctrl = useRef<ControleGravacao | null>(null);
  const rec = useRef<{ parar: () => void } | null>(null);
  const relogio = useRef<number | null>(null);

  useEffect(
    () => () => {
      ctrl.current?.cancelar();
      rec.current?.parar();
      if (relogio.current) clearInterval(relogio.current);
    },
    [],
  );
  useEffect(() => {
    setFase('pronto');
    setRes(null);
    setErro('');
  }, [texto]);

  const iniciarRelogio = () => {
    setSegundos(0);
    const t0 = Date.now();
    relogio.current = window.setInterval(() => setSegundos(Math.floor((Date.now() - t0) / 1000)), 250);
  };
  const pararRelogio = () => {
    if (relogio.current) clearInterval(relogio.current);
    relogio.current = null;
  };

  function concluir(r: ResultadoPronuncia) {
    const reg = registrarPronuncia(r, texto, idioma, origem);
    setRes(r);
    setFase('resultado');
    onResultado?.(r, reg);
  }

  async function iniciar() {
    pararFala();
    setErro('');
    setRes(null);
    if (metodo === 'openpronounce') {
      try {
        ctrl.current = await gravar({ maxMs: 15000, aoNivel: setNivel, aoLimite: () => void finalizar() });
        setFase('gravando');
        iniciarRelogio();
      } catch (e) {
        setErro((e as Error)?.name === 'NotAllowedError' ? 'Permissão do microfone negada. Libere o microfone nas configurações do navegador.' : 'Não consegui acessar o microfone.');
        setFase('erro');
      }
    } else if (metodo === 'navegador') {
      const r = reconhecer(idioma, getProgresso().ajustes.sotaqueEn);
      rec.current = r;
      setFase('gravando');
      iniciarRelogio();
      try {
        const out = await r.resultado;
        pararRelogio();
        concluir(avaliarNoNavegador(out, texto, idioma));
      } catch (e) {
        pararRelogio();
        setErro((e as Error).message);
        setFase('erro');
      } finally {
        rec.current = null;
      }
    }
  }

  async function finalizar() {
    pararRelogio();
    setNivel(0);
    if (metodo === 'navegador') {
      rec.current?.parar();
      setFase('analisando');
      return;
    }
    const c = ctrl.current;
    ctrl.current = null;
    if (!c) return;
    setFase('analisando');
    const g = await c.parar();
    if (g.duracaoMs < 700 || g.blob.size < 1500) {
      setErro('A gravação ficou curta demais. Toque em gravar, leia a frase inteira e depois toque em parar.');
      setFase('erro');
      return;
    }
    try {
      concluir(await avaliarNoServidor(g, texto, idioma));
    } catch (e) {
      setErro((e as Error).message || 'Não foi possível avaliar a pronúncia.');
      setFase('erro');
    }
  }

  if (metodo === 'nenhum') {
    return (
      <div className="aviso">
        Para avaliar a pronúncia, abra o app pelo endereço HTTPS da sua VPS (com o serviço de pronúncia ligado) ou num navegador com reconhecimento de voz, como o Chrome.
      </div>
    );
  }

  return (
    <div className="pronunciar">
      <div className="pron-controles">
        {fase === 'gravando' ? (
          <button type="button" className="btn-gravar gravando" onClick={() => void finalizar()}>
            <IconParar />
            <span>Parar ({segundos}s)</span>
          </button>
        ) : (
          <button type="button" className="btn-gravar" onClick={() => void iniciar()} disabled={fase === 'analisando'}>
            <IconMic />
            <span>{fase === 'analisando' ? 'Analisando…' : fase === 'resultado' || fase === 'erro' ? 'Gravar de novo' : 'Gravar'}</span>
          </button>
        )}
        {fase === 'gravando' && metodo === 'openpronounce' && (
          <div className="medidor" aria-hidden>
            <i style={{ width: `${Math.round(nivel * 100)}%` }} />
          </div>
        )}
      </div>
      {fase === 'pronto' && (
        <p className="tiny muted">
          {metodo === 'openpronounce'
            ? st?.pronuncia.pronto
              ? 'Avaliação pelo OpenPronounce.'
              : 'Avaliação pelo OpenPronounce (a primeira análise pode demorar enquanto os modelos carregam).'
            : 'Serviço de pronúncia indisponível: usando o reconhecimento de voz do navegador (estimativa simples).'}
        </p>
      )}
      {fase === 'erro' && <div className="aviso erro">{erro}</div>}
      {fase === 'resultado' && res && <ResultadoPronunciaView r={res} idioma={idioma} />}
    </div>
  );
}

export function ResultadoPronunciaView({ r, idioma }: { r: ResultadoPronuncia; idioma: Idioma }) {
  const f = faixa(r);
  const erradas = r.palavras.filter((p) => p.erro);
  const dicas = new Map<string, string>();
  for (const p of erradas) for (const s of p.sons ?? []) {
    const d = dicaSom(s.esperado, idioma);
    if (d && !dicas.has(d)) dicas.set(d, s.esperado);
  }
  return (
    <div className="resultado-pron">
      <div className="pron-nota" style={{ borderColor: f.cor }}>
        <b style={{ color: f.cor }}>{r.nota === null ? '–' : Math.round(r.nota)}</b>
        <span>{f.rotulo}</span>
      </div>
      <div className="pron-detalhes">
        {r.notas && (r.notas.precisao != null || r.notas.fluencia != null) && (
          <div className="pron-sub">
            {r.notas.precisao != null && (
              <span>
                Precisão <b>{Math.round(r.notas.precisao)}</b>
              </span>
            )}
            {r.notas.fluencia != null && (
              <span>
                Fluência <b>{Math.round(r.notas.fluencia)}</b>
              </span>
            )}
            {r.notas.prosodia != null && (
              <span>
                Prosódia <b>{Math.round(r.notas.prosodia)}</b>
              </span>
            )}
          </div>
        )}
        <p className="pron-frase">
          {r.palavras.map((p, i) => (
            <Fragment key={i}>
              <PalavraFalada
                palavra={p.palavra}
                idioma={idioma}
                className={p.erro ? (p.faltou ? 'p-faltou' : 'p-erro') : 'p-ok'}
                title={p.erro && p.esperado ? `esperado /${p.esperado}/, ouvido /${p.ouvido ?? ''}/` : undefined}
              />{' '}
            </Fragment>
          ))}
        </p>
        {erradas.length > 0 && (
          <ul className="pron-erros">
            {erradas.slice(0, 6).map((p, i) => (
              <li key={i}>
                <b>{p.palavra}</b>
                {p.faltou ? ': não ouvi esta palavra' : p.esperado ? `: esperado /${p.esperado}/, ouvi /${p.ouvido || '…'}/` : p.ouvido ? `: entendi "${p.ouvido}"` : ''}
              </li>
            ))}
          </ul>
        )}
        {[...dicas.keys()].slice(0, 3).map((d) => (
          <p key={d} className="dica">
            <b>/{dicas.get(d)}/</b> {d}
          </p>
        ))}
        {r.motivos.length > 0 && <p className="aviso">Atenção: {r.motivos.join('; ')}. A nota pode não refletir sua pronúncia; grave de novo.</p>}
        {r.fonte === 'navegador' && <p className="tiny muted">Estimativa pelo reconhecimento de voz do navegador, que só confere se as palavras foram entendidas{r.transcricao ? ` (entendi: "${r.transcricao}")` : ''}.</p>}
      </div>
    </div>
  );
}
