import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MapaReferencial from '../src/components/MapaReferencial.jsx';
import { renderizarEn } from './ayudas.jsx';

const mapa = vi.hoisted(() => ({
  setView: vi.fn(),
  remove: vi.fn(),
  fitBounds: vi.fn(),
}));
const marcador = vi.hoisted(() => ({
  addTo: vi.fn(),
  bindPopup: vi.fn(),
  remove: vi.fn(),
}));
const ruta = vi.hoisted(() => ({
  addTo: vi.fn(),
  getBounds: vi.fn(() => ({})),
  remove: vi.fn(),
}));

vi.mock('leaflet', () => ({
  default: {
    map: vi.fn(() => mapa),
    tileLayer: vi.fn(() => ({ addTo: vi.fn() })),
    divIcon: vi.fn(() => ({})),
    marker: vi.fn(() => marcador),
    polyline: vi.fn(() => ruta),
  },
}));

describe('Mapa referencial', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mapa.setView.mockReturnValue(mapa);
    marcador.addTo.mockReturnValue(marcador);
    marcador.bindPopup.mockReturnValue(marcador);
    ruta.addTo.mockReturnValue(ruta);
  });

  it('traza la ruta y abre indicaciones desde la ubicación del usuario', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((exito) => exito({ coords: { latitude: -33.05, longitude: -71.62 } })),
      },
    });
    renderizarEn(<MapaReferencial />);

    await userEvent.click(screen.getByRole('button', { name: 'Cómo llegar desde mi ubicación' }));

    expect(screen.getByText(/Distancia aproximada:/)).toBeTruthy();
    expect(mapa.fitBounds).toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Abrir indicaciones paso a paso' }).getAttribute('href'))
      .toContain('origin=-33.05,-71.62');
  });

  it('explica cómo continuar si el usuario deniega el permiso de ubicación', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((_exito, error) => error({ code: 1 })),
      },
    });
    renderizarEn(<MapaReferencial />);

    await userEvent.click(screen.getByRole('button', { name: 'Cómo llegar desde mi ubicación' }));

    expect(screen.getByText(/No se concedió permiso/)).toBeTruthy();
  });
});
