import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Cloud, Gamepad2, Save, Settings2, X } from 'lucide-react';
import type { SaveSlot, SaveSlotView } from '../player/storage/index.js';
import { AbaDaSessao } from './AbaDaSessao.js';
import { AbaDeAjustes } from './AbaDeAjustes.js';
import { AbaDeSaves } from './AbaDeSaves.js';
import type { Confirmacao, PropsDoOverlay } from './props-do-overlay.js';

type Aba = 'sessao' | 'saves' | 'ajustes' | 'nuvem';
const ABAS = [
  { id: 'sessao', nome: 'Sua sessão', Icone: Gamepad2 },
  { id: 'saves', nome: 'Estados salvos', Icone: Save },
  { id: 'ajustes', nome: 'Imagem e som', Icone: Settings2 },
  { id: 'nuvem', nome: 'Progresso', Icone: Cloud },
] as const;

export function MenuDaPartida(props: PropsDoOverlay) {
  const [aba, setAba] = useState<Aba>('sessao');
  const [confirmacao, setConfirmacao] = useState<Confirmacao | null>(null);
  const [recado, setRecado] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const operacao = useRef(false);
  const [capaFalhou, setCapaFalhou] = useState(false);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[data-first-control]')?.focus();
  }, []);
  useEffect(() => {
    // Os atalhos da sessão desaparecem ao trocar de aba. Reposicionar o
    // foco evita que o próximo comando do controle se perca no body.
    const ativo = document.activeElement;
    if (ref.current?.contains(ativo) && !ativo?.matches(':disabled')) return;
    const destino =
      ref.current?.querySelector<HTMLElement>(
        '.cgp-content button:not(:disabled), .cgp-content input:not(:disabled)',
      ) ?? ref.current?.querySelector<HTMLElement>('.cgp-nav [aria-current="page"]');
    destino?.focus();
  }, [aba, props.conflito]);
  useEffect(() => {
    if (!confirmacao) return;
    const anterior = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('.cgp-confirm button')?.focus();
    return () => {
      if (anterior?.isConnected) anterior.focus();
    };
  }, [confirmacao]);

  const executar = async (acao: () => Promise<string | void> | string | void) => {
    if (operacao.current) return;
    operacao.current = true;
    props.aoOcupar(true);
    setRecado(null);
    try {
      const mensagem = await acao();
      if (mensagem) setRecado(mensagem);
    } catch {
      setRecado('Não foi possível concluir a operação. Tente novamente.');
    } finally {
      operacao.current = false;
      props.aoOcupar(false);
      setConfirmacao(null);
    }
  };
  const solicitarSave = (slot: SaveSlotView) => {
    const acao = () => {
      void executar(() => props.saves.salvar(slot.slot));
    };
    if (slot.metadata)
      setConfirmacao({
        titulo: `Substituir o slot ${slot.slot + 1}?`,
        detalhe: 'O estado anterior deste slot será substituído pelo momento atual do jogo.',
        rotulo: 'Substituir estado',
        executar: acao,
      });
    else acao();
  };
  const solicitarCarga = (slot: SaveSlot) =>
    setConfirmacao({
      titulo: `Voltar ao slot ${slot + 1}?`,
      detalhe:
        'O jogo voltará ao momento gravado. O avanço desde então será descartado se não estiver salvo em outro slot.',
      rotulo: 'Carregar estado',
      executar: () => {
        void executar(() => props.saves.carregar(slot));
      },
    });
  const solicitarReinicio = () =>
    setConfirmacao({
      titulo: 'Reiniciar a partida?',
      detalhe: 'O jogo voltará ao início. Estados não salvos serão perdidos.',
      rotulo: 'Reiniciar jogo',
      executar: () => {
        props.reiniciar();
        setConfirmacao(null);
        setRecado('Jogo reiniciado. Continue quando estiver pronto.');
      },
    });
  const solicitarSaida = () =>
    setConfirmacao({
      titulo: 'Voltar à biblioteca?',
      detalhe:
        'Estados manuais não salvos serão perdidos. Os saves já gravados continuam disponíveis.',
      rotulo: 'Voltar ao console',
      executar: () => {
        void executar(props.sair);
      },
    });
  const fechar = () => {
    if (props.ocupado) return;
    if (confirmacao) setConfirmacao(null);
    else props.fechar();
  };
  return (
    <div
      className="cgp-overlay"
      ref={ref}
      data-console-game-dialog=""
      role="dialog"
      aria-modal="true"
      aria-label="Menu do console"
    >
      <div className="cgp-pause-atmosphere" aria-hidden="true" />
      <div className="cgp-menu-shell">
        <header className="cgp-menu-head">
          <div>
            <span className="cgp-system-brand">
              PIXELVAULT <i /> SESSÃO PAUSADA
            </span>
            <h2>Seu jogo pode esperar.</h2>
          </div>
          <button
            className="cx-icon-button"
            type="button"
            onClick={fechar}
            disabled={props.ocupado || Boolean(props.conflito)}
            aria-label="Voltar ao jogo"
            data-console-sound="voltar"
          >
            <X size={23} />
          </button>
        </header>
        <div className="cgp-menu-layout" inert={confirmacao !== null}>
          <aside className="cgp-sidebar">
            <div className="cgp-game-identity">
              <div className="cgp-cover">
                {props.modo.capaUrl && !capaFalhou ? (
                  <img src={props.modo.capaUrl} alt="" onError={() => setCapaFalhou(true)} />
                ) : (
                  <Gamepad2 size={40} strokeWidth={1} />
                )}
              </div>
              <div>
                <small>{props.sistema}</small>
                <h3>{props.titulo}</h3>
              </div>
            </div>
            <nav className="cgp-nav" aria-label="Menu da partida">
              {ABAS.filter((a) => a.id !== 'saves' || props.podeSalvar).map(
                ({ id, nome, Icone }) => (
                  <button
                    key={id}
                    type="button"
                    aria-current={aba === id ? 'page' : undefined}
                    disabled={props.ocupado || Boolean(props.conflito)}
                    onClick={() => {
                      setAba(id);
                      setRecado(null);
                    }}
                  >
                    <Icone size={19} />
                    <span>{nome}</span>
                    <ArrowUpRight size={16} />
                  </button>
                ),
              )}
            </nav>
            <p className="cgp-pause-note">
              <span />O jogo está pausado.
              <br />
              Volte no seu tempo.
            </p>
          </aside>
          <div className="cgp-content">
            {props.conflito ? (
              <section className="cgp-progress-panel">
                <p className="cx-overline">ESCOLHA QUAL MOMENTO MANTER</p>
                {props.conflito}
              </section>
            ) : (
              <>
                {aba === 'sessao' && (
                  <AbaDaSessao
                    ocupado={props.ocupado}
                    podeSalvar={props.podeSalvar}
                    aoContinuar={props.fechar}
                    aoAbrirSaves={() => setAba('saves')}
                    aoAbrirAjustes={() => setAba('ajustes')}
                    aoReiniciar={solicitarReinicio}
                    aoSair={solicitarSaida}
                  />
                )}
                {aba === 'saves' && (
                  <AbaDeSaves
                    saves={props.saves}
                    nuvem={props.nuvem}
                    ocupado={props.ocupado || !props.saves.pronto || props.nuvem.ocupado !== null}
                    aoSalvar={solicitarSave}
                    aoCarregar={solicitarCarga}
                  />
                )}
                {aba === 'ajustes' && <AbaDeAjustes {...props} />}
                {aba === 'nuvem' && (
                  <section className="cgp-progress-panel">
                    <span className="cx-overline">SEU PROGRESSO VAI COM VOCÊ</span>
                    <h3>Além desta partida.</h3>
                    <p className="cgp-section-description">
                      O save do próprio jogo é diferente dos estados salvos. Aqui você acompanha ou
                      vincula esse progresso à sua conta.
                    </p>
                    {props.modo.progresso}
                    <p className="cgp-save-caption">
                      Para enviar ou baixar um save state, abra Estados salvos e escolha o slot.
                    </p>
                  </section>
                )}
              </>
            )}
            {(recado || props.ocupado) && (
              <p className="cgp-feedback" role="status">
                {props.ocupado ? 'Concluindo operação…' : recado}
              </p>
            )}
          </div>
        </div>
        <footer className="cgp-menu-footer">
          <span>
            <kbd>✚</kbd>Navegar <kbd>A / ✕</kbd>Selecionar
          </span>
          <span>
            <kbd>{props.sistema === 'ps1' ? 'Select' : 'L1'}</kbd> +{' '}
            <kbd>{props.sistema === 'ps1' ? 'Start' : 'R1'}</kbd> ou <kbd>Esc</kbd>Voltar ao jogo
          </span>
        </footer>
        {confirmacao && (
          <div
            className="cgp-confirm"
            role="alertdialog"
            aria-modal="true"
            aria-label={confirmacao.titulo}
          >
            <div>
              <span className="cx-overline">ANTES DE CONTINUAR</span>
              <h3>{confirmacao.titulo}</h3>
              <p>{confirmacao.detalhe}</p>
              <div>
                <button
                  type="button"
                  data-console-cancel=""
                  data-console-sound="voltar"
                  onClick={() => setConfirmacao(null)}
                  disabled={props.ocupado}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="cgp-confirm-action"
                  disabled={props.ocupado}
                  onClick={() => {
                    void confirmacao.executar();
                  }}
                >
                  {props.ocupado ? 'Aguarde…' : confirmacao.rotulo}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
