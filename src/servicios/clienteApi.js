import { URLS_SERVICIOS } from '../configuracion/entorno.js';
import { MENSAJE_SESION_EXPIRADA, MENSAJE_SIN_PERMISOS, tokenExpirado } from '../utils/sesion.js';

export class ErrorApi extends Error {
  constructor(estado, codigo, mensaje, detalles = []) {
    super(mensaje);
    this.estado = estado;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}

const RUTA_RENOVACION = '/api/v1/autenticacion/renovar';
const ESPERA_RENOVACION_CONCURRENTE_MS = 400;

let proveedorDeToken = () => null;
let alSesionInvalida = () => {};
let alSesionRenovada = () => {};
let renovacionEnCurso = null;

export function configurarSesionApi({ obtenerToken, alInvalidarSesion, alRenovarSesion }) {
  proveedorDeToken = obtenerToken;
  alSesionInvalida = alInvalidarSesion;
  alSesionRenovada = alRenovarSesion ?? (() => {});
}

function esperar(milisegundos) {
  return new Promise((resolver) => {
    setTimeout(resolver, milisegundos);
  });
}

async function pedirRenovacion() {
  for (let intento = 0; intento < 2; intento += 1) {
    let respuesta;
    try {
      respuesta = await fetch(construirUrl('autenticacion', RUTA_RENOVACION), {
        method: 'POST',
        credentials: 'include',
        headers: { 'X-Nutrivida-Cliente': 'web' },
      });
    } catch {
      return null;
    }
    if (!respuesta) {
      return null;
    }
    if (respuesta.status === 409 && intento === 0) {
      await esperar(ESPERA_RENOVACION_CONCURRENTE_MS);
    } else if (!respuesta.ok) {
      return null;
    } else {
      const datos = await leerRespuesta(respuesta);
      return datos?.token ? datos : null;
    }
  }
  return null;
}

export function renovarSesionApi() {
  if (!renovacionEnCurso) {
    renovacionEnCurso = pedirRenovacion()
      .then((datos) => {
        if (datos) {
          alSesionRenovada(datos);
        }
        return datos;
      })
      .finally(() => {
        renovacionEnCurso = null;
      });
  }
  return renovacionEnCurso;
}

function construirUrl(servicio, ruta, parametros) {
  const consulta = new URLSearchParams();
  Object.entries(parametros ?? {}).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') {
      consulta.append(clave, valor);
    }
  });
  const textoConsulta = consulta.toString();
  return `${URLS_SERVICIOS[servicio]}${ruta}${textoConsulta ? `?${textoConsulta}` : ''}`;
}

async function leerRespuesta(respuesta) {
  const texto = await respuesta.text();
  if (!texto) {
    return null;
  }
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

export function solicitar(servicio, metodo, ruta, opciones = {}) {
  return ejecutar(servicio, metodo, ruta, opciones, true, proveedorDeToken());
}

async function ejecutar(servicio, metodo, ruta, { cuerpo, parametros }, puedeRenovar, tokenInicial) {
  let token = tokenInicial;
  if (token && tokenExpirado(token)) {
    const renovada = puedeRenovar ? await renovarSesionApi() : null;
    if (!renovada) {
      alSesionInvalida(token);
      throw new ErrorApi(401, 'SESION_EXPIRADA', MENSAJE_SESION_EXPIRADA);
    }
    token = renovada.token;
  }
  let respuesta;
  try {
    respuesta = await fetch(construirUrl(servicio, ruta, parametros), {
      method: metodo,
      credentials: servicio === 'autenticacion' ? 'include' : 'same-origin',
      headers: {
        ...(cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ErrorApi(0, 'SIN_CONEXION', 'No fue posible comunicarse con el servidor. Intente nuevamente.');
  }

  const datos = await leerRespuesta(respuesta);
  if (respuesta.ok) {
    return datos;
  }
  if (respuesta.status === 401 && token && datos?.codigo !== 'CREDENCIALES_INVALIDAS') {
    if (puedeRenovar) {
      const tokenVigente = proveedorDeToken();
      const renovada = tokenVigente && tokenVigente !== token ? { token: tokenVigente } : await renovarSesionApi();
      if (renovada) {
        return ejecutar(servicio, metodo, ruta, { cuerpo, parametros }, false, renovada.token);
      }
    }
    alSesionInvalida(token);
  }
  throw new ErrorApi(
    respuesta.status,
    datos?.codigo ?? 'ERROR_DESCONOCIDO',
    datos?.mensaje ?? (respuesta.status === 403 ? MENSAJE_SIN_PERMISOS : 'Ocurrió un error inesperado'),
    datos?.detalles ?? [],
  );
}

export function describirError(error) {
  if (!(error instanceof ErrorApi)) {
    return 'Ocurrió un error inesperado';
  }
  return error.detalles.length > 0 ? `${error.message}: ${error.detalles.join('; ')}` : error.message;
}
