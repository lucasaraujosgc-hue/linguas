// Ícone de cada lição na trilha, pelo tipo de exercício que mais aparece nela.
import type { SVGProps } from 'react';
import type { Licao } from '../../shared/pacote.mjs';
import { IconEstrela, IconFone, IconLapis, IconLivroCheio, IconMicCheio } from './Icons';

export function IconeLicao({ licao, ...props }: { licao: Licao } & SVGProps<SVGSVGElement>) {
  const conta = { fala: 0, ouvir: 0, ler: 0, escrever: 0 };
  for (const e of licao.exercicios) {
    if (e.tipo === 'pronuncia') conta.fala++;
    else if (e.tipo === 'escuta' || e.tipo === 'ditado') conta.ouvir++;
    else if (e.tipo === 'leitura') conta.ler++;
    else if (e.tipo === 'escrita') conta.escrever++;
  }
  const [tipo, n] = Object.entries(conta).sort((a, b) => b[1] - a[1])[0];
  if (!licao.exercicios.length || n / licao.exercicios.length < 0.34) return <IconEstrela {...props} />;
  if (tipo === 'fala') return <IconMicCheio {...props} />;
  if (tipo === 'ouvir') return <IconFone {...props} />;
  if (tipo === 'ler') return <IconLivroCheio {...props} />;
  return <IconLapis {...props} />;
}
