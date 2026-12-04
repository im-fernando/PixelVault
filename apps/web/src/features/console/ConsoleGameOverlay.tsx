import { Gamepad2, Maximize, Pause, Play, Volume2 } from 'lucide-react';
import { ConsoleGameStatus } from './ConsoleGameStatus.js';
import { MenuDaPartida } from './MenuDaPartida.js';
import type { PropsDoOverlay } from './props-do-overlay.js';

export type { ModoConsoleDoPlayer } from './props-do-overlay.js';

export function ConsoleGameOverlay(props: PropsDoOverlay) {
  const carregando = ['idle', 'mounted', 'loading', 'destroyed'].includes(props.status);
  if (props.erro || carregando)
    return (
      <ConsoleGameStatus
        titulo={props.titulo}
        detalhe={props.erro ?? 'Preparando o jogo e restaurando seu progresso…'}
        capaUrl={props.modo.capaUrl}
        sair={props.modo.aoSair}
        tentar={props.erro ? props.tentar : undefined}
      />
    );
  if (props.aberto) return <MenuDaPartida {...props} />;
  return (
    <div className="cgp-ingame-ui">
      <div className={`cgp-ingame-bar ${props.visivel ? 'is-visible' : ''}`}>
        <div className="cgp-playing-title">
          <Gamepad2 size={18} />
          <span>
            {props.titulo}
            <small>{props.sistema} · EM JOGO</small>
          </span>
        </div>
        <button
          type="button"
          className="cgp-menu-trigger"
          data-console-sound="abrir"
          onClick={props.abrir}
          aria-label="Abrir menu do console"
        >
          <kbd>{props.sistema === 'ps1' ? 'Select' : 'L1'}</kbd>
          <span>+</span>
          <kbd>{props.sistema === 'ps1' ? 'Start' : 'R1'}</kbd>
          <span>Menu</span>
          <Pause size={16} />
        </button>
      </div>
      {props.status !== 'running' && (
        <div className="cgp-resume-screen">
          <span className="cx-overline">SEU UNIVERSO ESTÁ ESPERANDO</span>
          <h2>Uma pausa no tempo.</h2>
          <button type="button" className="cx-play" onClick={props.retomar}>
            <Play size={18} />
            Continuar jogando
          </button>
        </div>
      )}
      {(!props.telaCheia.ativa || props.audioBloqueado) && (
        <div className="cgp-permissions">
          {!props.telaCheia.ativa && props.telaCheia.disponivel && (
            <button type="button" onClick={props.telaCheia.alternar}>
              <Maximize size={16} />
              Ativar tela cheia
            </button>
          )}
          {props.audioBloqueado && (
            <button type="button" onClick={props.ativarAudio}>
              <Volume2 size={16} />
              Ativar som
            </button>
          )}
        </div>
      )}
    </div>
  );
}
