// Escolhe o componente certo para cada tipo de exercício.
import type { Exercicio as Ex } from '../../../shared/pacote.mjs';
import { ExApresentacaoView, ExVocabularioView } from './Apresentar';
import { ExDitadoView, ExLacunaView, ExTraducaoView } from './Digitar';
import { ExEscolha, ExLeituraView } from './Escolha';
import { ExEscritaView } from './Escrever';
import { ExPronunciaView } from './Falar';
import { ExOrdenarView } from './Ordenar';
import type { PropsExercicio } from './tipos';

export function Exercicio(props: PropsExercicio<Ex>) {
  const { ex } = props;
  switch (ex.tipo) {
    case 'apresentacao':
      return <ExApresentacaoView {...props} ex={ex} />;
    case 'vocabulario':
      return <ExVocabularioView {...props} ex={ex} />;
    case 'multipla':
    case 'escuta':
      return <ExEscolha {...props} ex={ex} />;
    case 'leitura':
      return <ExLeituraView {...props} ex={ex} />;
    case 'lacuna':
      return <ExLacunaView {...props} ex={ex} />;
    case 'traducao':
      return <ExTraducaoView {...props} ex={ex} />;
    case 'ditado':
      return <ExDitadoView {...props} ex={ex} />;
    case 'ordenar':
      return <ExOrdenarView {...props} ex={ex} />;
    case 'pronuncia':
      return <ExPronunciaView {...props} ex={ex} />;
    case 'escrita':
      return <ExEscritaView {...props} ex={ex} />;
  }
}
