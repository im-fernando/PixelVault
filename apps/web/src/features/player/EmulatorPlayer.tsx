import { useFiltroDeImagem } from './FiltroDeImagem.js';
import { Ps1Setup } from './Ps1Setup.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SystemId } from '@pixelvault/contracts';
import { type EmulatorRegistry, type RomSource } from '@pixelvault/emulator-runtime';
import { PROPORCOES, RESOLUCAO_NATIVA, type ProporcaoDeTela } from './aspect-ratio.js';
import { ATALHO_DE_DIAGNOSTICO, DiagnosticsOverlay, useDiagnostico } from './debug/index.js';
import { GamepadLegend } from './GamepadLegend.js';
import { PlayerHud, type AcoesDoHud } from './PlayerHud.js';
import { useEntradaDoJogador } from './input/use-player-input.js';
import { useAreaDeExibicao } from './use-display-area.js';
import { GaleriaDeSlots } from './GaleriaDeSlots.js';
import { useHeartbeatDePlaytime } from './heartbeat-de-playtime.js';
import { ResolucaoDeConflitoDeSaveState } from './ResolucaoDeConflitoDeSaveState.js';
import { useSincronizacaoDeSaveStates } from './sincronizacao-de-save-states.js';
import { useEmulator } from './use-emulator.js';
import { useSaves } from './use-saves.js';
import type { SaveMetadata, SaveStorage } from './storage/index.js';
import { useFullscreen } from './use-fullscreen.js';
import { useHudVisivel } from './use-hud-visivel.js';
import { useAvisoTemporario } from './use-aviso-temporario.js';
import { ChipsDoPlayer } from './ChipsDoPlayer.js';
import { PalcoComLuz } from './PalcoComLuz.js';
import { SobreposicaoDeEstado } from './SobreposicaoDeEstado.js';
import { BotaoPilula } from '../../ui/Botao.js';
import { ConsoleGameOverlay } from '../console/ConsoleGameOverlay.js';
import type { ModoConsoleDoPlayer } from '../console/props-do-overlay.js';
import { useConsoleGameMenu } from '../console/use-console-game-menu.js';
import './player.css';

export interface PropsDoPlayer {
  readonly modoConsole?: ModoConsoleDoPlayer | undefined;
  readonly systemId: SystemId;
  readonly rom: RomSource;
  readonly titulo: string;
  /**
   * Identidade da ROM para o armazenamento de save — o SHA-256, que é a mesma
   * identidade canônica que o catálogo usa. Sem ele não há save persistido:
   * gravar progresso sob chave que muda entre sessões é perder progresso.
   */
  readonly romId?: string | undefined;
  /** Injetável para teste. Em produção, o registry da aplicação. */
  readonly registry?: EmulatorRegistry | undefined;
  /**
   * Avisa quando a SRAM local acaba de ser regravada automaticamente — o
   * gancho que a sincronização com a nuvem (#91) usa para saber quando há
   * algo novo para mandar. Sem consumidor, o player se comporta exatamente
   * como antes: isto só avisa, nunca decide nada por conta própria.
   */
  readonly onSramWritten?: ((metadata: SaveMetadata) => void) | undefined;
  /**
   * Liga a galeria de slots à nuvem (#108). `false`/ausente por padrão: o
   * catálogo público (`PlayPage`) e o ensaio local (`LocalPlayPage`) rodam
   * sem conta, e chamar a API de save state ali seria requisição fadada a
   * 401. Só `BibliotecaPlayPage` liga isto, e o comportamento sem ele é
   * idêntico ao de antes desta issue.
   */
  /** UUID da linha da biblioteca; o hash em romId é exclusivo do storage local. */
  readonly romIdNaBiblioteca?: string | undefined;
  readonly sincronizarSaveStateNaNuvem?: boolean | undefined;
  /** Injetável para teste — a mesma porta que `useSincronizacaoDeSaveStates` aceita. */
  readonly saveStateStorage?: SaveStorage | undefined;
  /**
   * O `id` da linha da biblioteca, para o heartbeat de playtime (#119) —
   * **não** é o `romId` acima, que é o `sha256`. `undefined`/ausente por
   * padrão, do mesmo jeito que `sincronizarSaveStateNaNuvem`: o catálogo
   * público e o ensaio local nunca sabem o `id` de uma linha de biblioteca
   * (não têm uma), e não têm sessão para autenticar o heartbeat mesmo se
   * tivessem. Só `BibliotecaPlayPage` passa isto, e só quando a própria ROM
   * já tem `gameId` reconhecido — ver docs/adr/0009, decisão 3, para o
   * porquê de o heartbeat nem ser tentado sem isso.
   */
  readonly romIdParaHeartbeat?: string | undefined;
}

