// Sons curtos de acerto, erro e fim de lição, gerados na hora com a Web Audio API (sem arquivos de áudio).
import { getProgresso } from './store';

type Contexto = AudioContext;
let ctx: Contexto | null = null;

function contexto(): Contexto | null {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    try {
      ctx = new AC();
    } catch {
      return null;
    }
  }
  return ctx;
}

/** No iPhone o áudio só é liberado durante um toque: chamada a cada toque na página. */
export function liberarSom() {
  if (!getProgresso().ajustes.sons) return;
  const c = contexto();
  if (c && c.state !== 'running') void c.resume().catch(() => {});
}

function nota(c: Contexto, freq: number, inicio: number, dur: number, tipo: OscillatorType, volume: number) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(freq, inicio);
  g.gain.setValueAtTime(0.0001, inicio);
  g.gain.exponentialRampToValueAtTime(volume, inicio + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, inicio + dur);
  o.connect(g).connect(c.destination);
  o.start(inicio);
  o.stop(inicio + dur + 0.03);
}

export type Som = 'certo' | 'quase' | 'errado' | 'fim';

export function tocarSom(som: Som) {
  if (!getProgresso().ajustes.sons) return;
  const c = contexto();
  if (!c) return;
  if (c.state !== 'running') void c.resume().catch(() => {});
  const t = c.currentTime + 0.02;
  switch (som) {
    case 'certo':
      nota(c, 784, t, 0.13, 'triangle', 0.2);
      nota(c, 1175, t + 0.1, 0.26, 'triangle', 0.2);
      break;
    case 'quase':
      nota(c, 659, t, 0.14, 'triangle', 0.18);
      nota(c, 784, t + 0.11, 0.22, 'triangle', 0.18);
      break;
    case 'errado':
      nota(c, 233, t, 0.17, 'square', 0.06);
      nota(c, 185, t + 0.14, 0.28, 'square', 0.06);
      break;
    case 'fim':
      [523, 659, 784, 1047].forEach((f, i) => nota(c, f, t + i * 0.12, 0.34, 'triangle', 0.16));
      break;
  }
}
