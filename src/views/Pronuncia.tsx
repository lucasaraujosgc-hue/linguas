// Laboratório de pronúncia: qualquer frase, quantas vezes quiser, com histórico.
import { useEffect, useMemo, useState } from 'react';
import type { Idioma } from '../../shared/pacote.mjs';
import { NIVELAMENTOS } from '../content';
import { Ouvir } from '../components/Ouvir';
import { metodoPronuncia, Pronunciar } from '../components/Pronunciar';
import { SeletorIdioma, Titulo, useIdioma } from '../components/ui';
import { useStatusServidor } from '../lib/api';
import { useModulos } from '../lib/pacotes';
import { faixa } from '../lib/pronuncia';
import { useProgresso } from '../lib/store';

const EXTRAS: Record<Idioma, string[]> = {
  en: [
    'Is this the sheep or the ship?',
    'Three thin thieves thought a thousand thoughts.',
    'She sells seashells by the seashore.',
    'I would rather walk than run.',
    'Red lorry, yellow lorry.',
  ],
  it: ['Pala e palla, caro e carro, sete e sette.', 'Trentatré trentini entrarono a Trento.', 'Sopra la panca la capra campa.', 'Gli gnomi sognano giardini.', 'Vorrei un bicchiere di acqua frizzante.'],
};

function Grafico({ valores }: { valores: number[] }) {
  if (valores.length < 2) return null;
  const w = 240;
  const h = 56;
  const pts = valores.map((v, i) => `${(i / (valores.length - 1)) * w},${h - (Math.max(0, Math.min(100, v)) / 100) * h}`).join(' ');
  return (
    <svg className="grafico" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="Evolução das notas de pronúncia">
      <line x1="0" x2={w} y1={h - 0.8 * h} y2={h - 0.8 * h} className="grafico-ref" />
      <polyline points={pts} fill="none" />
    </svg>
  );
}

export default function Pronuncia() {
  const idioma = useIdioma();
  const st = useStatusServidor();
  const modulos = useModulos(idioma);
  const registros = useProgresso((p) => p.pronuncias);
  const sugestoes = useMemo(() => {
    const s = new Set<string>();
    for (const sec of NIVELAMENTOS[idioma].secoes) for (const it of sec.itens) if (it.ex.tipo === 'pronuncia') s.add(it.ex.texto);
    for (const m of modulos) for (const l of m.modulo.licoes) for (const e of l.exercicios) if (e.tipo === 'pronuncia') s.add(e.texto);
    EXTRAS[idioma].forEach((x) => s.add(x));
    return [...s];
  }, [idioma, modulos]);
  const [texto, setTexto] = useState<string | null>(null);
  useEffect(() => setTexto(null), [idioma]);
  const valor = texto ?? sugestoes[0] ?? '';
  const frase = valor.trim();
  const historico = Object.values(registros)
    .filter((r) => r.idioma === idioma)
    .sort((a, b) => b.em - a.em);
  const validas = historico.filter((r) => r.fonte === 'openpronounce' && r.confiavel && r.nota !== null);
  const media = validas.length ? Math.round(validas.slice(0, 10).reduce((s, r) => s + (r.nota ?? 0), 0) / Math.min(10, validas.length)) : null;
  const metodo = metodoPronuncia(st);

  return (
    <div className="pagina estreita">
      <Titulo direita={<SeletorIdioma />} sub="Ouça, grave e veja quais sons saíram diferentes.">
        Pronúncia
      </Titulo>

      <div className={'status-servico ' + (metodo === 'openpronounce' ? 'ok' : 'alerta')}>
        {metodo === 'openpronounce'
          ? `OpenPronounce no ar (modo ${st?.pronuncia.modo ?? 'leve'})${st?.pronuncia.pronto ? '' : ', carregando os modelos'}.`
          : metodo === 'navegador'
            ? 'OpenPronounce indisponível: usando o reconhecimento de voz do navegador (só confere as palavras).'
            : 'Sem como gravar aqui: abra pelo endereço HTTPS da VPS ou use o Chrome.'}
      </div>

      <div className="cartao">
        <label className="rotulo" htmlFor="frase-lab">
          Frase
        </label>
        <textarea id="frase-lab" className="input-texto" rows={2} value={valor} onChange={(e) => setTexto(e.target.value)} lang={idioma} spellCheck={false} />
        <p className="tiny muted">Frases curtas (até ~10 palavras) dão notas mais confiáveis.</p>
        <div className="chips">
          {sugestoes.slice(0, 14).map((s) => (
            <button key={s} type="button" className={'chip' + (s === frase ? ' ativo' : '')} onClick={() => setTexto(s)}>
              {s}
            </button>
          ))}
        </div>
        <Ouvir texto={frase} idioma={idioma} grande rotulo="Ouvir a frase" />
        {frase && <Pronunciar key={`${idioma}-${frase}`} texto={frase} idioma={idioma} origem="laboratorio" />}
      </div>

      <div className="cartao">
        <div className="linha-entre">
          <h3>Histórico</h3>
          {media !== null && (
            <span className="small">
              Média das últimas: <b style={{ color: faixa({ nota: media, fonte: 'openpronounce' }).cor }}>{media}</b>
            </span>
          )}
        </div>
        <Grafico valores={validas.slice(0, 20).reverse().map((r) => r.nota ?? 0)} />
        {historico.length === 0 && <p className="muted small">Suas gravações aparecem aqui.</p>}
        <div className="historico">
          {historico.slice(0, 12).map((r) => (
            <button key={r.id} type="button" className="hist-item" onClick={() => setTexto(r.texto)}>
              <b style={{ color: faixa(r).cor }}>{r.nota === null ? '–' : Math.round(r.nota)}</b>
              <span className="hist-texto">{r.texto}</span>
              <span className="tiny muted">
                {new Date(r.em).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                {r.fonte === 'navegador' ? ' · navegador' : ''}
                {!r.confiavel ? ' · pouco confiável' : ''}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
