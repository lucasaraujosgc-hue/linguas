// Exercícios de digitar: lacuna, tradução e ditado.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ExDitado, ExLacuna, ExTraducao } from '../../../shared/pacote.mjs';
import { corrigirDitado, corrigirTexto, type Correcao, type PalavraDiff } from '../../lib/normalizar';
import { NOME_IDIOMA } from '../../lib/util';
import { Ouvir } from '../Ouvir';
import { TextoFalado } from '../TextoFalado';
import { Feedback } from './Feedback';
import { resultado, type PropsExercicio } from './tipos';

function useFoco<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    // no celular, abrir o teclado sozinho atrapalha a leitura do enunciado
    if (window.matchMedia('(pointer: fine)').matches) ref.current?.focus({ preventScroll: true });
  }, []);
  return ref;
}

export function ExLacunaView({ ex, idioma, modo, onConcluir }: PropsExercicio<ExLacuna>) {
  const [valor, setValor] = useState('');
  const [corr, setCorr] = useState<Correcao | null>(null);
  const [dica, setDica] = useState(false);
  const input = useFoco<HTMLInputElement>();
  const [antes, depois] = ex.frase.split('___');

  const fim = (c: Correcao) => onConcluir(resultado(ex, { nota: c.nota, pergunta: ex.frase, resposta: valor.trim(), esperado: c.esperado }));
  const verificar = (e?: FormEvent) => {
    e?.preventDefault();
    if (!valor.trim() || corr) return;
    const c = corrigirTexto(valor, ex.respostas, idioma, { tolerante: false });
    if (modo === 'teste') fim(c);
    else setCorr(c);
  };

  return (
    <form className="exercicio" onSubmit={verificar}>
      <div className="ex-rotulo">Complete a frase</div>
      <p className="frase-lacuna" lang={idioma}>
        {antes && <TextoFalado texto={antes} idioma={idioma} />}
        <input
          ref={input}
          className={'input-lacuna' + (corr ? ` ${corr.veredito}` : '')}
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          disabled={!!corr}
          size={Math.max(6, (ex.respostas[0]?.length ?? 6) + 2)}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Resposta"
        />
        {depois && <TextoFalado texto={depois} idioma={idioma} />}
      </p>
      {ex.traducao && <p className="muted small">{ex.traducao}</p>}
      {ex.dica && !corr && (dica ? <p className="dica">{ex.dica}</p> : <button type="button" className="link" onClick={() => setDica(true)}>Ver dica</button>)}
      {!corr && (
        <div className="ex-acoes">
          <button type="submit" className="btn btn-primario" disabled={!valor.trim()}>
            {modo === 'teste' ? 'Confirmar' : 'Verificar'}
          </button>
        </div>
      )}
      {corr && (
        <Feedback idioma={idioma} veredito={corr.veredito} esperado={corr.esperado} aviso={corr.aviso} explicacao={ex.explicacao} onContinuar={() => fim(corr)}>
          <Ouvir texto={ex.frase.replace('___', corr.esperado)} idioma={idioma} />
        </Feedback>
      )}
    </form>
  );
}

