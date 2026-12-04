import { Maximize, Volume2, VolumeX } from 'lucide-react';
import { PROPORCOES_DISPONIVEIS } from '../player/aspect-ratio.js';
import { FiltroDeImagem } from '../player/FiltroDeImagem.js';
import type { PropsDoOverlay } from './props-do-overlay.js';

type Props = Pick<
  PropsDoOverlay,
  | 'filtro'
  | 'aoTrocarFiltro'
  | 'proporcao'
  | 'aoTrocarProporcao'
  | 'escalaInteira'
  | 'aoAlternarEscala'
  | 'telaCheia'
  | 'volume'
  | 'aoTrocarVolume'
  | 'mudo'
  | 'aoTrocarMudo'
  | 'audioBloqueado'
  | 'ativarAudio'
>;

export function AbaDeAjustes(props: Props) {
  return (
    <section className="cgp-settings">
      <span className="cx-overline">SEU ESPAÇO DE JOGO</span>
      <h3>Imagem e som.</h3>
      <div className="cgp-setting-row">
        <div>
          <b>Filtro de imagem</b>
          <small>Pixels marcados, suavização ou aparência de TV de tubo.</small>
        </div>
        <FiltroDeImagem botoes filtro={props.filtro} aoTrocarFiltro={props.aoTrocarFiltro} />
      </div>
      <div className="cgp-setting-row">
        <div>
          <b>Proporção da imagem</b>
          <small>Escolha o formato de TV ou a proporção nativa.</small>
        </div>
        <div className="cgp-segments">
          {PROPORCOES_DISPONIVEIS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={props.proporcao === p}
              onClick={() => props.aoTrocarProporcao(p)}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="cgp-setting-row cgp-setting-button"
        role="switch"
        aria-checked={props.escalaInteira}
        onClick={props.aoAlternarEscala}
      >
        <span>
          <b>Escala inteira</b>
          <small>Amplia em passos inteiros quando há espaço.</small>
        </span>
        <span className="cx-switch">
          <i />
        </span>
      </button>
      {props.telaCheia.disponivel && (
        <button
          type="button"
          className="cgp-setting-row cgp-setting-button"
          onClick={props.telaCheia.alternar}
        >
          <span>
            <b>{props.telaCheia.ativa ? 'Sair da tela cheia' : 'Ativar tela cheia'}</b>
            <small>A partida continua no modo console.</small>
          </span>
          <Maximize size={20} />
        </button>
      )}
      <div className="cgp-setting-row">
        <div>
          <b>Volume do jogo</b>
          <small>{Math.round(props.volume * 100)}%</small>
        </div>
        <input
          type="range"
          aria-label="Volume do jogo"
          min={0}
          max={100}
          step={5}
          value={Math.round(props.volume * 100)}
          onChange={(e) => props.aoTrocarVolume(Number(e.target.value) / 100)}
          disabled={props.mudo}
        />
      </div>
      <button
        type="button"
        className="cgp-setting-row cgp-setting-button"
        onClick={() =>
          props.audioBloqueado ? props.ativarAudio() : props.aoTrocarMudo(!props.mudo)
        }
      >
        <span>
          <b>
            {props.audioBloqueado ? 'Ativar som' : props.mudo ? 'Reativar som' : 'Silenciar jogo'}
          </b>
          <small>
            {props.audioBloqueado
              ? 'Um clique libera o áudio no navegador.'
              : 'O volume escolhido será preservado.'}
          </small>
        </span>
        {props.mudo ? <VolumeX size={20} /> : <Volume2 size={20} />}
      </button>
    </section>
  );
}
