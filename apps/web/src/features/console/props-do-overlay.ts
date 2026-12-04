import type { ReactNode } from 'react';
import type { EmulatorStatus } from '@pixelvault/emulator-runtime';
import type { ProporcaoDeTela } from '../player/aspect-ratio.js';
import type { PropsDoFiltro } from '../player/FiltroDeImagem.js';
import type { SincronizacaoDeSaveStates } from '../player/sincronizacao-de-save-states.js';
import type { Saves } from '../player/use-saves.js';
import type { TelaCheia } from '../player/use-fullscreen.js';

export interface ModoConsoleDoPlayer {
  readonly capaUrl: string | null;
  readonly aoSair: () => void;
  readonly progresso: ReactNode;
}

export interface PropsDoOverlay extends PropsDoFiltro {
  titulo: string;
  sistema: string;
  modo: ModoConsoleDoPlayer;
  status: EmulatorStatus;
  erro: string | null;
  visivel: boolean;
  aberto: boolean;
  abrir: () => void;
  fechar: () => void;
  retomar: () => void;
  reiniciar: () => void;
  tentar: () => void;
  saves: Saves;
  podeSalvar: boolean;
  nuvem: SincronizacaoDeSaveStates;
  conflito: ReactNode;
  ocupado: boolean;
  aoOcupar: (valor: boolean) => void;
  sair: () => Promise<void>;
  proporcao: ProporcaoDeTela;
  aoTrocarProporcao: (valor: ProporcaoDeTela) => void;
  escalaInteira: boolean;
  aoAlternarEscala: () => void;
  telaCheia: TelaCheia;
  volume: number;
  aoTrocarVolume: (volume: number) => void;
  mudo: boolean;
  aoTrocarMudo: (valor: boolean) => void;
  audioBloqueado: boolean;
  ativarAudio: () => void;
}

export interface Confirmacao {
  titulo: string;
  detalhe: string;
  rotulo: string;
  executar: () => Promise<void> | void;
}
