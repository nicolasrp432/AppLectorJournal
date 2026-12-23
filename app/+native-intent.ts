import { isGoogleReturn } from '../lib/authRedirect';

/**
 * En Android el retorno de Google también llega a Expo Router como enlace. Sin
 * esto abriría "Unmatched Route" encima del acceso y taparía el posible error.
 * Una ruta vacía hace que el router lo ignore con la app abierta.
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  if (!isGoogleReturn(path)) return path;
  return initial ? '/' : '';
}
