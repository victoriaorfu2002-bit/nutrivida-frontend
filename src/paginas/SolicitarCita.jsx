import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import SelectorHorario from '../components/citas/SelectorHorario.jsx';
import Contenedor from '../components/layout/Contenedor.jsx';
import FotografiaProfesional from '../components/nutricionistas/FotografiaProfesional.jsx';
import PerfilProfesional from '../components/nutricionistas/PerfilProfesional.jsx';
import { Boton } from '../components/ui/Boton.jsx';
import { CampoAreaTexto, CampoSeleccion } from '../components/ui/Campo.jsx';
import { EstadoConsulta, Mensaje } from '../components/ui/EstadoConsulta.jsx';
import { Tarjeta } from '../components/ui/Tarjeta.jsx';
import { useConsulta } from '../hooks/useConsulta.js';
import { agendaApi } from '../servicios/agendaApi.js';
import { clinicoApi } from '../servicios/clinicoApi.js';
import { describirError } from '../servicios/clienteApi.js';
import { formatearFechaHora, formatearPrecio } from '../utils/formatos.js';
import { consultarTodasLasPaginas } from '../utils/paginacion.js';

function etiquetaOpcionProfesional(candidato) {
  const especialidad = candidato.especialidades?.[0];
  return especialidad ? `${candidato.nombreCompleto} — ${especialidad}` : candidato.nombreCompleto;
}

function ResumenProfesionalReserva({ profesional, onVerPerfil }) {
  if (!profesional) {
    return null;
  }
  const especialidades = profesional.especialidades?.join(', ');
  const detalle = profesional.experiencia || profesional.biografia;
  if (!profesional.titulo && !especialidades && !detalle) {
    return null;
  }

  return (
    <div className="ficha-profesional-reserva">
      <div className="ficha-profesional-reserva-info">
        <FotografiaProfesional profesional={profesional} tamano={56} />
        <div>
          {profesional.titulo && <p className="mb-1 text-sm font-semibold">{profesional.titulo}</p>}
          {especialidades && <p className="mb-1 text-sm text-exito">{especialidades}</p>}
          {detalle && <p className="mb-0 text-sm text-gray-600">{detalle}</p>}
        </div>
      </div>
      <Boton variante="contorno" onClick={() => onVerPerfil(profesional)}>Ver perfil</Boton>
    </div>
  );
}

