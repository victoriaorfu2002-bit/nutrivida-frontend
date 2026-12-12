import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import Servicios from '../src/paginas/Servicios.jsx';
import Nutricionistas from '../src/paginas/Nutricionistas.jsx';
import Administracion from '../src/paginas/Administracion.jsx';
import Perfil from '../src/paginas/Perfil.jsx';
import { autenticacionApi } from '../src/servicios/autenticacionApi.js';
import { clinicoApi } from '../src/servicios/clinicoApi.js';
import { guardarSesionDePrueba, renderizarEn } from './ayudas.jsx';

vi.mock('../src/servicios/autenticacionApi.js', () => ({
  autenticacionApi: { cambiarContrasena: vi.fn(), listarUsuarios: vi.fn() },
}));
vi.mock('../src/servicios/clinicoApi.js', () => ({
  clinicoApi: {
    listarServicios: vi.fn(), crearServicio: vi.fn(), actualizarServicio: vi.fn(),
    listarNutricionistas: vi.fn(), crearNutricionista: vi.fn(), actualizarNutricionista: vi.fn(),
    consultarMiPerfilNutricionista: vi.fn(), actualizarMiPerfilNutricionista: vi.fn(),
  },
}));

const SERVICIO = {
  id: 's1', nombre: 'Control nutricional', descripcion: 'Seguimiento de avances', categoria: 'Control',
  duracionMinutos: 30, precioReferencial: 25000, activo: true, objetivos: 'Objetivo ficticio',
  publicoObjetivo: 'Personas adultas', beneficios: ['Beneficio ficticio'], incluye: ['Material de apoyo'],
};
const ANTIGUO = {
  id: 's2', nombre: 'Servicio antiguo', descripcion: 'Sin detalle', categoria: 'Control',
  duracionMinutos: 30, precioReferencial: 20000, activo: true,
};
const PROFESIONAL = {
  id: 'n1', nombreCompleto: 'Ana Ficticia', titulo: 'Nutricionista', especialidades: ['Deportiva'],
  experiencia: 'Experiencia ficticia', biografia: 'Presentación ficticia', fotoUrl: 'img/ana.png',
  serviciosIds: ['s1', 's9'], activo: true,
};

