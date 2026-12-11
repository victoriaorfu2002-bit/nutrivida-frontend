import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { useAutenticacion } from '../src/hooks/useAutenticacion.js';
import { clinicoApi } from '../src/servicios/clinicoApi.js';
import { MENSAJE_SESION_EXPIRADA } from '../src/utils/sesion.js';
import { renderizarEn } from './ayudas.jsx';

const USUARIO = { id: 'u1', correo: 'ana@nutrivida.test', nombreCompleto: 'Ana Prueba Demo', rol: 'PACIENTE', activo: true };

function codificar(objeto) {
  return btoa(JSON.stringify(objeto)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function crearJwt(segundosDesdeAhora, identificador) {
  const exp = Math.floor(Date.now() / 1000) + segundosDesdeAhora;
  return `${codificar({ alg: 'HS256' })}.${codificar({ sub: 'u1', rol: 'PACIENTE', exp, jti: identificador })}.firma`;
}

function guardarSesion(token) {
  sessionStorage.setItem('nutrivida.sesion', JSON.stringify({ token, usuario: USUARIO }));
}

function respuesta(estado, cuerpo) {
  const texto = cuerpo === undefined ? '' : JSON.stringify(cuerpo);
  return { ok: estado < 400, status: estado, text: async () => texto };
}

function sesionRenovada(token) {
  return respuesta(200, { token, tipo: 'Bearer', usuario: USUARIO });
}

function llamadasA(fragmento) {
  return fetch.mock.calls.filter(([url]) => url.includes(fragmento));
}

function Panel() {
  const { autenticado, usuario, avisoSesion } = useAutenticacion();
  const [resultado, setResultado] = useState('sin consulta');
  const consultar = () => clinicoApi.consultarMiPerfilPaciente()
    .then(() => setResultado('ok'))
    .catch((error) => setResultado(`${error.estado}`));
  return (
    <div>
      <p>{autenticado ? `Sesión de ${usuario.nombreCompleto}` : 'Sin sesión'}</p>
      <p>{avisoSesion ? `Aviso: ${avisoSesion}` : 'Sin aviso'}</p>
      <p>{`Resultado: ${resultado}`}</p>
      <button type="button" onClick={consultar}>Consultar</button>
      <button type="button" onClick={() => { consultar(); consultar(); }}>Consultar doble</button>
    </div>
  );
}

async function pulsar(nombre) {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: nombre }));
  });
}

