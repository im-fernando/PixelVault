import { useEffect, useState, type RefObject } from 'react';

/** Tempo sem mexer o mouse até o HUD sair da frente do jogo. */
const MILISSEGUNDOS_ATE_ESCONDER_O_HUD = 2500;

/**
 * O HUD sai da frente enquanto o jogo anda e volta ao primeiro movimento do
 * mouse. Só enquanto anda: com o jogo parado, sumir seria esconder a saída.
 */
export function useHudVisivel(palcoRef: RefObject<HTMLElement | null>, rodando: boolean): boolean {
  const [visivel, setVisivel] = useState(true);

  useEffect(() => {
    if (!rodando) {
      setVisivel(true);
      return;
    }
    const palco = palcoRef.current;
    if (palco === null) return;

    let temporizador = window.setTimeout(() => setVisivel(false), MILISSEGUNDOS_ATE_ESCONDER_O_HUD);
    const acordar = (): void => {
      setVisivel(true);
      window.clearTimeout(temporizador);
      temporizador = window.setTimeout(() => setVisivel(false), MILISSEGUNDOS_ATE_ESCONDER_O_HUD);
    };

    palco.addEventListener('mousemove', acordar);
    palco.addEventListener('touchstart', acordar);
    return () => {
      window.clearTimeout(temporizador);
      palco.removeEventListener('mousemove', acordar);
      palco.removeEventListener('touchstart', acordar);
    };
  }, [palcoRef, rodando]);

  return visivel;
}
