// Voz do navegador (Web Speech API, speechSynthesis): lê as frases em inglês e italiano.
// As vozes vêm do sistema (Android, iOS, Windows, macOS); a qualidade varia de aparelho para aparelho.
import { useEffect, useState } from 'react';
import type { Idioma } from '../../shared/pacote.mjs';
import { getProgresso } from './store';

export const ttsDisponivel = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

const PREFIXO: Record<Idioma, string> = { en: 'en', it: 'it' };

let cacheVozes: SpeechSynthesisVoice[] = [];
function lerVozes() {
  if (!ttsDisponivel()) return [];
  const v = window.speechSynthesis.getVoices();
  if (v.length) cacheVozes = v;
  return cacheVozes;
}

/** Vozes do idioma, as melhores primeiro (neurais/naturais e do sotaque escolhido). */
export function vozesDoIdioma(idioma: Idioma): SpeechSynthesisVoice[] {
  const sotaque = getProgresso().ajustes.sotaqueEn;
  const pontos = (v: SpeechSynthesisVoice) => {
    let p = 0;
    if (/natural|neural|premium|enhanced|online/i.test(v.name)) p += 4;
    if (/google|siri|microsoft/i.test(v.name)) p += 2;
    if (idioma === 'en' && v.lang.replace('_', '-').toLowerCase() === sotaque.toLowerCase()) p += 3;
    if (idioma === 'it' && v.lang.replace('_', '-').toLowerCase() === 'it-it') p += 3;
    if (v.localService) p += 1;
    return p;
  };
  return lerVozes()
    .filter((v) => v.lang.toLowerCase().startsWith(PREFIXO[idioma]))
    .sort((a, b) => pontos(b) - pontos(a));
}

function vozEscolhida(idioma: Idioma) {
  const aj = getProgresso().ajustes;
  const nome = idioma === 'en' ? aj.vozEn : aj.vozIt;
  const lista = vozesDoIdioma(idioma);
  return lista.find((v) => v.name === nome) ?? lista[0] ?? null;
}

/** Re-renderiza quando o navegador termina de carregar as vozes (Chrome carrega depois). */
export function useVozes(idioma: Idioma) {
  const [, setN] = useState(0);
  useEffect(() => {
    if (!ttsDisponivel()) return;
    const f = () => setN((n) => n + 1);
    window.speechSynthesis.addEventListener('voiceschanged', f);
    lerVozes();
    return () => window.speechSynthesis.removeEventListener('voiceschanged', f);
  }, []);
  return vozesDoIdioma(idioma);
}

export interface OpcoesFala {
  lento?: boolean;
  aoTerminar?: () => void;
}

/** Lê o texto em voz alta. Chame a partir de um toque/clique (exigência do iOS na primeira vez). */
export function falar(texto: string, idioma: Idioma, opcoes: OpcoesFala = {}) {
  if (!ttsDisponivel() || !texto.trim()) {
    opcoes.aoTerminar?.();
    return;
  }
  const synth = window.speechSynthesis;
  const minha = ++geracao;
  // No Safari, um speak() logo depois de cancel() pode ser descartado: só cancela se algo está tocando
  // e, nesse caso, espera o cancelamento assentar (a fala anterior já liberou o áudio no iPhone).
  const ocupado = synth.speaking || synth.pending;
  if (ocupado) synth.cancel();
  const u = new SpeechSynthesisUtterance(texto);
  const voz = vozEscolhida(idioma);
  const aj = getProgresso().ajustes;
  u.lang = voz?.lang ?? (idioma === 'en' ? aj.sotaqueEn : 'it-IT');
  if (voz) u.voice = voz;
  u.rate = Math.max(0.5, Math.min(1.3, aj.velocidade * (opcoes.lento ? 0.7 : 1)));
  u.onend = () => opcoes.aoTerminar?.();
  u.onerror = () => opcoes.aoTerminar?.();
  const tocar = () => {
    if (minha !== geracao) return; // outro toque tomou o lugar desta fala
    synth.speak(u);
    // Chrome às vezes "trava" a fila depois de muito tempo parado
    if (synth.paused) synth.resume();
  };
  if (ocupado) window.setTimeout(tocar, 150);
  else tocar();
}

let geracao = 0;

export function pararFala() {
  if (!ttsDisponivel()) return;
  geracao++;
  window.speechSynthesis.cancel();
}
