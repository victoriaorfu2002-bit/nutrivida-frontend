import { beforeEach, describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Encabezado from '../src/components/layout/Encabezado.jsx';
import { SECCIONES_ADMINISTRACION } from '../src/utils/navegacion.js';
import { guardarSesionDePrueba, renderizarEn } from './ayudas.jsx';

async function abrirGrupo(nombre) {
  const boton = screen.getByRole('button', { name: nombre });
  await userEvent.click(boton);
  return within(document.getElementById(boton.getAttribute('aria-controls')));
}

const destinos = (grupo) => grupo.getAllByRole('link').map((enlace) => enlace.getAttribute('href'));

const SITIO = ['/servicios', '/nutricionistas', '/nosotros', '/blog', '/contacto'];

describe('Encabezado y navegación', () => {
  beforeEach(() => sessionStorage.clear());

  it('muestra los enlaces públicos y el acceso para visitantes', async () => {
    renderizarEn(<Encabezado />);

    ['Inicio', 'Servicios', 'Nutricionistas', 'Iniciar sesión', 'Registrarse'].forEach((etiqueta) => {
      expect(screen.getByRole('link', { name: etiqueta })).toBeTruthy();
    });
    expect(screen.queryByRole('link', { name: 'Contacto' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Mis citas' })).toBeNull();

    expect(destinos(await abrirGrupo('Nosotros'))).toEqual(['/nosotros', '/blog', '/contacto']);
  });

  it('muestra las secciones propias del paciente', async () => {
    guardarSesionDePrueba('PACIENTE');
    renderizarEn(<Encabezado />);

    expect(destinos(await abrirGrupo('Explorar'))).toEqual(SITIO);
    expect(destinos(await abrirGrupo('Citas'))).toEqual(['/mis-citas', '/mis-citas/nueva']);
    expect(destinos(await abrirGrupo('Mi salud'))).toEqual(['/ficha-clinica', '/seguimiento', '/planes-alimentarios']);
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeTruthy();
    expect(screen.getByText('Paciente')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Administración' })).toBeNull();
  });

  it('muestra las secciones del nutricionista', async () => {
    guardarSesionDePrueba('NUTRICIONISTA');
    renderizarEn(<Encabezado />);

    expect(screen.getByRole('link', { name: 'Pacientes' })).toBeTruthy();
    expect(destinos(await abrirGrupo('Agenda'))).toEqual(['/agenda?pestana=citas', '/agenda?pestana=horarios']);
    expect(screen.queryByRole('button', { name: 'Citas' })).toBeNull();
  });

  it('muestra las siete secciones del administrador y marca la activa', async () => {
    guardarSesionDePrueba('ADMINISTRADOR');
    renderizarEn(<Encabezado />, '/administracion?seccion=pagos');

    expect(screen.getByRole('link', { name: 'Reportes' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeTruthy();
    expect(screen.getByText('Administrador')).toBeTruthy();
    const administracion = await abrirGrupo('Administración');
    expect(destinos(administracion)).toEqual(SECCIONES_ADMINISTRACION.map(({ clave }) => `/administracion?seccion=${clave}`));
    expect(administracion.getByRole('link', { name: 'Pagos simulados' }).getAttribute('aria-current')).toBe('page');
    expect(administracion.getByRole('link', { name: 'Usuarios' }).getAttribute('aria-current')).toBeNull();
  });

  it('cierra el submenú con Escape, al pulsar fuera y al abrir otro', async () => {
    guardarSesionDePrueba('PACIENTE');
    renderizarEn(<Encabezado />);
    const citas = screen.getByRole('button', { name: 'Citas' });

    await userEvent.click(citas);
    await userEvent.tab();
    await userEvent.keyboard('{Escape}');
    expect(citas.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(citas);

    await userEvent.click(citas);
    await userEvent.click(document.body);
    expect(citas.getAttribute('aria-expanded')).toBe('false');

    await userEvent.click(citas);
    await userEvent.click(screen.getByRole('button', { name: 'Mi salud' }));
    expect(citas.getAttribute('aria-expanded')).toBe('false');
  });

  it('cierra con Escape aunque el foco haya salido del submenú', async () => {
    renderizarEn(<Encabezado />);
    const nosotros = screen.getByRole('button', { name: 'Nosotros' });

    await userEvent.click(nosotros);
    nosotros.blur();
    await userEvent.keyboard('{Escape}');

    expect(nosotros.getAttribute('aria-expanded')).toBe('false');
  });

  it('abre un submenú con el teclado y lo cierra al navegar', async () => {
    renderizarEn(<Encabezado />);
    const nosotros = screen.getByRole('button', { name: 'Nosotros' });

    nosotros.focus();
    await userEvent.keyboard('{Enter}');
    expect(nosotros.getAttribute('aria-expanded')).toBe('true');
    await userEvent.click(screen.getByRole('link', { name: 'Blog' }));

    expect(nosotros.getAttribute('aria-expanded')).toBe('false');
  });

  it('abre y cierra el menú móvil con el botón de menú', async () => {
    renderizarEn(<Encabezado />);
    const boton = screen.getByRole('button', { name: 'Abrir menú' });

    expect(boton.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(boton);

    expect(screen.getByRole('button', { name: 'Cerrar menú' }).getAttribute('aria-expanded')).toBe('true');
  });
});
