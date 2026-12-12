
import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import GrupoNavegacion from './GrupoNavegacion.jsx';
import { useAutenticacion } from '../../hooks/useAutenticacion.js';
import { ETIQUETAS_ROL } from '../../utils/formatos.js';
import { NAVEGACION_POR_ROL, NAVEGACION_VISITANTE } from '../../utils/navegacion.js';

const claseEnlace = ({ isActive }) => {
  const activo = isActive ? 'border-bottom border-2 pb-1' : '';
  return `text-white text-decoration-none fw-semibold ${activo}`;
};

export default function Encabezado() {
  const [abierto, setAbierto] = useState(false);
  const [grupo, setGrupo] = useState({ etiqueta: null, ubicacion: null });
  const ubicacion = useLocation();
  const { usuario, autenticado, cerrarSesion } = useAutenticacion();
  const navegar = useNavigate();

  const grupoAbierto = grupo.ubicacion === ubicacion.key ? grupo.etiqueta : null;

  const cerrarGrupo = useCallback(() => setGrupo({ etiqueta: null, ubicacion: null }), []);

  const cerrarMenu = () => {
    setAbierto(false);
    cerrarGrupo();
  };

  useEffect(() => {
    if (!grupoAbierto) {
      return undefined;
    }
    const cerrarSiEsExterno = (evento) => {
      if (!evento.target.closest?.('.grupo-navegacion')) {
        cerrarGrupo();
      }
    };
    const cerrarConEscape = (evento) => {
      if (evento.key === 'Escape') {
        cerrarGrupo();
      }
    };
    document.addEventListener('pointerdown', cerrarSiEsExterno);
    document.addEventListener('keydown', cerrarConEscape);
    return () => {
      document.removeEventListener('pointerdown', cerrarSiEsExterno);
      document.removeEventListener('keydown', cerrarConEscape);
    };
  }, [grupoAbierto, cerrarGrupo]);

  const elementos = (usuario && NAVEGACION_POR_ROL[usuario.rol]) || NAVEGACION_VISITANTE;

  const salir = async () => {
    cerrarMenu();
    await cerrarSesion();
    navegar('/');
  };

  return (
    <header className="encabezado-principal sticky-top shadow-sm bg-success">
      <div className="mx-auto w-full max-w-[64rem] px-4 py-2 d-flex flex-wrap justify-content-between align-items-center">
        <Link
          to="/"
          className="logo d-flex align-items-center gap-2 text-white text-decoration-none"
          onClick={cerrarMenu}
        >
          <img
            src="/img/logo-nutrivida.png"
            alt="Logo de NutriVida"
            style={{ width: '45px', height: '45px', objectFit: 'contain' }}
          />
          <span className="fs-4 fw-bold">NutriVida</span>
        </Link>

        <button
          type="button"
          className="btn btn-outline-light d-lg-none d-flex flex-column justify-content-center align-items-center p-2"
          aria-expanded={abierto}
          aria-controls="menu-secciones"
          onClick={() => setAbierto(!abierto)}
        >
          <span className="visually-hidden">
            {abierto ? 'Cerrar menú' : 'Abrir menú'}
          </span>
          <span className="d-flex flex-column gap-1" aria-hidden="true">
            {[1, 2, 3].map((linea) => (
              <span
                key={linea}
                className="d-block"
                style={{
                  width: '20px',
                  height: '2px',
                  backgroundColor: 'currentColor',
                }}
              />
            ))}
          </span>
        </button>

        <nav
          id="menu-secciones"
          aria-label="Secciones"
          className={`navegacion-principal ${
            abierto ? 'd-block w-100 mt-3' : 'd-none d-lg-block'
          }`}
        >
          <ul className="d-flex flex-column flex-lg-row gap-2 gap-lg-3 list-unstyled mb-0 align-items-lg-center">
            {elementos.map((elemento) => (elemento.enlaces ? (
              <GrupoNavegacion
                key={elemento.etiqueta}
                etiqueta={elemento.etiqueta}
                enlaces={elemento.enlaces}
                abierto={grupoAbierto === elemento.etiqueta}
                onAlternar={() => setGrupo(grupoAbierto === elemento.etiqueta
                  ? { etiqueta: null, ubicacion: null }
                  : { etiqueta: elemento.etiqueta, ubicacion: ubicacion.key })}
                onCerrar={cerrarGrupo}
                onNavegar={cerrarMenu}
              />
            ) : (
              <li key={elemento.ruta}>
                <NavLink to={elemento.ruta} end={elemento.ruta === '/'} className={claseEnlace} onClick={cerrarMenu}>
                  {elemento.etiqueta}
                </NavLink>
              </li>
            )))}

            {autenticado && usuario ? (
              <>
                <li>
                  <span className="d-flex align-items-center gap-2">
                    <NavLink
                      to="/perfil"
                      className={claseEnlace}
                      onClick={cerrarMenu}
                    >
                      {usuario.nombreCompleto?.split(' ')[0] ?? 'Perfil'}
                    </NavLink>
                    <span className="insignia-rol">{ETIQUETAS_ROL[usuario.rol]}</span>
                  </span>
                </li>
                <li>
                  <button
                    type="button"
                    className="btn btn-outline-light btn-sm fw-semibold"
                    onClick={salir}
                  >
                    Cerrar sesión
                  </button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <NavLink
                    to="/iniciar-sesion"
                    className={claseEnlace}
                    onClick={cerrarMenu}
                  >
                    Iniciar sesión
                  </NavLink>
                </li>
                <li>
                  <Link
                    to="/registro"
                    className="btn btn-light btn-sm fw-semibold text-success"
                    onClick={cerrarMenu}
                  >
                    Registrarse
                  </Link>
                </li>
              </>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
}
