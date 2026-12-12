
import { useState } from 'react';
import { useConsulta } from '../hooks/useConsulta.js';
import BotonReservar from '../components/citas/BotonReservar.jsx';
import DetalleServicio, { ContenidoServicio } from '../components/servicios/DetalleServicio.jsx';
import { useAncho } from '../hooks/useAncho.js';
import { calcularDistribucion } from '../utils/distribucion.js';
import { Boton } from '../components/ui/Boton.jsx';
import { clinicoApi } from '../servicios/clinicoApi.js';
import { EstadoConsulta } from '../components/ui/EstadoConsulta.jsx';
import { SERVICIOS_REFERENCIALES } from '../datos/contenidoInstitucional.js';
import { formatearPrecio } from '../utils/formatos.js';

export default function Servicios() {
  const [busqueda, setBusqueda] = useState('');
  const [detalleAbierto, setDetalleAbierto] = useState(null);
  const [filtroActivo, setFiltroActivo] = useState('todos');
  const [medirContenedor, ancho] = useAncho();

  const { datos, cargando, error, recargar } = useConsulta(
    () => clinicoApi.listarServicios({ tamano: 50 })
  );

  const sinConexion = error?.codigo === 'SIN_CONEXION';

  const servicios = datos?.contenido ??
    (sinConexion ? SERVICIOS_REFERENCIALES : []);

  const categorias = [
    ...new Set(servicios.map((servicio) => servicio.categoria).filter(Boolean)),
  ];

  const serviciosFiltrados = servicios.filter((servicio) => {
    const textoBuscado = busqueda.toLowerCase().trim();
    const textoCompleto =
      `${servicio.nombre} ${servicio.descripcion}`.toLowerCase();

    const coincideBusqueda =
      textoBuscado === '' || textoCompleto.includes(textoBuscado);

    const coincideFiltro =
      filtroActivo === 'todos' || servicio.categoria === filtroActivo;

    return coincideBusqueda && coincideFiltro;
  });

  const { columnas, amplia } = calcularDistribucion(serviciosFiltrados.length, ancho);

  return (
    <section
      id="servicios"
      className="mx-auto w-full px-4 py-6 sm:px-6 sm:py-8"
    >
      <h2 className="text-center mb-4 fw-bold">
        Nuestros servicios
      </h2>

      {sinConexion && (
        <p role="status" className="alert alert-warning">
          Sin conexión con el servidor: se muestra información referencial.
        </p>
      )}

      <div className="row justify-content-center mb-4">
        <div className="col-12 col-md-8 col-lg-6">
          <div className="buscador-servicios">
            <label
              htmlFor="buscar-servicio"
              className="form-label fw-semibold"
            >
              Buscar servicio
            </label>
            <input
              type="text"
              id="buscar-servicio"
              className="form-control form-control-lg shadow-sm"
              placeholder="Ej: nutrición deportiva"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="filtros-servicios d-flex justify-content-center flex-wrap gap-2 mb-5">
        {['todos', ...categorias].map((categoria) => (
          <button
            key={categoria}
            type="button"
            data-filtro={categoria}
            className={`btn px-3 py-2 rounded-pill fw-semibold shadow-sm ${
              filtroActivo === categoria
                ? 'btn-success text-white'
                : 'btn-outline-success bg-white'
            }`}
            onClick={() => setFiltroActivo(categoria)}
          >
            {categoria === 'todos' ? 'Todos' : categoria}
          </button>
        ))}
      </div>

      <EstadoConsulta
        cargando={cargando}
        error={sinConexion ? null : error}
        onReintentar={recargar}
        vacio={serviciosFiltrados.length === 0}
        mensajeVacio="No se encontraron servicios que coincidan con la búsqueda."
      >
        <div ref={medirContenedor}>
          <div className={`rejilla-catalogo ${serviciosFiltrados.length === 1 ? 'rejilla-unica' : ''}`} style={{ '--columnas': columnas }}>
          {serviciosFiltrados.map((servicio) => (
            <div key={servicio.id} className="d-flex align-items-stretch">
              <article className={`card tarjeta-servicio w-100 shadow-sm border-0 rounded-4 p-4 text-center ${amplia ? 'ficha-amplia' : ''}`}>
                <div className="card-body d-flex flex-column p-0">
                  {servicio.categoria && (
                    <p className="etiqueta-categoria align-self-center">{servicio.categoria}</p>
                  )}

                  <h3 className="card-title h4 text-success fw-bold mb-3">
                    {servicio.nombre}
                  </h3>

                  <p className="card-text text-secondary mb-3">
                    {servicio.descripcion}
                  </p>

                  {servicio.duracionMinutos && (
                    <dl className={`cifras-servicio ${amplia ? '' : 'mt-auto'}`}>
                      <div>
                        <dt>Duración</dt>
                        <dd>{servicio.duracionMinutos} min</dd>
                      </div>
                      <div>
                        <dt>Precio</dt>
                        <dd>{formatearPrecio(servicio.precioReferencial)}</dd>
                      </div>
                    </dl>
                  )}

                  {amplia && !sinConexion && (
                    <div className="secciones-ficha">
                      <ContenidoServicio servicio={servicio} Encabezado="h4" />
                    </div>
                  )}

                  <div className="acciones-ficha mt-auto">
                    {!sinConexion && !amplia && (
                      <Boton variante="suave" onClick={() => setDetalleAbierto(servicio)}
                        aria-label={`Ver detalle de ${servicio.nombre}`}>
                        Ver detalle
                      </Boton>
                    )}

                    {!sinConexion && (
                      <BotonReservar destino={`/mis-citas/nueva?servicioId=${servicio.id}`} />
                    )}
                  </div>
                </div>
              </article>
            </div>
          ))}
          </div>
        </div>
      </EstadoConsulta>

      {detalleAbierto && (
        <DetalleServicio servicio={detalleAbierto} onCerrar={() => setDetalleAbierto(null)} />
      )}
    </section>
  );
}
