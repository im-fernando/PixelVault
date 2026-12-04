import { useEffect, useState } from 'react';
import { Cloud, HardDrive, Save } from 'lucide-react';
import type { SincronizacaoDeSaveStates } from '../player/sincronizacao-de-save-states.js';
import {
  thumbnailUrl,
  revokeThumbnailUrl,
  type SaveSlot,
  type SaveSlotView,
} from '../player/storage/index.js';
import type { Saves } from '../player/use-saves.js';

interface Props {
  saves: Saves;
  nuvem: SincronizacaoDeSaveStates;
  ocupado: boolean;
  aoSalvar: (slot: SaveSlotView) => void;
  aoCarregar: (slot: SaveSlot) => void;
}

export function AbaDeSaves({ saves, nuvem, ocupado, aoSalvar, aoCarregar }: Props) {
  return (
    <section className="cgp-saves">
      <div className="cgp-section-heading">
        <div>
          <span className="cx-overline">PONTOS DE RETORNO</span>
          <h3>Guarde esse momento.</h3>
        </div>
        <span>{saves.slots.filter((s) => s.metadata).length} / 4</span>
      </div>
      <p className="cgp-section-description">
        Salve agora. Volte exatamente para este instante quando quiser.
      </p>
      {saves.volatil && (
        <p className="cgp-warning" role="status">
          Este navegador não guarda os saves ao fechar a aba. Envie os estados para a nuvem para
          preservá-los.
        </p>
      )}
      <div className="cgp-save-grid">
        {saves.slots.map((slot) => (
          <SlotDoConsole
            key={slot.slot}
            slot={slot}
            salvar={() => aoSalvar(slot)}
            carregar={() => aoCarregar(slot.slot)}
            ocupado={ocupado}
            nuvem={nuvem}
          />
        ))}
      </div>
      <p className="cgp-save-caption">
        <HardDrive size={14} />
        Save states são gravados neste aparelho. O envio à nuvem é uma ação separada.
      </p>
      {nuvem.erro && (
        <p className="cgp-warning" role="alert">
          {nuvem.erro}
        </p>
      )}
    </section>
  );
}

function SlotDoConsole({
  slot,
  salvar,
  carregar,
  ocupado,
  nuvem,
}: {
  slot: SaveSlotView;
  salvar: () => void;
  carregar: () => void;
  ocupado: boolean;
  nuvem: SincronizacaoDeSaveStates;
}) {
  const [imagem, setImagem] = useState<string | null>(null);
  useEffect(() => {
    if (!slot.thumbnail) {
      setImagem(null);
      return;
    }
    const url = thumbnailUrl(slot.thumbnail);
    setImagem(url);
    return () => revokeThumbnailUrl(url);
  }, [slot.thumbnail]);
  const estado = nuvem.estadoPorSlot.get(slot.slot);
  return (
    <article className="cgp-save-slot">
      <div className="cgp-slot-preview">
        {imagem ? (
          <img src={imagem} alt={`Momento salvo no slot ${slot.slot + 1}`} />
        ) : (
          <div>
            <Save size={26} strokeWidth={1} />
            <span>{slot.metadata ? 'Sem miniatura' : 'Um novo momento'}</span>
          </div>
        )}
        <span className="cgp-slot-number">{String(slot.slot + 1).padStart(2, '0')}</span>
      </div>
      <div className="cgp-slot-info">
        <h4>Slot {slot.slot + 1}</h4>
        <p>
          {slot.metadata
            ? new Date(slot.metadata.updatedAt).toLocaleString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'Disponível para salvar'}
        </p>
      </div>
      {slot.incompatibleReason && <p className="cgp-warning">{slot.incompatibleReason}</p>}
      <div className="cgp-slot-actions">
        <button
          type="button"
          disabled={ocupado}
          onClick={salvar}
          aria-label={`Salvar no slot ${slot.slot + 1}`}
        >
          Salvar
        </button>
        <button
          type="button"
          disabled={ocupado || !slot.metadata || slot.incompatibleReason !== null}
          onClick={carregar}
          aria-label={`Carregar slot ${slot.slot + 1}`}
        >
          Carregar
        </button>
      </div>
      <div className="cgp-slot-cloud">
        <span role="status">
          {nuvem.ocupado === slot.slot
            ? 'Sincronizando…'
            : estado === 'sincronizado'
              ? 'Na nuvem'
              : estado === 'apenas-nuvem'
                ? 'Só na nuvem'
                : estado === 'divergente'
                  ? 'Versões diferentes'
                  : estado === 'apenas-local'
                    ? 'Aguardando envio'
                    : slot.metadata
                      ? 'Neste aparelho'
                      : 'Slot vazio'}
        </span>
        {estado && estado !== 'sincronizado' && (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => nuvem.aoClicarSincronizar(slot.slot)}
            aria-label={`Sincronizar slot ${slot.slot + 1}`}
          >
            <Cloud size={13} />
            {estado === 'apenas-nuvem' ? 'Baixar' : estado === 'divergente' ? 'Comparar' : 'Enviar'}
          </button>
        )}
      </div>
    </article>
  );
}