export default function SolicitarCita() {
  const [parametros] = useSearchParams();
  const navegar = useNavigate();
  const nutricionistaIdInicial = parametros.get('nutricionistaId') ?? '';
  const [servicioId, setServicioId] = useState(parametros.get('servicioId') ?? '');
  const [nutricionistaId, setNutricionistaId] = useState(nutricionistaIdInicial);
  const [profesionalFijado, setProfesionalFijado] = useState(Boolean(nutricionistaIdInicial));
  const [profesionalElegido, setProfesionalElegido] = useState(null);
  const [inicio, setInicio] = useState('');
  const [motivo, setMotivo] = useState('');
  const [errorMotivo, setErrorMotivo] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [perfilAbierto, setPerfilAbierto] = useState(null);
  const [errorEnvio, setErrorEnvio] = useState('');
  const [enviando, setEnviando] = useState(false);

  const servicios = useConsulta(() => consultarTodasLasPaginas(clinicoApi.listarServicios));
  const profesionalInicial = useConsulta(
    () => (nutricionistaIdInicial ? clinicoApi.consultarNutricionista(nutricionistaIdInicial) : Promise.resolve(null)),
    { nutricionistaIdInicial },
  );
  const profesionalesDelServicio = useConsulta(
    () => (servicioId ? consultarTodasLasPaginas(clinicoApi.listarNutricionistas, { servicioId }) : Promise.resolve([])),
    { servicioId },
  );

  const servicio = servicios.datos?.find((candidato) => candidato.id === servicioId);
  const listaDelServicio = profesionalesDelServicio.datos ?? [];
  const profesionalEnServicio = listaDelServicio.some((candidato) => candidato.id === nutricionistaId);

  const preseleccionValida = Boolean(profesionalInicial.datos) && profesionalInicial.datos.activo !== false;
  const preseleccionInvalida = profesionalFijado && !profesionalInicial.cargando && !preseleccionValida;
  const fijadoVigente = profesionalFijado && preseleccionValida;
  const servicioIncompatible = fijadoVigente && Boolean(servicioId) && !profesionalesDelServicio.cargando
    && !profesionalesDelServicio.error && !profesionalEnServicio;

  const nutricionistaParaReserva = servicioId && profesionalEnServicio && !preseleccionInvalida ? nutricionistaId : '';
  const profesionalActual = fijadoVigente
    ? profesionalInicial.datos
    : listaDelServicio.find((candidato) => candidato.id === nutricionistaId)
      ?? (profesionalElegido?.id === nutricionistaId ? profesionalElegido : null);
  const nombreProfesional = profesionalActual?.nombreCompleto;

  const seleccionarServicio = (evento) => {
    setServicioId(evento.target.value);
    setInicio('');
    setConfirmando(false);
  };

  const seleccionarProfesional = (evento) => {
    const elegido = listaDelServicio.find((candidato) => candidato.id === evento.target.value);
    setNutricionistaId(evento.target.value);
    setProfesionalElegido(elegido ?? null);
    setProfesionalFijado(false);
    setInicio('');
    setConfirmando(false);
  };

  const cambiarProfesional = () => {
    setProfesionalElegido(profesionalInicial.datos ?? null);
    setProfesionalFijado(false);
    setInicio('');
    setConfirmando(false);
  };

  const elegirOtroServicio = () => {
    setServicioId('');
    setInicio('');
    setConfirmando(false);
  };

  const revisarReserva = (evento) => {
    evento.preventDefault();
    if (motivo.trim().length < 5) {
      setErrorMotivo('Describe brevemente el motivo de tu consulta (mínimo 5 caracteres)');
      return;
    }
    setErrorMotivo('');
    setErrorEnvio('');
    setConfirmando(true);
  };

  const confirmarYEnviar = async () => {
    setEnviando(true);
    setErrorEnvio('');
    try {
      await agendaApi.solicitarCita({
        nutricionistaId: nutricionistaParaReserva, servicioId, inicio, motivoConsulta: motivo.trim(),
      });
      navegar('/mis-citas', { state: { mensaje: 'Solicitud enviada. Recibirás la confirmación del profesional.' } });
    } catch (falla) {
      setErrorEnvio(describirError(falla));
      setEnviando(false);
    }
  };

  if (confirmando) {
    return (
      <Contenedor titulo="Confirmación de reserva"
        descripcion="Revisa los datos seleccionados antes de enviar tu solicitud de cita.">
        <div className="max-w-2xl">
          <Mensaje>{errorEnvio}</Mensaje>
          <Tarjeta titulo="Resumen de tu reserva">
            <dl className="resumen-confirmacion">
              <div>
                <dt>Servicio</dt>
                <dd>
                  <strong>{servicio?.nombre}</strong>
                  {servicio && (
                    <span className="resumen-reserva-detalle">
                      {servicio.duracionMinutos} min · {formatearPrecio(servicio.precioReferencial)}
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt>Nutricionista</dt>
                <dd>{nombreProfesional}</dd>
              </div>
              <div>
                <dt>Fecha y hora</dt>
                <dd>{formatearFechaHora(inicio)}</dd>
              </div>
              <div>
                <dt>Motivo de la consulta</dt>
                <dd>{motivo.trim()}</dd>
              </div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-3">
              <Boton variante="contorno" disabled={enviando}
                onClick={() => { setConfirmando(false); setErrorEnvio(''); }}>
                Volver a editar
              </Boton>
              <Boton disabled={enviando} onClick={confirmarYEnviar}>
                {enviando ? 'Enviando…' : 'Confirmar y enviar solicitud'}
              </Boton>
            </div>
          </Tarjeta>
        </div>
      </Contenedor>
    );
  }

  return (
    <Contenedor titulo="Solicitar una cita"
      descripcion="Selecciona el servicio, el profesional, la fecha y el horario. Luego podrás revisar tu resumen antes de confirmar.">
      <div className="max-w-2xl">
        <Mensaje>{errorEnvio}</Mensaje>
        {preseleccionInvalida && (
          <Mensaje>El profesional seleccionado no está disponible. Elige un servicio y un profesional.</Mensaje>
        )}
        <form onSubmit={revisarReserva} noValidate className="space-y-4">
          <Tarjeta titulo="1. Servicio">
            <EstadoConsulta cargando={servicios.cargando} error={servicios.error} onReintentar={servicios.recargar}>
              <CampoSeleccion etiqueta="Servicio" id="servicio" marcador="Selecciona un servicio" value={servicioId}
                onChange={seleccionarServicio}
                opciones={(servicios.datos ?? []).map((candidato) => ({ valor: candidato.id, etiqueta: candidato.nombre }))} />
            </EstadoConsulta>
          </Tarjeta>

          {profesionalFijado && !preseleccionInvalida && (
            <Tarjeta titulo="2. Nutricionista">
              <EstadoConsulta cargando={profesionalInicial.cargando} error={profesionalInicial.error}
                onReintentar={profesionalInicial.recargar}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="mb-0 font-semibold">{nombreProfesional}</p>
                  <Boton variante="contorno" onClick={cambiarProfesional}>Cambiar profesional</Boton>
                </div>
                <ResumenProfesionalReserva profesional={profesionalInicial.datos} onVerPerfil={setPerfilAbierto} />
                {servicioId && profesionalesDelServicio.cargando && (
                  <p role="status" className="mt-3 text-sm text-gray-500">Verificando disponibilidad del servicio…</p>
                )}
                {servicioId && profesionalesDelServicio.error && (
                  <div className="mt-3">
                    <Mensaje>{profesionalesDelServicio.error.mensaje}</Mensaje>
                    <Boton variante="contorno" onClick={profesionalesDelServicio.recargar}>Reintentar</Boton>
                  </div>
                )}
                {servicioIncompatible && (
                  <div className="mt-3">
                    <Mensaje>
                      {nombreProfesional} no ofrece «{servicio?.nombre ?? 'el servicio seleccionado'}». Elige otro servicio o cambia de profesional.
                    </Mensaje>
                    <div className="flex flex-wrap gap-2">
                      <Boton variante="contorno" onClick={elegirOtroServicio}>Elegir otro servicio</Boton>
                      <Boton variante="contorno" onClick={cambiarProfesional}>Cambiar profesional</Boton>
                    </div>
                  </div>
                )}
              </EstadoConsulta>
            </Tarjeta>
          )}

          {(!profesionalFijado || preseleccionInvalida) && servicioId && (
            <Tarjeta titulo="2. Nutricionista">
              <EstadoConsulta cargando={profesionalesDelServicio.cargando} error={profesionalesDelServicio.error}
                onReintentar={profesionalesDelServicio.recargar}
                vacio={listaDelServicio.length === 0} mensajeVacio="No hay profesionales disponibles para este servicio.">
                <CampoSeleccion etiqueta="Nutricionista" id="nutricionista" marcador="Selecciona un profesional"
                  value={profesionalEnServicio ? nutricionistaId : ''} onChange={seleccionarProfesional}
                  opciones={listaDelServicio.map((candidato) => ({ valor: candidato.id, etiqueta: etiquetaOpcionProfesional(candidato) }))} />
                {profesionalEnServicio && (
                  <ResumenProfesionalReserva profesional={profesionalActual} onVerPerfil={setPerfilAbierto} />
                )}
              </EstadoConsulta>
            </Tarjeta>
          )}

          {servicioId && nutricionistaParaReserva && (
            <Tarjeta titulo="3. Fecha y hora">
              <SelectorHorario key={`${nutricionistaParaReserva}-${servicioId}`} nutricionistaId={nutricionistaParaReserva}
                servicioId={servicioId} seleccionado={inicio} onSeleccionar={setInicio} />
            </Tarjeta>
          )}

          {inicio && nutricionistaParaReserva && (
            <Tarjeta titulo="4. Motivo de la consulta">
              <CampoAreaTexto etiqueta="Motivo" id="motivo" maxLength="500" value={motivo} error={errorMotivo}
                onChange={(evento) => setMotivo(evento.target.value)} />
              <Boton type="submit">Revisar reserva</Boton>
            </Tarjeta>
          )}
        </form>
      </div>
      {perfilAbierto && (
        <PerfilProfesional profesional={perfilAbierto} mostrarReserva={false} onCerrar={() => setPerfilAbierto(null)} />
      )}
    </Contenedor>
  );
}
