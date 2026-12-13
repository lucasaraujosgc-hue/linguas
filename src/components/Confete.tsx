// Chuva de confete no fim de uma lição boa. Some sozinha; não aparece com "reduzir movimento".
import { useEffect, useMemo, useState, type CSSProperties } from 'react';

const CORES = ['#ffb81f', '#ff6b8b', '#4cc3ff', '#7b5cf7', '#2fd27a', '#ff8a3d'];

export function Confete({ pecas = 70 }: { pecas?: number }) {
  const [visivel, setVisivel] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const t = setTimeout(() => setVisivel(false), 4200);
    return () => clearTimeout(t);
  }, []);
  const lista = useMemo(
    () =>
      Array.from({ length: pecas }, (_, i) => ({
        '--l': `${Math.random() * 100}%`,
        '--c': CORES[i % CORES.length],
        '--r': `${Math.round(Math.random() * 360)}deg`,
        '--dx': `${Math.round((Math.random() - 0.5) * 160)}px`,
        '--t': `${(2.2 + Math.random() * 1.6).toFixed(2)}s`,
        '--d': `${(Math.random() * 0.5).toFixed(2)}s`,
        '--w': `${6 + Math.round(Math.random() * 6)}px`,
      })),
    [pecas],
  );
  if (!visivel) return null;
  return (
    <div className="confete" aria-hidden>
      {lista.map((s, i) => (
        <i key={i} style={s as CSSProperties} />
      ))}
    </div>
  );
}
