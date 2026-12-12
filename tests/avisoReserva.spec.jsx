import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import BotonReservar from '../src/components/citas/BotonReservar.jsx';
import IniciarSesion from '../src/paginas/IniciarSesion.jsx';
import Registro from '../src/paginas/Registro.jsx';
import RutaProtegida from '../src/rutas/RutaProtegida.jsx';
import { autenticacionApi } from '../src/servicios/autenticacionApi.js';
import { resolverDestino } from '../src/utils/destinos.js';
import { guardarSesionDePrueba, renderizarEn } from './ayudas.jsx';

const DESTINO = '/mis-citas/nueva?servicioId=s1';

function Ubicacion() {
  const { pathname, search } = useLocation();
  return <p data-testid="ubicacion">{`${pathname}${search}`}</p>;
}

function renderizarFlujo(ruta = '/servicios') {
  return renderizarEn(
    <Routes>
      <Route path="/servicios" element={<><BotonReservar destino={DESTINO} /><Ubicacion /></>} />
      <Route path="/iniciar-sesion" element={<IniciarSesion />} />
      <Route path="/registro" element={<Registro />} />
      <Route element={<RutaProtegida roles={['PACIENTE']} />}>
        <Route path="/mis-citas/nueva" element={<Ubicacion />} />
      </Route>
      <Route path="*" element={<Ubicacion />} />
    </Routes>,
    ruta,
  );
}

function sesion(rol) {
  return { token: 'token-de-prueba', usuario: { id: 'u1', correo: 'ana@nutrivida.test', nombreCompleto: 'Ana Prueba Demo', rol } };
}

async function ingresar() {
  await userEvent.type(screen.getByLabelText(/Correo electrónico/), 'ana@nutrivida.test');
  await userEvent.type(screen.getByLabelText(/Contraseña/), 'Secreta123');
  await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
}

describe('Aviso antes de reservar', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('informa al visitante sin cambiar de página y ofrece las tres acciones', async () => {
    renderizarFlujo();
    await userEvent.click(screen.getByRole('link', { name: 'Reservar' }));

    expect(screen.getByRole('dialog', { name: 'Inicia sesión para reservar' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Registrarme' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Volver' })).toBeTruthy();
    expect(screen.getByTestId('ubicacion').textContent).toBe('/servicios');
  });

  it('cierra con Volver o con Escape y devuelve el foco al botón', async () => {
    renderizarFlujo();
    const reservar = screen.getByRole('link', { name: 'Reservar' });

    await userEvent.click(reservar);
    await userEvent.click(screen.getByRole('button', { name: 'Volver' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(reservar);

    await userEvent.click(reservar);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('ubicacion').textContent).toBe('/servicios');
  });

  it('mantiene el foco dentro del diálogo al tabular', async () => {
    renderizarFlujo();
    await userEvent.click(screen.getByRole('link', { name: 'Reservar' }));
    const dialogo = screen.getByRole('dialog');

    for (let paso = 0; paso < 5; paso += 1) {
      await userEvent.tab();
      expect(dialogo.contains(document.activeElement)).toBe(true);
    }
  });

  it('retoma la prestación elegida después de iniciar sesión como paciente', async () => {
    vi.spyOn(autenticacionApi, 'iniciarSesion').mockResolvedValue(sesion('PACIENTE'));
    renderizarFlujo();

    await userEvent.click(screen.getByRole('link', { name: 'Reservar' }));
    await userEvent.click(screen.getByRole('link', { name: 'Iniciar sesión' }));
    await ingresar();

    expect((await screen.findByTestId('ubicacion')).textContent).toBe(DESTINO);
  });

  it('retoma la prestación elegida después de registrarse', async () => {
    vi.spyOn(autenticacionApi, 'registrarPaciente').mockResolvedValue(sesion('PACIENTE'));
    renderizarFlujo();

    await userEvent.click(screen.getByRole('link', { name: 'Reservar' }));
    await userEvent.click(screen.getByRole('link', { name: 'Registrarme' }));
    await userEvent.type(screen.getByLabelText(/Nombre completo/), 'Ana Prueba Demo');
    await userEvent.type(screen.getByLabelText(/Correo electrónico/), 'ana@nutrivida.test');
    await userEvent.type(screen.getByLabelText(/^Contraseña/), 'Secreta123');
    await userEvent.type(screen.getByLabelText(/Confirmar contraseña/), 'Secreta123');
    await userEvent.click(screen.getByRole('button', { name: 'Registrarme' }));

    expect((await screen.findByTestId('ubicacion')).textContent).toBe(DESTINO);
  });

  it.each([
    ['NUTRICIONISTA', '/agenda'],
    ['ADMINISTRADOR', '/administracion'],
  ])('lleva al inicio de su rol a una cuenta %s', async (rol, inicio) => {
    vi.spyOn(autenticacionApi, 'iniciarSesion').mockResolvedValue(sesion(rol));
    renderizarFlujo();

    await userEvent.click(screen.getByRole('link', { name: 'Reservar' }));
    await userEvent.click(screen.getByRole('link', { name: 'Iniciar sesión' }));
    await ingresar();

    expect((await screen.findByTestId('ubicacion')).textContent).toBe(inicio);
  });

  it('conserva los parámetros al entrar directo a la reserva sin sesión', async () => {
    vi.spyOn(autenticacionApi, 'iniciarSesion').mockResolvedValue(sesion('PACIENTE'));
    renderizarFlujo(DESTINO);

    await ingresar();

    expect((await screen.findByTestId('ubicacion')).textContent).toBe(DESTINO);
  });

  it('no interrumpe al paciente autenticado', () => {
    guardarSesionDePrueba('PACIENTE');
    renderizarFlujo();

    expect(screen.getByRole('link', { name: 'Reservar' }).getAttribute('href')).toBe(DESTINO);
  });

  it.each(['NUTRICIONISTA', 'ADMINISTRADOR'])('no ofrece reservar a la cuenta %s', (rol) => {
    guardarSesionDePrueba(rol);
    renderizarFlujo();

    expect(screen.queryByRole('link', { name: 'Reservar' })).toBeNull();
    expect(screen.getByText(/es para cuentas de paciente/)).toBeTruthy();
  });

  it('descarta destinos externos o ajenos al rol', () => {
    expect(resolverDestino('https://otro.ejemplo', 'PACIENTE')).toBe('/mis-citas');
    expect(resolverDestino('//otro.ejemplo', 'PACIENTE')).toBe('/mis-citas');
    expect(resolverDestino('/administracion', 'PACIENTE')).toBe('/mis-citas');
    expect(resolverDestino('/mis-citas/../administracion', 'PACIENTE')).toBe('/mis-citas');
    expect(resolverDestino('/iniciar-sesion', 'NUTRICIONISTA')).toBe('/agenda');
    expect(resolverDestino('/pacientes/p1/ficha-clinica', 'NUTRICIONISTA')).toBe('/pacientes/p1/ficha-clinica');
    expect(resolverDestino(undefined, 'ADMINISTRADOR')).toBe('/administracion');
  });
});
