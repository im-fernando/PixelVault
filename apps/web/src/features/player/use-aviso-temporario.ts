import { useEffect, useState } from 'react';

const MILISSEGUNDOS_DO_AVISO = 4000;

/** Um recado por vez, que some sozinho: o próximo substitui o anterior e reinicia a contagem. */
export function useAvisoTemporario() {
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    if (aviso === null) return;
    const temporizador = window.setTimeout(() => setAviso(null), MILISSEGUNDOS_DO_AVISO);
    return () => window.clearTimeout(temporizador);
  }, [aviso]);

  return [aviso, setAviso] as const;
}
