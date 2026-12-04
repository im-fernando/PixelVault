import { ArrowLeft, ArrowUpRight, Monitor, Play, RotateCcw, Save } from 'lucide-react';

interface Props {
  ocupado: boolean;
  podeSalvar: boolean;
  aoContinuar: () => void;
  aoAbrirSaves: () => void;
  aoAbrirAjustes: () => void;
  aoReiniciar: () => void;
  aoSair: () => void;
}

export function AbaDaSessao(props: Props) {
  return (
    <section className="cgp-session">
      <span className="cx-overline">EXATAMENTE ONDE VOCÊ PAROU</span>
      <h3>
        Uma pausa.
        <br />
        <em>Infinitas possibilidades.</em>
      </h3>
      <p>Guarde esse momento, ajuste seu espaço ou volte para a aventura.</p>
      <button
        type="button"
        data-first-control=""
        className="cgp-resume"
        data-console-sound="voltar"
        onClick={props.aoContinuar}
        disabled={props.ocupado}
      >
        <Play size={22} fill="currentColor" />
        <span>
          Continuar jogando<small>Voltar à partida</small>
        </span>
        <ArrowUpRight size={22} />
      </button>
      <div className="cgp-session-actions">
        {props.podeSalvar && (
          <button type="button" onClick={props.aoAbrirSaves}>
            <Save size={22} />
            <span>
              Salvar um momento<small>4 slots de save state</small>
            </span>
          </button>
        )}
        <button type="button" onClick={props.aoAbrirAjustes}>
          <Monitor size={22} />
          <span>
            Do seu jeito<small>Imagem e áudio</small>
          </span>
        </button>
      </div>
      <div className="cgp-session-bottom">
        <button type="button" onClick={props.aoReiniciar}>
          <RotateCcw size={15} />
          Reiniciar jogo
        </button>
        <button type="button" onClick={props.aoSair}>
          <ArrowLeft size={15} />
          Voltar ao console
        </button>
      </div>
    </section>
  );
}
