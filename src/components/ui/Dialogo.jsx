import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

const ENFOCABLES = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';
const dialogosAbiertos = [];

export default function Dialogo({ titulo, onCerrar, amplio = false, children }) {
  const dialogo = useRef(null);
  const cerrar = useRef(onCerrar);
  const idTitulo = useId();

  useEffect(() => {
    cerrar.current = onCerrar;
  }, [onCerrar]);

  useEffect(() => {
    const contenedor = dialogo.current;
    const elementoPrevio = document.activeElement;
    dialogosAbiertos.push(contenedor);
    document.body.style.overflow = 'hidden';
    contenedor.querySelector(ENFOCABLES)?.focus();

    const manejarTecla = (evento) => {
      if (dialogosAbiertos.at(-1) !== contenedor) {
        return;
      }
      if (evento.key === 'Escape') {
        cerrar.current();
        return;
      }
      if (evento.key !== 'Tab') {
        return;
      }
      const elementos = [...contenedor.querySelectorAll(ENFOCABLES)];
      const primero = elementos[0];
      const ultimo = elementos[elementos.length - 1];
      const fuera = !contenedor.contains(document.activeElement);
      if (evento.shiftKey && (fuera || document.activeElement === primero)) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && (fuera || document.activeElement === ultimo)) {
        evento.preventDefault();
        primero.focus();
      }
    };

    document.addEventListener('keydown', manejarTecla);
    return () => {
      document.removeEventListener('keydown', manejarTecla);
      dialogosAbiertos.splice(dialogosAbiertos.indexOf(contenedor), 1);
      document.body.style.overflow = dialogosAbiertos.length ? 'hidden' : '';
      elementoPrevio?.focus?.();
    };
  }, []);

  const cerrarDesdeFondo = (evento) => {
    if (evento.target === evento.currentTarget) {
      onCerrar();
    }
  };

  return createPortal(
    <div className="fondo-dialogo" role="presentation" onMouseDown={cerrarDesdeFondo}>
      <div ref={dialogo} className={`dialogo ${amplio ? 'dialogo-amplio' : ''}`} role="dialog" aria-modal="true"
        aria-labelledby={idTitulo}>
        <h2 id={idTitulo} className="h4 fw-bold text-exito mb-3">{titulo}</h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}