export function ExTraducaoView({ ex, idioma, modo, onConcluir }: PropsExercicio<ExTraducao>) {
  const [valor, setValor] = useState('');
  const [corr, setCorr] = useState<Correcao | null>(null);
  const [dica, setDica] = useState(false);
  const area = useFoco<HTMLTextAreaElement>();
  const paraAlvo = ex.sentido === 'para-alvo';

  const fim = (c: Correcao) => onConcluir(resultado(ex, { nota: c.nota, pergunta: ex.origem, resposta: valor.trim(), esperado: c.esperado }));
  const verificar = (e?: FormEvent) => {
    e?.preventDefault();
    if (!valor.trim() || corr) return;
    const c = corrigirTexto(valor, ex.respostas, paraAlvo ? idioma : 'pt', { tolerante: true });
    if (modo === 'teste') fim(c);
    else setCorr(c);
  };

  return (
    <form className="exercicio" onSubmit={verificar}>
      <div className="ex-rotulo">{paraAlvo ? `Traduza para o ${NOME_IDIOMA[idioma].toLowerCase()}` : 'Traduza para o português'}</div>
      <h2 className="ex-enunciado" lang={paraAlvo ? 'pt-BR' : idioma}>
        {paraAlvo ? ex.origem : <TextoFalado texto={ex.origem} idioma={idioma} />}
      </h2>
      {!paraAlvo && <Ouvir texto={ex.origem} idioma={idioma} auto />}
      <textarea
        ref={area}
        className="input-texto"
        rows={3}
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            verificar();
          }
        }}
        disabled={!!corr}
        placeholder="Digite a tradução"
        autoCapitalize="sentences"
        autoCorrect="off"
        spellCheck={false}
        lang={paraAlvo ? idioma : 'pt-BR'}
      />
      {ex.dica && !corr && (dica ? <p className="dica">{ex.dica}</p> : <button type="button" className="link" onClick={() => setDica(true)}>Ver dica</button>)}
      {!corr && (
        <div className="ex-acoes">
          <button type="submit" className="btn btn-primario" disabled={!valor.trim()}>
            {modo === 'teste' ? 'Confirmar' : 'Verificar'}
          </button>
        </div>
      )}
      {corr && (
        <Feedback idioma={idioma} veredito={corr.veredito} esperado={corr.esperado} aviso={corr.aviso} explicacao={ex.explicacao} onContinuar={() => fim(corr)}>
          {paraAlvo && <Ouvir texto={corr.esperado} idioma={idioma} />}
        </Feedback>
      )}
    </form>
  );
}

export function DiffPalavras({ diff }: { diff: PalavraDiff[] }) {
  return (
    <p className="diff">
      {diff.map((p, i) => (
        <span key={i} className={`d-${p.estado}`} title={p.estado === 'errada' ? `você escreveu "${p.escrito}"` : p.estado === 'faltou' ? 'faltou' : p.estado === 'sobrou' ? 'sobrou' : undefined}>
          {p.palavra}{' '}
        </span>
      ))}
    </p>
  );
}

export function ExDitadoView({ ex, idioma, modo, onConcluir }: PropsExercicio<ExDitado>) {
  const [valor, setValor] = useState('');
  const [corr, setCorr] = useState<ReturnType<typeof corrigirDitado> | null>(null);
  const area = useFoco<HTMLTextAreaElement>();

  const fim = (c: Correcao) => onConcluir(resultado(ex, { nota: c.nota, pergunta: `Ditado: ${ex.texto}`, resposta: valor.trim(), esperado: ex.texto }));
  const verificar = (e?: FormEvent) => {
    e?.preventDefault();
    if (!valor.trim() || corr) return;
    const c = corrigirDitado(valor, ex.texto, idioma);
    if (modo === 'teste') fim(c);
    else setCorr(c);
  };

  return (
    <form className="exercicio" onSubmit={verificar}>
      <div className="ex-rotulo">Escreva o que ouvir</div>
      <Ouvir texto={ex.texto} idioma={idioma} auto grande rotulo="Ouvir" />
      <textarea
        ref={area}
        className="input-texto"
        rows={2}
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            verificar();
          }
        }}
        disabled={!!corr}
        placeholder="Digite a frase"
        autoCapitalize="sentences"
        autoCorrect="off"
        spellCheck={false}
        lang={idioma}
      />
      {!corr && (
        <div className="ex-acoes">
          <button type="submit" className="btn btn-primario" disabled={!valor.trim()}>
            {modo === 'teste' ? 'Confirmar' : 'Verificar'}
          </button>
        </div>
      )}
      {corr && (
        <Feedback idioma={idioma} veredito={corr.veredito} esperado={corr.veredito === 'certo' ? undefined : ex.texto} aviso={`Você acertou ${Math.round(corr.nota * 100)}% das palavras.`} onContinuar={() => fim(corr)}>
          <DiffPalavras diff={corr.diff} />
          {ex.traducao && <p className="small muted">{ex.traducao}</p>}
        </Feedback>
      )}
    </form>
  );
}
