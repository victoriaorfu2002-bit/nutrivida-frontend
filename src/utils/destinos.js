export const RUTA_INICIAL_POR_ROL = {
  PACIENTE: '/mis-citas',
  NUTRICIONISTA: '/agenda',
  ADMINISTRADOR: '/administracion',
};

const RUTAS_POR_ROL = {
  PACIENTE: ['/mis-citas', '/ficha-clinica', '/seguimiento', '/planes-alimentarios', '/perfil'],
  NUTRICIONISTA: ['/agenda', '/pacientes', '/perfil'],
  ADMINISTRADOR: ['/administracion', '/reportes', '/perfil'],
};

export function resolverDestino(solicitado, rol) {
  const inicial = RUTA_INICIAL_POR_ROL[rol] ?? '/';
  if (typeof solicitado !== 'string' || !solicitado.startsWith('/') || solicitado.startsWith('//')) {
    return inicial;
  }
  const { pathname } = new URL(solicitado, 'http://nutrivida.local');
  const permitido = (RUTAS_POR_ROL[rol] ?? []).some((ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`));
  return permitido ? solicitado : inicial;
}
