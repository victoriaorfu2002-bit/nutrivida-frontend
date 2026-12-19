import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import Agenda from '../src/paginas/Agenda.jsx';
import MisCitas from '../src/paginas/MisCitas.jsx';
import SolicitarCita from '../src/paginas/SolicitarCita.jsx';
import { agendaApi } from '../src/servicios/agendaApi.js';
import { clinicoApi } from '../src/servicios/clinicoApi.js';
import { ErrorApi } from '../src/servicios/clienteApi.js';
import { guardarSesionDePrueba, renderizarEn } from './ayudas.jsx';

vi.mock('../src/servicios/agendaApi.js', () => ({
  agendaApi: {
    listarCitas: vi.fn(), cancelarCita: vi.fn(), pagarCita: vi.fn(), reprogramarCita: vi.fn(), confirmarCita: vi.fn(),
    rechazarCita: vi.fn(), registrarAtencionRealizada: vi.fn(), registrarInasistencia: vi.fn(),
    consultarDisponibilidad: vi.fn(), solicitarCita: vi.fn(), obtenerRecordatorios: vi.fn(),
    listarPagosDeCita: vi.fn(),
  },
}));
vi.mock('../src/servicios/clinicoApi.js', () => ({
  clinicoApi: { listarServicios: vi.fn(), listarNutricionistas: vi.fn(), consultarNutricionista: vi.fn() },
}));

const CITA = {
  id: 'c1', pacienteId: 'p1', nombrePaciente: 'Pedro Ficticio', nutricionistaId: 'n1', nombreNutricionista: 'Ana Ficticia',
  servicioId: 's1', nombreServicio: 'Control nutricional', duracionMinutos: 30, precioReferencial: 25000,
  inicio: '2026-11-03T12:00:00Z', fin: '2026-11-03T12:30:00Z', motivoConsulta: 'Control de peso', estado: 'SOLICITADA', pagada: false,
};

