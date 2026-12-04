const ROTULO_DO_STATUS: Record<string, string> = {
  idle: 'carregando core',
  mounted: 'core pronto',
  loading: 'carregando ROM',
  ready: 'pronto',
  running: 'rodando',
  paused: 'pausado',
  destroyed: 'encerrado',
};

interface Props {
  readonly status: string;
  readonly coreVersion: string | null;
  readonly fps: number | null;
  readonly ultimaGravacaoDeSram: number | null;
  readonly driverDeSave: string | null;
  readonly abaVisivel: boolean;
}

export function ChipsDoPlayer(props: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="pv-chip">
        Estado <b>{ROTULO_DO_STATUS[props.status]}</b>
      </span>
      {props.coreVersion !== null && (
        <span className="pv-chip">
          core <b className="leitura">{props.coreVersion}</b>
        </span>
      )}
      {props.fps !== null && (
        <span className="pv-chip">
          <b className="leitura">{props.fps}</b> fps
        </span>
      )}
      {props.ultimaGravacaoDeSram !== null && (
        <span className="pv-chip">
          SRAM gravada às{' '}
          <b className="leitura">
            {new Date(props.ultimaGravacaoDeSram).toLocaleTimeString('pt-BR')}
          </b>
        </span>
      )}
      {props.driverDeSave !== null && (
        <span className="pv-chip">
          save <b className="leitura">{props.driverDeSave}</b>
        </span>
      )}
      {!props.abaVisivel && (
        <span className="pv-chip pv-chip--alerta">aba oculta — emulação pausada</span>
      )}
    </div>
  );
}