describe('Detalle de servicios y nutricionistas', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    document.body.style.overflow = '';
    clinicoApi.listarServicios.mockResolvedValue({ contenido: [SERVICIO, ANTIGUO] });
    clinicoApi.listarNutricionistas.mockResolvedValue({ contenido: [PROFESIONAL] });
    autenticacionApi.listarUsuarios.mockResolvedValue({ contenido: [] });
  });

  it('muestra el detalle completo de una prestación', async () => {
    renderizarEn(<Servicios />);
    await userEvent.click(await screen.findByRole('button', { name: 'Ver detalle de Control nutricional' }));
    const dialogo = within(screen.getByRole('dialog', { name: 'Control nutricional' }));

    ['Objetivo ficticio', 'Beneficio ficticio', 'Personas adultas', 'Material de apoyo', '30 minutos', '$25.000']
      .forEach((texto) => expect(dialogo.getByText(texto)).toBeTruthy());
  });

  it('omite las secciones vacías de una prestación antigua', async () => {
    renderizarEn(<Servicios />);
    await userEvent.click(await screen.findByRole('button', { name: 'Ver detalle de Servicio antiguo' }));
    const dialogo = within(screen.getByRole('dialog'));

    expect(dialogo.queryByText('Objetivos')).toBeNull();
    expect(dialogo.queryByText('Beneficios')).toBeNull();
    expect(dialogo.getByText('Sin detalle')).toBeTruthy();
  });

  it('cierra los diálogos de a uno y libera el desplazamiento al navegar', async () => {
    renderizarEn(
      <Routes>
        <Route path="/servicios" element={<Servicios />} />
        <Route path="/iniciar-sesion" element={<p>Pantalla de ingreso</p>} />
      </Routes>,
      '/servicios',
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Ver detalle de Control nutricional' }));
    await userEvent.click(screen.getByRole('link', { name: 'Reservar este servicio' }));
    expect(screen.getAllByRole('dialog')).toHaveLength(2);

    await userEvent.keyboard('{Escape}');
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(document.body.style.overflow).toBe('hidden');

    await userEvent.click(screen.getByRole('link', { name: 'Reservar este servicio' }));
    await userEvent.click(screen.getByRole('link', { name: 'Iniciar sesión' }));
    expect(screen.getByText('Pantalla de ingreso')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });

  it('muestra el perfil con experiencia y las prestaciones activas que ofrece', async () => {
    renderizarEn(<Nutricionistas />);
    await userEvent.click(await screen.findByRole('button', { name: 'Ver perfil de Ana Ficticia' }));
    const dialogo = within(screen.getByRole('dialog', { name: 'Ana Ficticia' }));

    expect(dialogo.getByText('Experiencia ficticia')).toBeTruthy();
    expect(dialogo.getByText('Presentación ficticia')).toBeTruthy();
    expect(await dialogo.findByText(/Control nutricional · 30 min/)).toBeTruthy();
    expect(dialogo.queryByText(/Servicio antiguo/)).toBeNull();
    expect(dialogo.getByRole('img', { name: 'Nutricionista Ana Ficticia' })).toBeTruthy();
  });

  it('guarda el detalle de un servicio separando las listas por línea', async () => {
    guardarSesionDePrueba('ADMINISTRADOR');
    clinicoApi.actualizarServicio.mockResolvedValue({});
    renderizarEn(<Administracion />, '/administracion?seccion=servicios');
    await userEvent.click((await screen.findAllByRole('button', { name: 'Editar' }))[0]);

    await userEvent.type(screen.getByLabelText(/Beneficios/), '{Enter}  Segundo beneficio  {Enter}');
    await userEvent.clear(screen.getByLabelText('Objetivos'));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(clinicoApi.actualizarServicio).toHaveBeenCalledWith('s1', expect.objectContaining({
      objetivos: '', beneficios: ['Beneficio ficticio', 'Segundo beneficio'], incluye: ['Material de apoyo'],
    }));
  });

  it('no guarda un servicio con más beneficios de los permitidos', async () => {
    guardarSesionDePrueba('ADMINISTRADOR');
    renderizarEn(<Administracion />, '/administracion?seccion=servicios');
    await userEvent.click((await screen.findAllByRole('button', { name: 'Editar' }))[0]);

    await userEvent.type(screen.getByLabelText(/Beneficios/), '{Enter}b{Enter}c{Enter}d{Enter}e{Enter}f{Enter}g');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(screen.getByText('Ingresa como máximo 6 líneas')).toBeTruthy();
    expect(clinicoApi.actualizarServicio).not.toHaveBeenCalled();
  });

  it('edita un nutricionista sin perder sus prestaciones', async () => {
    guardarSesionDePrueba('ADMINISTRADOR');
    clinicoApi.actualizarNutricionista.mockResolvedValue({});
    renderizarEn(<Administracion />, '/administracion?seccion=nutricionistas');
    await userEvent.click(await screen.findByRole('button', { name: 'Editar a Ana Ficticia' }));

    const experiencia = screen.getByLabelText('Experiencia');
    await userEvent.clear(experiencia);
    await userEvent.type(experiencia, 'Experiencia actualizada');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(clinicoApi.actualizarNutricionista).toHaveBeenCalledWith('n1', {
      nombreCompleto: 'Ana Ficticia', titulo: 'Nutricionista', especialidades: ['Deportiva'], serviciosIds: ['s1', 's9'],
      biografia: 'Presentación ficticia', experiencia: 'Experiencia actualizada', fotoUrl: 'img/ana.png',
    });
  });

  it('rechaza una fotografía que no sea una ruta de imagen', async () => {
    guardarSesionDePrueba('ADMINISTRADOR');
    renderizarEn(<Administracion />, '/administracion?seccion=nutricionistas');
    await userEvent.click(await screen.findByRole('button', { name: 'Editar a Ana Ficticia' }));

    const foto = screen.getByLabelText(/Fotografía/);
    await userEvent.clear(foto);
    await userEvent.type(foto, 'javascript:alert(1)');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(screen.getByText(/Usa una ruta que comience con img/)).toBeTruthy();
    expect(clinicoApi.actualizarNutricionista).not.toHaveBeenCalled();
  });

  it('conserva la experiencia cuando el profesional edita su propio perfil', async () => {
    guardarSesionDePrueba('NUTRICIONISTA');
    clinicoApi.consultarMiPerfilNutricionista.mockResolvedValue(PROFESIONAL);
    clinicoApi.actualizarMiPerfilNutricionista.mockResolvedValue({});
    renderizarEn(<Perfil />);

    await userEvent.click(await screen.findByRole('button', { name: 'Guardar perfil' }));

    expect(clinicoApi.actualizarMiPerfilNutricionista).toHaveBeenCalledWith(expect.objectContaining({
      experiencia: 'Experiencia ficticia', serviciosIds: ['s1', 's9'], fotoUrl: 'img/ana.png',
    }));
  });
});