describe('Mis citas del paciente', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    guardarSesionDePrueba('PACIENTE');
    agendaApi.obtenerRecordatorios.mockResolvedValue([]);
  });

  it('lista las citas con su estado y precio', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [CITA], totalPaginas: 1 });
    renderizarEn(<MisCitas />);

    expect(await screen.findByText('Control nutricional')).toBeTruthy();
    expect(screen.getByText('Solicitada')).toBeTruthy();
    expect(screen.getByText(/Ana Ficticia/)).toBeTruthy();
  });

  it('muestra un mensaje cuando el paciente no tiene citas', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [], totalPaginas: 0 });
    renderizarEn(<MisCitas />);

    expect(await screen.findByText('Aún no tienes citas. ¡Solicita la primera!')).toBeTruthy();
  });

  it('solicita confirmación en un modal antes de cancelar y recarga el listado', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [CITA], totalPaginas: 1 });
    agendaApi.cancelarCita.mockResolvedValue({});
    renderizarEn(<MisCitas />);

    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar cita' }));
    const dialogo = screen.getByRole('dialog', { name: 'Confirmar cancelación de cita' });
    expect(agendaApi.cancelarCita).not.toHaveBeenCalled();

    await userEvent.click(within(dialogo).getByRole('button', { name: 'Mantener cita' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(agendaApi.cancelarCita).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar cita' }));
    const dialogoConfirmar = screen.getByRole('dialog', { name: 'Confirmar cancelación de cita' });
    await userEvent.click(within(dialogoConfirmar).getByRole('button', { name: 'Sí, cancelar cita' }));

    expect(agendaApi.cancelarCita).toHaveBeenCalledWith('c1', 'Cancelada por el paciente');
    expect(await screen.findByText('Cita cancelada')).toBeTruthy();
    expect(agendaApi.listarCitas).toHaveBeenCalledTimes(2);
  });

  it('permite reintentar un pago rechazado y muestra el comprobante al aprobarse', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [CITA], totalPaginas: 1 });
    agendaApi.listarPagosDeCita.mockResolvedValue([]);
    agendaApi.pagarCita
      .mockResolvedValueOnce({ id: 'pay1', estado: 'RECHAZADO_SIMULADO', monto: 25000 })
      .mockResolvedValueOnce({
        id: 'pay2', estado: 'APROBADO_SIMULADO', monto: 25000,
        comprobante: { numero: 'NV-20261204-ABC123', emitidoEn: '2026-12-04T10:00:00Z', glosa: 'PAGO FICTICIO' },
      });
    renderizarEn(<MisCitas />);

    await userEvent.click(await screen.findByRole('button', { name: 'Pagar (simulado)' }));
    await userEvent.click(screen.getByRole('button', { name: 'Simular pago rechazado' }));

    expect(await screen.findByText(/El pago simulado fue rechazado/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar pago' }));

    expect(agendaApi.pagarCita).toHaveBeenNthCalledWith(1, 'c1', 'TARJETA_SIMULADA', true);
    expect(agendaApi.pagarCita).toHaveBeenNthCalledWith(2, 'c1', 'TARJETA_SIMULADA', false);
    expect(await screen.findByText('NV-20261204-ABC123')).toBeTruthy();
    expect(screen.getByText('Comprobante de Pago Simulado')).toBeTruthy();
    expect(agendaApi.solicitarCita).not.toHaveBeenCalled();
  });

  it('muestra el banner con las citas del paciente dentro de 48 horas', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [], totalPaginas: 0 });
    agendaApi.obtenerRecordatorios.mockResolvedValue([CITA]);
    renderizarEn(<MisCitas />);

    expect(await screen.findByRole('heading', { name: 'Recordatorio: tienes próximas atenciones' })).toBeTruthy();
    expect(screen.getByText(/Control nutricional · Ana Ficticia/)).toBeTruthy();
  });

  it('recupera y presenta comprobantes anteriores desde el historial de la cita', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [{ ...CITA, pagada: true }], totalPaginas: 1 });
    agendaApi.listarPagosDeCita.mockResolvedValue([{
      id: 'pay-antiguo', estado: 'APROBADO_SIMULADO', monto: 25000,
      comprobante: { numero: 'NV-ANTERIOR', emitidoEn: '2026-11-01T10:00:00Z', glosa: 'PAGO FICTICIO' },
    }]);
    renderizarEn(<MisCitas />);

    await userEvent.click(await screen.findByRole('button', { name: 'Ver pagos y comprobantes' }));

    expect(await screen.findByText('NV-ANTERIOR')).toBeTruthy();
    expect(agendaApi.listarPagosDeCita).toHaveBeenCalledWith('c1');
  });

  it('muestra el error del backend cuando una acción es rechazada', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [CITA], totalPaginas: 1 });
    agendaApi.cancelarCita.mockRejectedValue(new ErrorApi(409, 'CONFLICTO_DE_NEGOCIO', 'Solo es posible cancelar con al menos 2 horas de anticipación'));
    renderizarEn(<MisCitas />);

    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar cita' }));
    const dialogo = screen.getByRole('dialog', { name: 'Confirmar cancelación de cita' });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Sí, cancelar cita' }));

    expect(await screen.findByText(/al menos 2 horas de anticipación/)).toBeTruthy();
  });

  it('no ofrece acciones sobre citas ya finalizadas', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [{ ...CITA, estado: 'REALIZADA' }], totalPaginas: 1 });
    renderizarEn(<MisCitas />);

    expect(await screen.findByText('Realizada')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Cancelar cita' })).toBeNull();
  });
});

