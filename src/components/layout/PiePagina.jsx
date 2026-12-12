import { Link } from 'react-router-dom';

export default function PiePagina() {
  return (
    <footer className="pie-pagina bg-dark text-white">
      <div className="mx-auto w-full max-w-[64rem] px-4 py-6 sm:px-6 sm:py-8">
        <div className="row g-4 mb-4">
          <div className="col-12 col-md-3 columna-pie-pagina">
            <h4 className="h5 fw-bold text-success mb-3">Enlaces rápidos</h4>
            <ul className="list-unstyled small d-flex flex-column gap-2">
              <li><Link className="text-secondary" to="/nosotros">Conócenos</Link></li>
              <li><Link className="text-secondary" to="/blog">Blog</Link></li>
              <li><Link className="text-secondary" to="/nutricionistas">Nutricionistas</Link></li>
              <li><Link className="text-secondary" to="/contacto">Contacto</Link></li>
            </ul>
          </div>

          <div className="col-12 col-md-3 columna-pie-pagina">
            <h4 className="h5 fw-bold text-success mb-3">Clínica NutriVida</h4>
            <p className="text-secondary small">
              Especialistas en salud nutricional, planes personalizados y seguimiento
              clínico integral en Valparaíso.
            </p>
          </div>

          <div className="col-12 col-md-3 columna-pie-pagina">
            <h4 className="h5 fw-bold text-success mb-3">Horario de Atención</h4>
            <p className="text-secondary small mb-1">Lunes a Viernes: 07:30 - 19:30 hrs</p>
            <p className="text-secondary small mb-1">Sábados: 08:30 - 14:30 hrs</p>
            <p className="text-secondary small mb-0">Domingos y Festivos: Cerrado</p>
          </div>

          <div className="col-12 col-md-3 columna-pie-pagina">
            <h4 className="h5 fw-bold text-success mb-3">Contacto Directo</h4>
            <p className="text-secondary small mb-1">📍 Av. Brasil 2021, Valparaíso</p>
            <p className="text-secondary small mb-1">📞 +56 32 469 1113</p>
            <p className="text-secondary small mb-0">✉️ contacto@nutrivida.cl</p>
          </div>
        </div>

        <div className="border-top border-secondary pt-3 text-center inferior-pie-pagina">
          <p className="small text-muted mb-0">
            &copy; 2026 Clínica Nutricional NutriVida. Todos los derechos reservados. Desarrollado para DSY1104.
            <br />
            Proyecto académico con información de ejemplo. No ingreses datos personales reales.
          </p>
        </div>
      </div>
    </footer>
  );
}
