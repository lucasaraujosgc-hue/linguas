// Barra de correção que aparece depois de "Verificar" nas lições.
import { useEffect, useRef, type ReactNode } from 'react';
import type { Idioma } from '../../../shared/pacote.mjs';
import type { Veredito } from '../../lib/normalizar';
import { tocarSom } from '../../lib/sons';
import { IconCerto, IconErrado } from '../Icons';
import { Texto } from '../Texto';
import { TextoFalado } from '../TextoFalado';

const TITULO: Record<Veredito, string> = { certo: 'Muito bem!', quase: 'Quase!', errado: 'Não foi dessa vez' };

export function Feedback({
  veredito,
  esperado,
  explicacao,
  aviso,
  children,
  idioma,
  onContinuar,
}: {
  veredito: Veredito;
  esperado?: string;
  explicacao?: string;
  aviso?: string;
  children?: ReactNode;
  /** idioma estudado: as palavras dele na resposta podem ser tocadas para ouvir */
  idioma?: Idioma;
  onContinuar: () => void;
}) {
  const botao = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    botao.current?.focus({ preventScroll: true });
    tocarSom(veredito);
  }, []);
  return (
    <div className={`feedback ${veredito}`} role="status">
      <div className="feedback-corpo">
        <div className="feedback-titulo">
          <span className="feedback-icone">{veredito === 'errado' ? <IconErrado /> : <IconCerto />}</span>
          {TITULO[veredito]}
        </div>
        {aviso && <p>{aviso}</p>}
        {veredito !== 'certo' && esperado && (
          <p>
            Resposta: <b>{idioma ? <TextoFalado texto={esperado} idioma={idioma} detectar /> : esperado}</b>
          </p>
        )}
        {children}
        {explicacao && <Texto texto={explicacao} className="small" />}
      </div>
      <button ref={botao} type="button" className="btn btn-primario btn-bloco" onClick={onContinuar}>
        Continuar
      </button>
    </div>
  );
}
