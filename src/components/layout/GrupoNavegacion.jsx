import { useId, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { esEnlaceActivo, esGrupoActivo } from '../../utils/navegacion.js';

export default function GrupoNavegacion({ etiqueta, enlaces, abierto, onAlternar, onCerrar, onNavegar }) {
  const boton = useRef(null);
  const idSubmenu = useId();
  const ubicacion = useLocation();

  const manejarTecla = (evento) => {
    if (evento.key === 'Escape' && abierto) {
      evento.stopPropagation();
      onCerrar();
      boton.current.focus();
    }
  };

  const cerrarAlSalir = (evento) => {
    if (abierto && evento.relatedTarget && !evento.currentTarget.contains(evento.relatedTarget)) {
      onCerrar();
    }
  };

  return (
    <li className="grupo-navegacion" onKeyDown={manejarTecla} onBlur={cerrarAlSalir}>
      <button ref={boton} type="button" aria-expanded={abierto} aria-controls={idSubmenu} onClick={onAlternar}
        className={`boton-grupo ${esGrupoActivo(enlaces, ubicacion) ? 'activo' : ''}`}>
        {etiqueta}
        <span aria-hidden="true" className="indicador-grupo" />
      </button>
      <ul id={idSubmenu} className="submenu" hidden={!abierto}>
        {enlaces.map((enlace) => (
          <li key={enlace.ruta}>
            <Link to={enlace.ruta} onClick={onNavegar}
              aria-current={esEnlaceActivo(enlace.ruta, ubicacion) ? 'page' : undefined}>
              {enlace.etiqueta}
            </Link>
          </li>
        ))}
      </ul>
    </li>
  );
}