describe('Renovación automática de la sesión', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('F5 con access token vencido y cookie vigente: restaura la sesión renovándola', async () => {
    const nuevo = crearJwt(900, 'nuevo');
    guardarSesion(crearJwt(-60, 'viejo'));
    fetch.mockResolvedValue(sesionRenovada(nuevo));

    renderizarEn(<Panel />);
    await act(async () => {});

    expect(screen.getByText('Sesión de Ana Prueba Demo')).toBeTruthy();
    expect(screen.getByText('Sin aviso')).toBeTruthy();
    expect(JSON.parse(sessionStorage.getItem('nutrivida.sesion')).token).toBe(nuevo);
    const [url, opciones] = fetch.mock.calls[0];
    expect(url).toContain('/api/v1/autenticacion/renovar');
    expect(opciones.method).toBe('POST');
    expect(opciones.credentials).toBe('include');
    expect(opciones.headers['X-Nutrivida-Cliente']).toBe('web');
    expect(opciones.headers.Authorization).toBeUndefined();
  });

  it('F5 con access token vencido y cookie revocada: cierra la sesión con aviso', async () => {
    guardarSesion(crearJwt(-60, 'viejo'));
    fetch.mockResolvedValue(respuesta(401, { codigo: 'CREDENCIALES_INVALIDAS', mensaje: 'La sesión ya no es válida' }));

    renderizarEn(<Panel />);
    await act(async () => {});

    expect(screen.getByText('Sin sesión')).toBeTruthy();
    expect(screen.getByText(`Aviso: ${MENSAJE_SESION_EXPIRADA}`)).toBeTruthy();
    expect(sessionStorage.getItem('nutrivida.sesion')).toBeNull();
  });

  it('401 en una petición: renueva una vez y reintenta con el nuevo token', async () => {
    const nuevo = crearJwt(900, 'nuevo');
    guardarSesion(crearJwt(900, 'viejo'));
    fetch.mockImplementation((url, opciones) => {
      if (url.includes('/renovar')) {
        return Promise.resolve(sesionRenovada(nuevo));
      }
      return Promise.resolve(opciones.headers.Authorization === `Bearer ${nuevo}`
        ? respuesta(200, {})
        : respuesta(401, { codigo: 'NO_AUTENTICADO', mensaje: 'Debe iniciar sesión para acceder' }));
    });
    renderizarEn(<Panel />);

    await pulsar('Consultar');

    expect(screen.getByText('Resultado: ok')).toBeTruthy();
    expect(screen.getByText('Sesión de Ana Prueba Demo')).toBeTruthy();
    expect(llamadasA('/renovar')).toHaveLength(1);
    expect(llamadasA('/pacientes/yo')).toHaveLength(2);
  });

  it('401 persistente tras renovar: no entra en bucle y cierra la sesión', async () => {
    guardarSesion(crearJwt(900, 'viejo'));
    fetch.mockImplementation((url) => Promise.resolve(url.includes('/renovar')
      ? sesionRenovada(crearJwt(900, 'nuevo'))
      : respuesta(401, { codigo: 'NO_AUTENTICADO', mensaje: 'Debe iniciar sesión para acceder' })));
    renderizarEn(<Panel />);

    await pulsar('Consultar');

    expect(llamadasA('/renovar')).toHaveLength(1);
    expect(llamadasA('/pacientes/yo')).toHaveLength(2);
    expect(screen.getByText('Resultado: 401')).toBeTruthy();
    expect(screen.getByText('Sin sesión')).toBeTruthy();
  });

  it('401 con renovación rechazada: cierra la sesión sin reintentar la petición', async () => {
    guardarSesion(crearJwt(900, 'viejo'));
    fetch.mockImplementation((url) => Promise.resolve(url.includes('/renovar')
      ? respuesta(401, { codigo: 'CREDENCIALES_INVALIDAS', mensaje: 'La sesión ya no es válida' })
      : respuesta(401, { codigo: 'NO_AUTENTICADO', mensaje: 'Debe iniciar sesión para acceder' })));
    renderizarEn(<Panel />);

    await pulsar('Consultar');

    expect(llamadasA('/pacientes/yo')).toHaveLength(1);
    expect(screen.getByText('Sin sesión')).toBeTruthy();
    expect(screen.getByText(`Aviso: ${MENSAJE_SESION_EXPIRADA}`)).toBeTruthy();
  });

  it('solicitudes concurrentes con 401: realizan una sola renovación', async () => {
    const nuevo = crearJwt(900, 'nuevo');
    guardarSesion(crearJwt(900, 'viejo'));
    fetch.mockImplementation((url, opciones) => {
      if (url.includes('/renovar')) {
        return new Promise((resolver) => {
          setTimeout(() => resolver(sesionRenovada(nuevo)), 20);
        });
      }
      return Promise.resolve(opciones.headers.Authorization === `Bearer ${nuevo}` ? respuesta(200, {}) : respuesta(401, {}));
    });
    renderizarEn(<Panel />);

    await pulsar('Consultar doble');
    await act(async () => {
      await new Promise((resolver) => {
        setTimeout(resolver, 60);
      });
    });

    expect(llamadasA('/renovar')).toHaveLength(1);
    expect(llamadasA('/pacientes/yo')).toHaveLength(4);
    expect(screen.getByText('Sesión de Ana Prueba Demo')).toBeTruthy();
  });

  it('renovación con 409 concurrente: reintenta una vez y conserva la sesión', async () => {
    const nuevo = crearJwt(900, 'nuevo');
    guardarSesion(crearJwt(-60, 'viejo'));
    fetch.mockResolvedValueOnce(respuesta(409, { codigo: 'CONFLICTO_DE_NEGOCIO', mensaje: 'La renovación ya está en curso' }));
    fetch.mockResolvedValueOnce(sesionRenovada(nuevo));

    renderizarEn(<Panel />);
    await act(async () => {
      await new Promise((resolver) => {
        setTimeout(resolver, 600);
      });
    });

    expect(llamadasA('/renovar')).toHaveLength(2);
    expect(screen.getByText('Sesión de Ana Prueba Demo')).toBeTruthy();
  });

  it('401 por contraseña actual incorrecta no cierra la sesión ni intenta renovar', async () => {
    guardarSesion(crearJwt(900, 'viejo'));
    fetch.mockResolvedValue(respuesta(401, { codigo: 'CREDENCIALES_INVALIDAS', mensaje: 'La contraseña actual es incorrecta' }));
    renderizarEn(<Panel />);

    await pulsar('Consultar');

    expect(llamadasA('/renovar')).toHaveLength(0);
    expect(screen.getByText('Sesión de Ana Prueba Demo')).toBeTruthy();
  });

  it('expiración durante el uso con cookie vigente: renueva en el vencimiento sin cerrar la sesión', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    try {
      const nuevo = crearJwt(900, 'nuevo');
      guardarSesion(crearJwt(30, 'viejo'));
      fetch.mockResolvedValue(sesionRenovada(nuevo));
      renderizarEn(<Panel />);

      await act(async () => {
        vi.advanceTimersByTime(31_000);
      });

      expect(llamadasA('/renovar')).toHaveLength(1);
      expect(screen.getByText('Sesión de Ana Prueba Demo')).toBeTruthy();
      expect(JSON.parse(sessionStorage.getItem('nutrivida.sesion')).token).toBe(nuevo);
    } finally {
      vi.useRealTimers();
    }
  });
});
