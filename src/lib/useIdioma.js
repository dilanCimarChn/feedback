import { createContext, useContext } from 'react';
import { esIngles } from './idioma';

export const ContextoIdioma = createContext('es');
/** T('texto', 'text') devuelve la versión del idioma activo, junto al lugar donde se usa. */
export function useIdioma() {
  const idioma = useContext(ContextoIdioma);
  return { idioma, T: (es, en) => esIngles(idioma) ? en : es };
}
