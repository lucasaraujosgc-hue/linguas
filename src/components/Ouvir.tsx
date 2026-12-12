// Botões para ouvir uma frase com a voz do navegador (normal e devagar).
import { useEffect, useRef, useState } from 'react';
import type { Idioma } from '../../shared/pacote.mjs';
import { falar, pararFala, ttsDisponivel } from '../lib/tts';
import { useAjustes } from '../lib/store';
import { IconSom } from './Icons';

export function Ouvir({ texto, idioma, auto = false, grande = false, rotulo }: { texto: string; idioma: Idioma; auto?: boolean; grande?: boolean; rotulo?: string }) {
  const [falando, setFalando] = useState<'normal' | 'lento' | null>(null);
  const aj = useAjustes();
  const tocouAuto = useRef(false);

  const tocar = (lento: boolean) => {
    setFalando(lento ? 'lento' : 'normal');
    falar(texto, idioma, { lento, aoTerminar: () => setFalando(null) });
  };

  useEffect(() => {
    if (auto && aj.autoOuvir && !tocouAuto.current && ttsDisponivel()) {
      tocouAuto.current = true;
      const t = setTimeout(() => tocar(false), 250);
      return () => clearTimeout(t);
    }
  }, [auto, texto]);

  useEffect(() => () => pararFala(), []);

  if (!ttsDisponivel()) return <span className="tiny muted">Este navegador não tem voz sintetizada.</span>;

  return (
    <div className="ouvir">
      <button type="button" className={'btn-ouvir' + (grande ? ' grande' : '') + (falando === 'normal' ? ' tocando' : '')} onClick={() => tocar(false)} aria-label={rotulo ?? 'Ouvir'}>
        <IconSom />
        {grande && <span>{rotulo ?? 'Ouvir'}</span>}
      </button>
      <button type="button" className={'btn-lento' + (falando === 'lento' ? ' tocando' : '')} onClick={() => tocar(true)} aria-label="Ouvir devagar" title="Ouvir devagar">
        0,7×
      </button>
    </div>
  );
}
