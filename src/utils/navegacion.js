export const SECCIONES_ADMINISTRACION = [
  { clave: 'usuarios', etiqueta: 'Usuarios' },
  { clave: 'nutricionistas', etiqueta: 'Nutricionistas' },
  { clave: 'asignaciones', etiqueta: 'Asignaciones' },
  { clave: 'servicios', etiqueta: 'Servicios' },
  { clave: 'pagos', etiqueta: 'Pagos simulados' },
  { clave: 'solicitudes', etiqueta: 'Solicitudes de contacto' },
  { clave: 'auditoria', etiqueta: 'Auditoría' },
];

export const PESTANAS_AGENDA = [
  { clave: 'citas', etiqueta: 'Citas' },
  { clave: 'horarios', etiqueta: 'Horarios y bloqueos' },
];

export function claveValida(opciones, clave) {
  return opciones.some((opcion) => opcion.clave === clave) ? clave : opciones[0].clave;
}

const PARAMETROS_POR_RUTA = {
  '/administracion': { nombre: 'seccion', opciones: SECCIONES_ADMINISTRACION },
  '/agenda': { nombre: 'pestana', opciones: PESTANAS_AGENDA },
};

const INICIO = { ruta: '/', etiqueta: 'Inicio' };
const CATALOGO = [
  { ruta: '/servicios', etiqueta: 'Servicios' },
  { ruta: '/nutricionistas', etiqueta: 'Nutricionistas' },
];
const INSTITUCIONAL = [
  { ruta: '/nosotros', etiqueta: 'Conócenos' },
  { ruta: '/blog', etiqueta: 'Blog' },
  { ruta: '/contacto', etiqueta: 'Contacto' },
];
const SITIO = [...CATALOGO, ...INSTITUCIONAL];

export const NAVEGACION_VISITANTE = [INICIO, ...CATALOGO, { etiqueta: 'Nosotros', enlaces: INSTITUCIONAL }];

export const NAVEGACION_POR_ROL = {
  PACIENTE: [
    INICIO,
    { etiqueta: 'Explorar', enlaces: SITIO },
    {
      etiqueta: 'Citas',
      enlaces: [
        { ruta: '/mis-citas', etiqueta: 'Mis citas' },
        { ruta: '/mis-citas/nueva', etiqueta: 'Reservar una cita' },
      ],
    },
    {
      etiqueta: 'Mi salud',
      enlaces: [
        { ruta: '/ficha-clinica', etiqueta: 'Ficha clínica' },
        { ruta: '/seguimiento', etiqueta: 'Seguimiento' },
        { ruta: '/planes-alimentarios', etiqueta: 'Mi plan' },
      ],
    },
  ],
  NUTRICIONISTA: [
    INICIO,
    { etiqueta: 'Explorar', enlaces: SITIO },
    {
      etiqueta: 'Agenda',
      enlaces: PESTANAS_AGENDA.map(({ clave, etiqueta }) => ({ ruta: `/agenda?pestana=${clave}`, etiqueta })),
    },
    { ruta: '/pacientes', etiqueta: 'Pacientes' },
  ],
  ADMINISTRADOR: [
    INICIO,
    { etiqueta: 'Sitio público', enlaces: SITIO },
    {
      etiqueta: 'Administración',
      enlaces: SECCIONES_ADMINISTRACION.map(({ clave, etiqueta }) => ({ ruta: `/administracion?seccion=${clave}`, etiqueta })),
    },
    { ruta: '/reportes', etiqueta: 'Reportes' },
  ],
};

export function esEnlaceActivo(ruta, ubicacion) {
  const [camino, consulta] = ruta.split('?');
  if (ubicacion.pathname !== camino) {
    return false;
  }
  if (!consulta) {
    return true;
  }
  const { nombre, opciones } = PARAMETROS_POR_RUTA[camino];
  const actual = claveValida(opciones, new URLSearchParams(ubicacion.search).get(nombre));
  return new URLSearchParams(consulta).get(nombre) === actual;
}

export function esGrupoActivo(enlaces, ubicacion) {
  return enlaces.some(({ ruta }) => {
    const camino = ruta.split('?')[0];
    return ubicacion.pathname === camino || ubicacion.pathname.startsWith(`${camino}/`);
  });
}
