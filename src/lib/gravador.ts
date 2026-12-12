// Gravação pelo microfone (MediaRecorder) e, como reserva, o reconhecimento de voz do navegador.
// O microfone só funciona em HTTPS (ou em localhost).
import type { Idioma } from '../../shared/pacote.mjs';

export const microfoneDisponivel = () =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

type Reconhecimento = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
function classeReconhecimento(): (new () => Reconhecimento) | null {
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as (new () => Reconhecimento) | null;
}
export const reconhecimentoDisponivel = () => typeof window !== 'undefined' && !!classeReconhecimento();

const TIPOS = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/aac'];

export interface Gravacao {
  blob: Blob;
  tipo: string;
  duracaoMs: number;
}

export interface ControleGravacao {
  /** Para e devolve o áudio. */
  parar(): Promise<Gravacao>;
  cancelar(): void;
}

/**
 * Começa a gravar. `aoNivel` recebe o volume (0 a 1) umas 10 vezes por segundo.
 * Para sozinho depois de `maxMs`, chamando `aoLimite`.
 */
export async function gravar({ maxMs = 15000, aoNivel, aoLimite }: { maxMs?: number; aoNivel?: (n: number) => void; aoLimite?: () => void } = {}): Promise<ControleGravacao> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
  });
  const tipo = TIPOS.find((t) => MediaRecorder.isTypeSupported?.(t)) ?? '';
  const rec = new MediaRecorder(stream, tipo ? { mimeType: tipo } : undefined);
  const partes: Blob[] = [];
  rec.ondataavailable = (e) => {
    if (e.data.size) partes.push(e.data);
  };

  // medidor de volume
  let ctx: AudioContext | null = null;
  let raf = 0;
  if (aoNivel) {
    try {
      ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
      const buf = new Uint8Array(an.fftSize);
      let ultimo = 0;
      const loop = (t: number) => {
        if (t - ultimo > 90) {
          an.getByteTimeDomainData(buf);
          let soma = 0;
          for (const v of buf) soma += ((v - 128) / 128) ** 2;
          aoNivel(Math.min(1, Math.sqrt(soma / buf.length) * 4));
          ultimo = t;
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } catch {}
  }

  const inicio = performance.now();
  let encerrado = false;
  const limpar = () => {
    cancelAnimationFrame(raf);
    ctx?.close().catch(() => {});
    stream.getTracks().forEach((t) => t.stop());
  };
  const terminou = new Promise<Gravacao>((resolve) => {
    rec.onstop = () => {
      limpar();
      const t = rec.mimeType || tipo || 'audio/webm';
      resolve({ blob: new Blob(partes, { type: t }), tipo: t, duracaoMs: performance.now() - inicio });
    };
  });
  rec.start(250);
  const limite = window.setTimeout(() => {
    if (!encerrado) {
      encerrado = true;
      if (rec.state !== 'inactive') rec.stop();
      aoLimite?.();
    }
  }, maxMs);

  return {
    parar() {
      clearTimeout(limite);
      if (!encerrado) {
        encerrado = true;
        if (rec.state !== 'inactive') rec.stop();
      }
      return terminou;
    },
    cancelar() {
      clearTimeout(limite);
      encerrado = true;
      rec.onstop = () => limpar();
      if (rec.state !== 'inactive') rec.stop();
      else limpar();
    },
  };
}

export interface Reconhecido {
  texto: string;
  confianca: number;
  alternativas: string[];
}

/** Reconhecimento de voz do navegador (Chrome/Edge/Safari). No Chrome o áudio é processado pelo Google. */
export function reconhecer(idioma: Idioma, sotaqueEn = 'en-US'): { resultado: Promise<Reconhecido>; parar: () => void } {
  const C = classeReconhecimento();
  if (!C) return { resultado: Promise.reject(new Error('Reconhecimento de voz indisponível neste navegador')), parar: () => {} };
  const r = new C();
  r.lang = idioma === 'en' ? sotaqueEn : 'it-IT';
  r.interimResults = false;
  r.maxAlternatives = 3;
  r.continuous = false;
  let final: Reconhecido | null = null;
  const resultado = new Promise<Reconhecido>((resolve, reject) => {
    r.onresult = (e) => {
      const alts = Array.from(e.results[0] ?? []);
      if (alts.length) final = { texto: alts[0].transcript, confianca: alts[0].confidence ?? 0, alternativas: alts.map((a) => a.transcript) };
    };
    r.onerror = (e) => reject(new Error(e.error === 'not-allowed' ? 'Permissão do microfone negada' : e.error === 'no-speech' ? 'Não ouvi nada. Tente de novo.' : `Erro no reconhecimento: ${e.error}`));
    r.onend = () => (final ? resolve(final) : reject(new Error('Não ouvi nada. Tente de novo.')));
  });
  r.start();
  return { resultado, parar: () => r.stop() };
}
