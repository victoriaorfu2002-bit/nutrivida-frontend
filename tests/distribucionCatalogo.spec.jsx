import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Servicios from '../src/paginas/Servicios.jsx';
import Nutricionistas from '../src/paginas/Nutricionistas.jsx';
import { clinicoApi } from '../src/servicios/clinicoApi.js';
import { calcularDistribucion } from '../src/utils/distribucion.js';
import { guardarSesionDePrueba, renderizarEn } from './ayudas.jsx';

vi.mock('../src/servicios/clinicoApi.js', () => ({
  clinicoApi: { listarServicios: vi.fn(), listarNutricionistas: vi.fn() },
}));

const servicio = (id, nombre) => ({
  id, nombre, descripcion: `Descripción de ${nombre}`, categoria: 'Control', duracionMinutos: 30, precioReferencial: 25000,
  objetivos: `Objetivo de ${nombre}`, publicoObjetivo: 'Personas adultas', beneficios: [`Beneficio de ${nombre}`], incluye: ['Mediciones'],
});

const fijarAncho = (ancho) => vi.stubGlobal('ResizeObserver', class {
  constructor(aviso) { this.aviso = aviso; }
  observe() { this.aviso([{ contentRect: { width: ancho } }]); }
  disconnect() {}
});

describe('Distribución del catálogo', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    clinicoApi.listarServicios.mockResolvedValue({ contenido: [servicio('s1', 'Control'), servicio('s2', 'Deporte')] });
    clinicoApi.listarNutricionistas.mockResolvedValue({
      contenido: [{ id: 'n1', nombreCompleto: 'Ana Ejemplo', titulo: 'Nutricionista', especialidades: ['Deportiva'], experiencia: 'Cinco años', biografia: 'Presentación', serviciosIds: ['s1'] }],
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('elige columnas y amplitud según el ancho y la cantidad', () => {
    expect(calcularDistribucion(1, 360)).toEqual({ columnas: 1, amplia: false });
    expect(calcularDistribucion(1, 1200)).toEqual({ columnas: 1, amplia: true });
    expect(calcularDistribucion(2, 736)).toEqual({ columnas: 1, amplia: true });
    expect(calcularDistribucion(4, 736)).toEqual({ columnas: 2, amplia: false });
    expect(calcularDistribucion(4, 1232)).toEqual({ columnas: 2, amplia: true });
    expect(calcularDistribucion(9, 1488)).toEqual({ columnas: 3, amplia: true });
    expect(calcularDistribucion(4, 328)).toEqual({ columnas: 1, amplia: false });
  });

  it('muestra toda la información sin botón de detalle cuando hay espacio', async () => {
    fijarAncho(1200);
    renderizarEn(<Servicios />);

    expect(await screen.findByText('Objetivo de Control')).toBeTruthy();
    expect(screen.getByText('Beneficio de Deporte')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Ver detalle/ })).toBeNull();
    expect(screen.getAllByRole('link', { name: 'Reservar' })).toHaveLength(2);
  });

  it('ofrece el detalle en una ventana cuando el espacio es reducido', async () => {
    fijarAncho(328);
    renderizarEn(<Servicios />);

    await userEvent.click(await screen.findByRole('button', { name: 'Ver detalle de Control' }));
    expect(screen.getByRole('dialog', { name: 'Control' })).toBeTruthy();
  });

  it('muestra el perfil completo cuando hay un solo profesional y espacio suficiente', async () => {
    fijarAncho(1200);
    renderizarEn(<Nutricionistas />);

    expect(await screen.findByText('Presentación')).toBeTruthy();
    expect(await screen.findByText(/Control · 30 min/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Ver perfil/ })).toBeNull();
  });

  it('no habilita la reserva para una cuenta de administración aunque la ficha sea amplia', async () => {
    fijarAncho(1200);
    guardarSesionDePrueba('ADMINISTRADOR');
    renderizarEn(<Servicios />);

    await screen.findByText('Objetivo de Control');
    expect(screen.queryByRole('link', { name: 'Reservar' })).toBeNull();
    expect(screen.getAllByText('La reserva en línea es para cuentas de paciente.')).toHaveLength(2);
  });
});
