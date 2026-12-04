import type { ReactNode } from 'react';
import { Play } from 'lucide-react';
import { BotaoPilula } from '../../ui/Botao.js';

interface PropsDaSobreposicao {
  readonly status: string;
  readonly erroCode: string | null;
  readonly erroMensagem: string | null;
  readonly pausadoPelaAba: boolean;
  readonly aoJogar: () => void;
  readonly aoTentarDeNovo: () => void;
}

/**
 * Os estados explícitos do contrato virando tela.
 *
 * Lê `status`, e não a sequência de eventos que passou: quem monta a tela
 * depois de um `resume` precisa ver o mesmo que quem estava aqui desde o
 * começo.
 */
export function SobreposicaoDeEstado({
  status,
  erroCode,
  erroMensagem,
  pausadoPelaAba,
  aoJogar,
  aoTentarDeNovo,
}: PropsDaSobreposicao) {
  if (erroCode !== null) {
    return (
      <Cobertura>
        <p className="leitura text-alert">{erroCode}</p>
        <p className="max-w-sm text-[13.5px] leading-relaxed text-label-100">{erroMensagem}</p>
        <BotaoPilula onClick={aoTentarDeNovo}>Tentar de novo</BotaoPilula>
      </Cobertura>
    );
  }

  if (status === 'idle' || status === 'mounted' || status === 'loading') {
    return (
      <Cobertura>
        <div className="pv-carregando" aria-hidden="true">
          <i />
        </div>
        <p className="text-[12.5px] text-ink-500">
          {status === 'loading' ? 'Carregando a ROM…' : 'Subindo o core…'}
        </p>
      </Cobertura>
    );
  }

  if (status === 'ready') {
    return (
      <Cobertura>
        <BotaoPilula onClick={aoJogar} atalho="Espaço">
          <Play size={17} fill="currentColor" /> Jogar
        </BotaoPilula>
      </Cobertura>
    );
  }

  if (status === 'paused') {
    return (
      <Cobertura>
        <h2 className="titulo-cena text-label-100">Pausado</h2>
        <p className="max-w-sm text-[12.5px] text-ink-500">
          {pausadoPelaAba
            ? 'A aba saiu de vista. O tempo de jogo só conta com a aba visível.'
            : 'Espaço para voltar ao jogo.'}
        </p>
      </Cobertura>
    );
  }

  return null;
}

function Cobertura({ children }: { readonly children: ReactNode }) {
  return <div className="pv-cobertura">{children}</div>;
}
