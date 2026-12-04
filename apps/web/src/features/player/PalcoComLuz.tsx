import type { CSSProperties, ReactNode } from 'react';
import { matizDoTitulo } from '../../ui/Arte.js';

/**
 * A luz do título por trás da moldura, só no site. No console o palco é a
 * tela inteira e não existe "atrás"; aqui a moldura flutua sobre a página, e
 * a cor que a prateleira já dá ao jogo (`matizDoTitulo`) é o que a ancora
 * ali — inclusive para o jogo sem capa. O `isolate` prende o z-index
 * negativo da luz dentro deste bloco, para ela não afundar atrás da página.
 */
export function PalcoComLuz({
  ativo,
  titulo,
  children,
}: {
  readonly ativo: boolean;
  readonly titulo: string;
  readonly children: ReactNode;
}) {
  if (!ativo) return children;
  return (
    <div className="relative isolate">
      <div
        className="pv-player-luz"
        style={{ '--matiz': matizDoTitulo(titulo) } as CSSProperties}
        aria-hidden="true"
      />
      {children}
    </div>
  );
}
