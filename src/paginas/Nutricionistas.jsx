
import { useState } from 'react';
import FotografiaProfesional from '../components/nutricionistas/FotografiaProfesional.jsx';
import PerfilProfesional, { ContenidoPerfil } from '../components/nutricionistas/PerfilProfesional.jsx';
import { useAncho } from '../hooks/useAncho.js';
import { calcularDistribucion } from '../utils/distribucion.js';
import { Boton } from '../components/ui/Boton.jsx';
import { useConsulta } from '../hooks/useConsulta.js';
import { clinicoApi } from '../servicios/clinicoApi.js';
import BotonReservar from '../components/citas/BotonReservar.jsx';
import { EstadoConsulta } from '../components/ui/EstadoConsulta.jsx';
import { NUTRICIONISTAS_REFERENCIALES } from '../datos/contenidoInstitucional.js';

const horariosReferenciales = {
  'Carolina Fuentes M.': 'Lunes, Miércoles y Viernes',
  'Rodrigo Sepúlveda A.': 'Martes, Jueves y Sábados',
  'Daniela Morales C.': 'Lunes a Viernes',
  'Felipe Araya R.': 'Martes a Viernes',
};

export default function Nutricionistas() {
  const [perfilAbierto, setPerfilAbierto] = useState(null);
  const { datos, cargando, error, recargar } = useConsulta(
    () => clinicoApi.listarNutricionistas({ tamano: 50 })
  );

  const sinConexion = error?.codigo === 'SIN_CONEXION';
  const [medirContenedor, ancho] = useAncho();

  const profesionales = datos?.contenido ??
    (sinConexion ? NUTRICIONISTAS_REFERENCIALES : []);

  const { columnas, amplia } = calcularDistribucion(profesionales.length, ancho);
  const catalogo = useConsulta(
    () => (amplia && !sinConexion ? clinicoApi.listarServicios({ tamano: 50 }) : Promise.resolve(null)),
    { amplia, sinConexion },
  );

  return (
    <section
      id="nutricionistas"
      className="mx-auto w-full px-4 py-6 sm:px-6 sm:py-8"
    >
      <h2 className="text-center mb-5 fw-bold">
        Nuestros nutricionistas
      </h2>

      {sinConexion && (
        <p role="status" className="alert alert-warning">
          Sin conexión con el servidor: se muestra información referencial.
        </p>
      )}

      <EstadoConsulta
        cargando={cargando}
        error={sinConexion ? null : error}
        onReintentar={recargar}
        vacio={profesionales.length === 0}
        mensajeVacio="Aún no hay nutricionistas disponibles."
      >
        <div ref={medirContenedor}>
          <ul className={`rejilla-catalogo list-unstyled ${profesionales.length === 1 ? 'rejilla-unica' : ''}`} style={{ '--columnas': columnas }}>
          {profesionales.map((profesional) => (
            <li key={profesional.id} className="d-flex">
              <article className={`card tarjeta-nutricionista w-100 shadow-sm border-0 rounded-4 text-center p-3 d-flex flex-column align-items-center ${amplia ? 'ficha-amplia' : ''}`}>
                <div className="cabecera-profesional">
                  <FotografiaProfesional profesional={profesional} tamano={amplia ? 160 : 130} />
                  <div>
                    <h3 className="h5 fw-bold mb-2">
                      {profesional.nombreCompleto}
                    </h3>
                    {profesional.titulo && (
                      <p className="text-secondary small mb-1">{profesional.titulo}</p>
                    )}
                    <p className="text-success small fw-semibold mb-2">
                      {profesional.especialidades?.join(', ') ??
                        'Especialidad no informada'}
                    </p>
                  </div>
                </div>

                <div className="card-body p-2 d-flex flex-column w-100">
                  {sinConexion &&
                    horariosReferenciales[profesional.nombreCompleto] && (
                      <p className="text-muted small mt-2">
                        {horariosReferenciales[profesional.nombreCompleto]}
                      </p>
                    )}

                  {amplia && !sinConexion && (
                    <div className="secciones-ficha">
                      <ContenidoPerfil profesional={profesional} catalogo={catalogo} Encabezado="h4" />
                    </div>
                  )}

                  {!amplia && profesional.experiencia && (
                    <p className="small text-secondary resumen-experiencia">{profesional.experiencia}</p>
                  )}

                  <div className="acciones-ficha mt-auto">
                    {!sinConexion && !amplia && (
                      <Boton variante="suave" onClick={() => setPerfilAbierto(profesional)}
                        aria-label={`Ver perfil de ${profesional.nombreCompleto}`}>
                        Ver perfil
                      </Boton>
                    )}

                    {!sinConexion && (
                      <BotonReservar destino={`/mis-citas/nueva?nutricionistaId=${profesional.id}`} />
                    )}
                  </div>
                </div>
              </article>
            </li>
          ))}
          </ul>
        </div>
      </EstadoConsulta>

      {perfilAbierto && (
        <PerfilProfesional profesional={perfilAbierto} onCerrar={() => setPerfilAbierto(null)} />
      )}
    </section>
  );
}