/**
 * O único lugar do `apps/web` que conhece o ciclo de vida do emulador.
 *
 * Tudo que fala com o core passa por aqui: nem a rota, nem a biblioteca, nem o
 * HUD sabem que existe um adapter. É o que permite trocar o runtime inteiro —
 * ou rodar a tela contra o adapter falso — sem tocar em mais nada.
 */
export function EmulatorPlayer(props: PropsDoPlayer) {
  if (props.systemId === 'ps1')
    return (
      <Ps1Setup
        modoConsole={Boolean(props.modoConsole)}
        titulo={props.titulo}
        sair={props.modoConsole?.aoSair ?? (() => window.location.assign('/'))}
      >
        <PlayerPronto {...props} />
      </Ps1Setup>
    );
  return <PlayerPronto {...props} />;
}

function PlayerPronto({
  systemId,
  rom,
  titulo,
  romId,
  registry,
  onSramWritten,
  sincronizarSaveStateNaNuvem,
  romIdNaBiblioteca,
  saveStateStorage,
  romIdParaHeartbeat,
  modoConsole,
}: PropsDoPlayer) {
  const emulador = useEmulator({ systemId, rom, registry });
  const saves = useSaves(emulador.adapter, romId ?? null, onSramWritten, saveStateStorage);
  const { status, capabilities, comandos } = emulador;

  // Mesmo sinal que já pausa a emulação desde a M1 — "rodando" e "aba
  // visível" é a definição de "está sendo jogado" que o playtime honesto
  // usa (docs/adr/0009). Nenhum sinal novo, só o primeiro consumidor deste
  // do lado do playtime.
  useHeartbeatDePlaytime(romIdParaHeartbeat ?? null, status === 'running' && emulador.abaVisivel);

  // Chamado incondicionalmente (regra dos hooks): o hook mesmo fica parado
  // (sem buscar nada, `estadoPorSlot` vazio) quando `romId` é `null` — é o
  // que faz `PlayPage`/`LocalPlayPage`, que nunca ligam
  // `sincronizarSaveStateNaNuvem`, se comportarem exatamente como antes.
  const sincronizacaoDeSaveState = useSincronizacaoDeSaveStates(
    sincronizarSaveStateNaNuvem === true ? (romId ?? null) : null,
    saves.slots,
    systemId,
    emulador.coreVersion,
    saves.recarregar,
    saves.storage ?? saveStateStorage,
    sincronizarSaveStateNaNuvem === true ? (romIdNaBiblioteca ?? null) : null,
  );

  const palcoRef = useRef<HTMLDivElement | null>(null);
  const areaRef = useRef<HTMLDivElement | null>(null);
  const paginaRef = useRef<HTMLElement | null>(
    typeof document === 'undefined' ? null : document.documentElement,
  );
  const telaCheia = useFullscreen(modoConsole ? paginaRef : palcoRef);

  const [proporcao, setProporcao] = useState<ProporcaoDeTela>('4:3');
  const [escalaInteira, setEscalaInteira] = useState(false);
  const resolucao = systemId === 'ps1' ? { largura: 320, altura: 240 } : RESOLUCAO_NATIVA;
  const area = useAreaDeExibicao(areaRef, proporcao, escalaInteira, resolucao.altura);
  const { filtro, trocar: trocarFiltro } = useFiltroDeImagem(systemId);

  const [focado, setFocado] = useState(false);
  const [aviso, setAviso] = useAvisoTemporario();
  const [volume, setVolume] = useState(0.8);
  const [consoleOcupado, setConsoleOcupado] = useState(false);
  const menuConsole = useConsoleGameMenu({
    ativo: Boolean(modoConsole),
    ps1: systemId === 'ps1',
    disponivel: ['running', 'paused', 'ready'].includes(status) && emulador.erro === null,
    bloqueado: consoleOcupado || sincronizacaoDeSaveState.ocupado !== null,
    impedirRetomada: sincronizacaoDeSaveState.conflito !== null,
    pausar: comandos.pausar,
    retomar: comandos.retomar,
    palco: palcoRef,
  });
  useEffect(() => {
    // Reset e visibilidade podem reativar o core. O menu mantém a pausa
    // até a retomada explícita, inclusive durante operações de save.
    if (menuConsole.aberto && status === 'running') comandos.pausar();
  }, [menuConsole.aberto, status, comandos]);

  const rodando = status === 'running';
  const teclado = rodando && emulador.abaVisivel && focado && !menuConsole.aberto;
  const hudVisivel = useHudVisivel(palcoRef, rodando);

  const diagnostico = useDiagnostico({
    status,
    fpsDoCore: emulador.fps,
    coreVersion: emulador.coreVersion,
    lerMarcos: emulador.lerMarcos,
  });

  /*
    O atalho grava sempre no slot A. Quem quer escolher usa a galeria — atalho
    que pede para escolher slot não é atalho.
  */
  const salvarEstado = useCallback(() => {
    void saves.salvar(0).then(setAviso);
  }, [saves]);

  const carregarEstado = useCallback(() => {
    void saves.carregar(0).then(setAviso);
  }, [saves]);

  const acoes = useMemo<AcoesDoHud>(
    () => ({
      alternarPausa: () => comandos.alternarPausa(),
      resetar: () => comandos.resetar(),
      salvarEstado,
      carregarEstado,
    }),
    [comandos, salvarEstado, carregarEstado],
  );

  const atalhos = useMemo<Record<string, () => void>>(() => {
    if (modoConsole) return {};
    const mapa: Record<string, () => void> = {
      Space: acoes.alternarPausa,
      [systemId === 'ps1' ? 'F8' : 'KeyR']: acoes.resetar,
      KeyF: telaCheia.alternar,
      [ATALHO_DE_DIAGNOSTICO]: diagnostico.alternar,
    };
    // Mesma regra do HUD: atalho para o que o core não faz é armadilha.
    if (capabilities.saveState) {
      mapa['F2'] = acoes.salvarEstado;
      mapa['F4'] = acoes.carregarEstado;
    }
    return mapa;
  }, [acoes, capabilities.saveState, telaCheia, diagnostico.alternar, modoConsole, systemId]);

  // O controle não pede foco: ele não é compartilhado com o navegador nem com o
  // resto da página, então exigir clique na tela seria inventar uma trava que só
  // o teclado precisa ter.
  const { estado: gamepad, controle } = useEntradaDoJogador({
    alvo: palcoRef,
    ps1: systemId === 'ps1',
    tecladoAtivo: teclado,
    controleAtivo: rodando && emulador.abaVisivel && !menuConsole.aberto,
    atalhos,
    aoConectarControle: (perfil) => setAviso(`Controle conectado: ${perfil.nome}.`),
    aoDesconectarControle: (perfil) => setAviso(`${perfil.nome} desconectado — o teclado assume.`),
  });

  useEffect(() => {
    comandos.definirVolume(volume);
  }, [comandos, volume]);

  // Foco uma vez por partida: dar foco a cada mudança de status roubaria o
  // teclado de quem está navegando pelo HUD com Tab.
  const focoInicialRef = useRef(false);
  useEffect(() => {
    if (focoInicialRef.current) return;
    if (status !== 'ready' && status !== 'running') return;
    focoInicialRef.current = true;
    palcoRef.current?.focus({ preventScroll: true });
  }, [status]);

  const estiloDaTela =
    area.largura > 0
      ? { width: `${area.largura}px`, height: `${area.altura}px` }
      : { aspectRatio: PROPORCOES[proporcao], maxWidth: '100%', maxHeight: '100%' };

  const conflitoDeSave =
    sincronizacaoDeSaveState.conflito !== null && romId !== undefined ? (
      <div className="space-y-3">
        <ResolucaoDeConflitoDeSaveState
          romId={romIdNaBiblioteca!}
          romIdLocal={romId}
          slot={sincronizacaoDeSaveState.conflito.slot}
          local={sincronizacaoDeSaveState.conflito.local}
          nuvem={sincronizacaoDeSaveState.conflito.nuvem}
          storage={saves.storage ?? saveStateStorage}
          aoResolver={sincronizacaoDeSaveState.aoResolverConflito}
        />
        <BotaoPilula
          variante="secundaria"
          pequena
          onClick={sincronizacaoDeSaveState.fecharConflito}
        >
          Decidir depois
        </BotaoPilula>
      </div>
    ) : null;

  return (
    <div className={modoConsole ? 'cgp-player' : 'flex flex-col gap-5'}>
      <PalcoComLuz ativo={!modoConsole} titulo={titulo}>
        <div
          ref={palcoRef}
          tabIndex={0}
          role="application"
          aria-label={`${titulo} — área de jogo`}
          onFocus={() => setFocado(true)}
          onBlur={(evento) => {
            if (evento.currentTarget.contains(evento.relatedTarget)) return;
            setFocado(false);
          }}
          className={
            modoConsole
              ? `cgp-stage ${rodando && !hudVisivel && !menuConsole.aberto ? 'cursor-none' : ''}`
              : `pv-palco ${focado ? 'pv-palco--focado' : ''} ${
                  telaCheia.ativa ? 'pv-palco--cheio h-screen w-screen' : ''
                } ${rodando && !hudVisivel ? 'cursor-none' : ''}`
          }
        >
          <div
            ref={areaRef}
            inert={Boolean(modoConsole && menuConsole.aberto)}
            // Em tela cheia a área é a tela inteira. Manter o teto de 66vh aqui
            // seria pedir tela cheia e receber a mesma imagem com tarja preta.
            className={
              modoConsole
                ? 'cgp-display'
                : `flex w-full items-center justify-center ${
                    telaCheia.ativa ? 'h-full' : 'aspect-video max-h-[66vh]'
                  }`
            }
          >
            <div className={`pv-imagem pv-imagem--${filtro}`} style={estiloDaTela}>
              <canvas
                ref={emulador.canvasRef}
                width={resolucao.largura}
                height={resolucao.altura}
                aria-label={`Tela do ${titulo}`}
                className="block h-full w-full"
              />
            </div>
          </div>

          {!modoConsole && (
            <SobreposicaoDeEstado
              status={status}
              erroCode={emulador.erro?.code ?? null}
              erroMensagem={emulador.erro?.message ?? null}
              pausadoPelaAba={emulador.pausadoPelaAba}
              aoJogar={() => comandos.alternarPausa()}
              aoTentarDeNovo={emulador.reiniciar}
            />
          )}

          {diagnostico.amostra !== null && (
            <DiagnosticsOverlay amostra={diagnostico.amostra} aoFechar={diagnostico.alternar} />
          )}

          {aviso !== null && (
            <p role="status" className={modoConsole ? 'cgp-notice' : 'pv-player-aviso'}>
              {aviso}
            </p>
          )}

          {modoConsole ? (
            <ConsoleGameOverlay
              titulo={titulo}
              sistema={systemId}
              modo={modoConsole}
              status={status}
              erro={emulador.erro?.message ?? null}
              visivel={hudVisivel || !rodando}
              aberto={menuConsole.aberto}
              abrir={menuConsole.abrir}
              fechar={menuConsole.fechar}
              retomar={comandos.retomar}
              reiniciar={comandos.resetar}
              tentar={emulador.reiniciar}
              saves={saves}
              podeSalvar={capabilities.saveState && romId !== undefined}
              nuvem={sincronizacaoDeSaveState}
              conflito={conflitoDeSave}
              ocupado={consoleOcupado || sincronizacaoDeSaveState.ocupado !== null}
              aoOcupar={setConsoleOcupado}
              sair={async () => {
                if (!(await saves.prepararSaida()))
                  throw new Error('Falha ao concluir a gravação local.');
                modoConsole.aoSair();
              }}
              filtro={filtro}
              aoTrocarFiltro={trocarFiltro}
              proporcao={proporcao}
              aoTrocarProporcao={setProporcao}
              escalaInteira={escalaInteira}
              aoAlternarEscala={() => setEscalaInteira((valor) => !valor)}
              telaCheia={telaCheia}
              volume={volume}
              aoTrocarVolume={setVolume}
              mudo={emulador.audio.muted}
              aoTrocarMudo={comandos.definirMudo}
              audioBloqueado={emulador.audio.blocked}
              ativarAudio={() => {
                void comandos.destravarAudio();
              }}
            />
          ) : (
            <PlayerHud
              atalhoReiniciar={systemId === 'ps1' ? 'F8' : 'R'}
              status={status}
              capabilities={capabilities}
              visivel={hudVisivel || !rodando}
              acoes={acoes}
              temEstadoSalvo={saves.slots.some((slot) => slot.metadata !== null)}
              filtro={filtro}
              aoTrocarFiltro={trocarFiltro}
              proporcao={proporcao}
              aoTrocarProporcao={setProporcao}
              escalaInteira={escalaInteira}
              aoAlternarEscalaInteira={() => setEscalaInteira((valor) => !valor)}
              telaCheia={telaCheia}
              volume={volume}
              aoTrocarVolume={setVolume}
              mudo={emulador.audio.muted}
              audioBloqueado={emulador.audio.blocked}
              aoTrocarMudo={(mudo) => emulador.comandos.definirMudo(mudo)}
              aoDestravarAudio={() => void emulador.comandos.destravarAudio()}
              controle={controle?.nome ?? null}
            />
          )}
        </div>
      </PalcoComLuz>

      {!modoConsole && (
        <>
          <ChipsDoPlayer
            status={status}
            coreVersion={emulador.coreVersion}
            fps={emulador.fps}
            ultimaGravacaoDeSram={emulador.ultimaGravacaoDeSram}
            driverDeSave={saves.driver}
            abaVisivel={emulador.abaVisivel}
          />

          {capabilities.saveState && romId !== undefined && (
            <GaleriaDeSlots
              slots={saves.slots}
              volatil={saves.volatil}
              aoSalvar={(slot) => void saves.salvar(slot).then(setAviso)}
              aoCarregar={(slot) => void saves.carregar(slot).then(setAviso)}
              aoApagar={(slot) => void saves.apagar(slot).then(setAviso)}
              estadoNaNuvem={sincronizacaoDeSaveState.estadoPorSlot}
              sincronizandoSlot={sincronizacaoDeSaveState.ocupado}
              aoSincronizar={sincronizacaoDeSaveState.aoClicarSincronizar}
            />
          )}

          {sincronizacaoDeSaveState.erro !== null && (
            <p role="alert" className="text-[12.5px] text-alert">
              {sincronizacaoDeSaveState.erro}
            </p>
          )}

          {conflitoDeSave}

          <GamepadLegend
            ps1={systemId === 'ps1'}
            estado={gamepad}
            ativo={teclado}
            controle={controle}
          />
        </>
      )}
    </div>
  );
}
