import { useSearchParams } from 'react-router-dom';
import Contenedor from '../components/layout/Contenedor.jsx';
import AsignacionNutricionistas from './administracion/AsignacionNutricionistas.jsx';
import Auditoria from './administracion/Auditoria.jsx';
import GestionNutricionistas from './administracion/GestionNutricionistas.jsx';
import GestionPagos from './administracion/GestionPagos.jsx';
import GestionServicios from './administracion/GestionServicios.jsx';
import GestionSolicitudes from './administracion/GestionSolicitudes.jsx';
import GestionUsuarios from './administracion/GestionUsuarios.jsx';
import { SECCIONES_ADMINISTRACION, claveValida } from '../utils/navegacion.js';

const COMPONENTES = {
  usuarios: GestionUsuarios,
  nutricionistas: GestionNutricionistas,
  asignaciones: AsignacionNutricionistas,
  servicios: GestionServicios,
  pagos: GestionPagos,
  solicitudes: GestionSolicitudes,
  auditoria: Auditoria,
};

export default function Administracion() {
  const [parametros, setParametros] = useSearchParams();
  const seccionActiva = claveValida(SECCIONES_ADMINISTRACION, parametros.get('seccion'));
  const Seccion = COMPONENTES[seccionActiva];

  return (
    <Contenedor titulo="Administración" descripcion="Gestión de cuentas, profesionales, prestaciones y solicitudes.">
      <div role="tablist" className="mb-5 flex flex-wrap gap-2">
        {SECCIONES_ADMINISTRACION.map((seccion) => (
          <button key={seccion.clave} type="button" role="tab" aria-selected={seccionActiva === seccion.clave}
            onClick={() => setParametros({ seccion: seccion.clave }, { replace: true })}
            className={`pestana-seccion rounded-lg px-4 py-2 font-semibold ${seccionActiva === seccion.clave ? 'bg-exito text-white' : 'bg-white text-exito'}`}>
            {seccion.etiqueta}
          </button>
        ))}
      </div>
      <Seccion />
    </Contenedor>
  );
}
