import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { GraficoBarras } from '../src/components/ui/GraficoBarras.jsx';
import { GraficoLineas } from '../src/components/ui/GraficoLineas.jsx';
import { convertirFechaAInstante, formatearPrecio } from '../src/utils/formatos.js';
import { interpretarComidas } from '../src/utils/planes.js';

describe('Gráficos y utilidades de presentación', () => {
  it('dibuja una barra proporcional por cada dato', () => {
    render(<GraficoBarras titulo="Citas por estado" datos={[
      { etiqueta: 'Confirmada', valor: 4 }, { etiqueta: 'Cancelada', valor: 2 },
    ]} />);

    expect(screen.getByLabelText('Citas por estado')).toBeTruthy();
    expect(screen.getByText('Confirmada')).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
  });

  it('muestra un mensaje cuando el gráfico de líneas no tiene puntos', () => {
    render(<GraficoLineas titulo="Peso" puntos={[]} />);

    expect(screen.getByText('Aún no hay mediciones registradas.')).toBeTruthy();
  });

  it('dibuja los puntos del gráfico de líneas con sus valores', () => {
    render(<GraficoLineas titulo="Evolución del peso" unidad=" kg" puntos={[
      { etiqueta: 'ene', valor: 80 }, { etiqueta: 'feb', valor: 78.5 },
    ]} />);

    expect(screen.getByRole('img', { name: 'Evolución del peso' })).toBeTruthy();
    expect(screen.getByText('80 kg')).toBeTruthy();
    expect(screen.getByText('78.5 kg')).toBeTruthy();
  });

  it('formatea precios en pesos chilenos', () => {
    expect(formatearPrecio(25000)).toContain('25.000');
  });

  it('convierte fechas de filtro en instantes ISO e incluye el día completo del límite superior', () => {
    expect(convertirFechaAInstante('')).toBeUndefined();
    const inicio = new Date(convertirFechaAInstante('2026-11-03'));
    const fin = new Date(convertirFechaAInstante('2026-11-03', true));
    expect(fin.getTime() - inicio.getTime()).toBeGreaterThanOrEqual(23 * 3600 * 1000);
  });

  it('interpreta el texto del editor de planes en comidas con alimentos', () => {
    const comidas = interpretarComidas('Desayuno | 08:00 | Avena, 40, g | Leche, 200, ml\nColación');

    expect(comidas).toEqual([
      { nombre: 'Desayuno', horario: '08:00', alimentos: [
        { alimento: 'Avena', cantidad: 40, unidad: 'g' }, { alimento: 'Leche', cantidad: 200, unidad: 'ml' }] },
      { nombre: 'Colación', horario: null, alimentos: [] },
    ]);
  });
});

describe('Gráfico de evolución con fechas', () => {
  const PUNTOS = [
    { fecha: '2025-12-10T15:00:00Z', valor: 80 },
    { fecha: '2026-01-07T15:00:00Z', valor: 79 },
    { fecha: '2026-01-21T15:00:00Z', valor: 79.1 },
    { fecha: '2026-03-04T15:00:00Z', valor: 80.2 },
  ];

  it('rotula los meses en español sin repetirlos y muestra el año al cambiar', () => {
    const { container } = render(<GraficoLineas titulo="Peso" unidad=" kg" puntos={PUNTOS} />);
    const meses = [...container.querySelectorAll('.grafico-mes')].map((marca) => marca.textContent);

    expect(meses).toEqual(['dic2025', 'ene2026', 'mar']);
    expect(container.querySelectorAll('.grafico-punto')).toHaveLength(4);
  });

  it('permite consultar cada medición y distingue la tendencia', () => {
    render(<GraficoLineas titulo="Peso" unidad=" kg" puntos={PUNTOS} />);
    const grafico = screen.getByRole('group', { name: /Peso/ });

    expect(screen.getByText('4 de marzo de 2026')).toBeTruthy();
    expect(screen.getByText(/Aumento de 1\.1 kg/)).toBeTruthy();

    fireEvent.keyDown(grafico, { key: 'ArrowLeft' });
    expect(screen.getByText('21 de enero de 2026')).toBeTruthy();
    expect(screen.getByText(/· Estable/)).toBeTruthy();

    fireEvent.keyDown(grafico, { key: 'ArrowLeft' });
    expect(screen.getByText(/Disminución de 1 kg/)).toBeTruthy();
  });

  it('reduce las etiquetas cuando hay muchos registros y conserva todos los puntos', () => {
    const muchos = Array.from({ length: 120 }, (_, indice) => ({
      fecha: new Date(Date.UTC(2026, 0, 1 + indice * 3, 15)).toISOString(), valor: 70 + (indice % 5),
    }));
    const { container } = render(<GraficoLineas titulo="Citas" puntos={muchos} mostrarTendencia={false} />);

    expect(container.querySelectorAll('.grafico-punto')).toHaveLength(120);
    expect(container.querySelectorAll('.grafico-mes').length).toBeLessThanOrEqual(10);
    expect(screen.queryByText('Estable')).toBeNull();
  });
});