describe('Solicitud de cita', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    guardarSesionDePrueba('PACIENTE');
    clinicoApi.listarServicios.mockResolvedValue({
      contenido: [{ id: 's1', nombre: 'Control nutricional', duracionMinutos: 30, precioReferencial: 25000 }],
    });
    clinicoApi.listarNutricionistas.mockResolvedValue({ contenido: [{ id: 'n1', nombreCompleto: 'Ana Ficticia' }] });
    clinicoApi.consultarNutricionista.mockResolvedValue({ id: 'n1', nombreCompleto: 'Ana Ficticia', activo: true });
    agendaApi.consultarDisponibilidad.mockResolvedValue([
      { fecha: '2026-11-03', horarios: [{ inicio: '2026-11-03T12:00:00Z', fin: '2026-11-03T12:30:00Z' }] },
    ]);
  });

  it('guía el flujo servicio, profesional, horario y motivo hasta la vista de confirmación y envío', async () => {
    agendaApi.solicitarCita.mockResolvedValue({ id: 'c9' });
    renderizarEn(
      <Routes>
        <Route path="/mis-citas/nueva" element={<SolicitarCita />} />
        <Route path="/mis-citas" element={<p>Listado de mis citas</p>} />
      </Routes>,
      '/mis-citas/nueva',
    );

    await userEvent.selectOptions(await screen.findByLabelText('Servicio'), 's1');
    await userEvent.selectOptions(await screen.findByLabelText('Nutricionista'), 'n1');
    const horarios = await screen.findByRole('list', { name: 'Horarios disponibles' });
    await userEvent.click(within(horarios).getAllByRole('button')[0]);
    await userEvent.type(screen.getByLabelText('Motivo'), 'Control de peso mensual');
    await userEvent.click(screen.getByRole('button', { name: 'Revisar reserva' }));

    expect(screen.getByRole('heading', { name: 'Confirmación de reserva' })).toBeTruthy();
    expect(screen.getByText('Control nutricional')).toBeTruthy();
    expect(screen.getByText('Ana Ficticia')).toBeTruthy();
    expect(screen.getByText('Control de peso mensual')).toBeTruthy();
    expect(agendaApi.solicitarCita).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar y enviar solicitud' }));

    expect(await screen.findByText('Listado de mis citas')).toBeTruthy();
    expect(agendaApi.solicitarCita).toHaveBeenCalledWith({
      nutricionistaId: 'n1', servicioId: 's1', inicio: '2026-11-03T12:00:00Z', motivoConsulta: 'Control de peso mensual',
    });
  });

  it('exige un motivo antes de pasar a la confirmación y permite volver a editar', async () => {
    renderizarEn(<SolicitarCita />, '/mis-citas/nueva?servicioId=s1&nutricionistaId=n1');

    const horarios = await screen.findByRole('list', { name: 'Horarios disponibles' });
    await userEvent.click(within(horarios).getAllByRole('button')[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Revisar reserva' }));

    expect(screen.getByText(/Describe brevemente el motivo/)).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Confirmación de reserva' })).toBeNull();
    expect(agendaApi.solicitarCita).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText('Motivo'), 'Evaluación nutricional');
    await userEvent.click(screen.getByRole('button', { name: 'Revisar reserva' }));
    expect(screen.getByRole('heading', { name: 'Confirmación de reserva' })).toBeTruthy();

    await userEvent.click(screen.getByRole('button', { name: 'Volver a editar' }));
    expect(screen.getByLabelText('Motivo').value).toBe('Evaluación nutricional');
  });

  it('muestra el conflicto cuando el horario fue tomado por otra persona', async () => {
    agendaApi.solicitarCita.mockRejectedValue(new ErrorApi(409, 'CONFLICTO_DE_NEGOCIO', 'El horario seleccionado ya no está disponible'));
    renderizarEn(<SolicitarCita />, '/mis-citas/nueva?servicioId=s1&nutricionistaId=n1');

    const horarios = await screen.findByRole('list', { name: 'Horarios disponibles' });
    await userEvent.click(within(horarios).getAllByRole('button')[0]);
    await userEvent.type(screen.getByLabelText('Motivo'), 'Control mensual');
    await userEvent.click(screen.getByRole('button', { name: 'Revisar reserva' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar y enviar solicitud' }));

    expect(await screen.findByText('El horario seleccionado ya no está disponible')).toBeTruthy();
  });
});

describe('Agenda del nutricionista', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    guardarSesionDePrueba('NUTRICIONISTA');
    agendaApi.obtenerRecordatorios.mockResolvedValue([]);
  });

  it('confirma una cita solicitada', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [CITA] });
    agendaApi.confirmarCita.mockResolvedValue({});
    renderizarEn(<Agenda />);

    await userEvent.click(await screen.findByRole('button', { name: 'Confirmar' }));

    expect(agendaApi.confirmarCita).toHaveBeenCalledWith('c1');
    expect(await screen.findByText('Cita confirmada')).toBeTruthy();
  });

  it('muestra los recordatorios próximos con el nombre del paciente', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [], totalPaginas: 0 });
    agendaApi.obtenerRecordatorios.mockResolvedValue([CITA]);
    renderizarEn(<Agenda />);

    expect(await screen.findByText(/Control nutricional · Pedro Ficticio/)).toBeTruthy();
  });

  it('exige un motivo para rechazar una cita', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [CITA] });
    agendaApi.rechazarCita.mockResolvedValue({});
    renderizarEn(<Agenda />);

    await userEvent.click(await screen.findByRole('button', { name: 'Rechazar' }));
    expect(screen.getByRole('button', { name: 'Confirmar rechazo' }).disabled).toBe(true);
    await userEvent.type(screen.getByLabelText('Motivo del rechazo'), 'Agenda completa');
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar rechazo' }));

    expect(agendaApi.rechazarCita).toHaveBeenCalledWith('c1', 'Agenda completa');
  });

  it('reprograma una cita desde el perfil profesional con nueva fecha y motivo', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [{ ...CITA, estado: 'CONFIRMADA' }] });
    agendaApi.reprogramarCita.mockResolvedValue({});
    renderizarEn(<Agenda />);

    await userEvent.click(await screen.findByRole('button', { name: 'Reprogramar' }));
    const confirmar = screen.getByRole('button', { name: 'Confirmar reprogramación' });
    expect(confirmar.disabled).toBe(true);
    await userEvent.type(screen.getByLabelText('Nueva fecha y hora'), '2026-11-10T10:30');
    await userEvent.type(screen.getByLabelText('Motivo de la reprogramación'), 'Cambio de turno');
    await userEvent.click(confirmar);

    expect(agendaApi.reprogramarCita).toHaveBeenCalledWith('c1', new Date('2026-11-10T10:30').toISOString(), 'Cambio de turno');
    expect(await screen.findByText('Cita reprogramada')).toBeTruthy();
  });

  it('no ofrece reprogramar una cita ya cancelada', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [{ ...CITA, estado: 'CANCELADA' }] });
    renderizarEn(<Agenda />);

    await screen.findByText('Pedro Ficticio');

    expect(screen.queryByRole('button', { name: 'Reprogramar' })).toBeNull();
  });

  it('registra la atención realizada de una cita confirmada', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [{ ...CITA, estado: 'CONFIRMADA' }] });
    agendaApi.registrarAtencionRealizada.mockResolvedValue({});
    renderizarEn(<Agenda />);

    await userEvent.click(await screen.findByRole('button', { name: 'Atención realizada' }));

    expect(agendaApi.registrarAtencionRealizada).toHaveBeenCalledWith('c1');
    expect((await screen.findByRole('link', { name: 'Ver ficha clínica' })).getAttribute('href')).toBe('/pacientes/p1/ficha-clinica');
  });

  it('pide confirmación en un modal antes de cancelar una cita confirmada en la agenda', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [{ ...CITA, estado: 'CONFIRMADA' }] });
    agendaApi.cancelarCita.mockResolvedValue({});
    renderizarEn(<Agenda />);

    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }));
    const dialogo = screen.getByRole('dialog', { name: 'Confirmar cancelación de cita' });
    expect(agendaApi.cancelarCita).not.toHaveBeenCalled();

    await userEvent.type(within(dialogo).getByLabelText('Motivo de la cancelación (opcional)'), 'Emergencia médica');
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Sí, cancelar cita' }));

    expect(agendaApi.cancelarCita).toHaveBeenCalledWith('c1', 'Emergencia médica');
    expect(await screen.findByText('Cita cancelada')).toBeTruthy();
  });

  it('permite filtrar citas por fecha y días previos en la agenda', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [] });
    renderizarEn(<Agenda />);

    await screen.findByLabelText('Desde');
    await userEvent.type(screen.getByLabelText('Desde'), '2026-11-01');
    await userEvent.type(screen.getByLabelText('Hasta'), '2026-11-05');

    expect(agendaApi.listarCitas).toHaveBeenLastCalledWith(expect.objectContaining({
      estado: 'SOLICITADA',
      tamano: 50,
      desde: expect.any(String),
      hasta: expect.any(String),
    }));

    await userEvent.click(screen.getByRole('button', { name: 'Limpiar fechas' }));
    expect(screen.getByLabelText('Desde').value).toBe('');
    expect(screen.getByLabelText('Hasta').value).toBe('');
  });

  it('muestra aviso cuando el rango de fechas en la agenda es inválido', async () => {
    agendaApi.listarCitas.mockResolvedValue({ contenido: [] });
    renderizarEn(<Agenda />);

    await screen.findByLabelText('Desde');
    await userEvent.type(screen.getByLabelText('Desde'), '2026-11-10');
    await userEvent.type(screen.getByLabelText('Hasta'), '2026-11-05');

    expect(screen.getByText('La fecha inicial no puede ser posterior a la fecha final.')).toBeTruthy();
  });
});
