import BotonReservar from '../components/citas/BotonReservar.jsx';
import { Link } from 'react-router-dom';
import { NUTRICIONISTAS_REFERENCIALES } from '../datos/contenidoInstitucional.js';
import { EnlaceBoton } from '../components/ui/Boton.jsx';

const valores = [
  ['Atención centrada en la persona', 'Acompañamos metas y necesidades individuales con respeto y escucha activa.'],
  ['Evidencia y responsabilidad', 'Promovemos orientación nutricional responsable, clara y basada en evidencia.'],
  ['Inclusión y bienestar', 'Reconocemos la diversidad de experiencias, culturas y contextos de cada paciente.'],
];

export default function Nosotros() {
  return (
    <section className="mx-auto w-full max-w-[64rem] px-4 py-6 sm:px-6 sm:py-8" aria-labelledby="titulo-nosotros">
      <header className="mb-5 text-center">
        <h1 id="titulo-nosotros" className="fw-bold">Conócenos</h1>
        <p className="lead">Clínica NutriVida: acompañamiento nutricional cercano e integral en Valparaíso.</p>
      </header>

      <div className="row g-4 mb-5">
        <section className="col-12 col-md-6" aria-labelledby="historia-nosotros">
          <h2 id="historia-nosotros" className="h3">Nuestra historia</h2>
          <p>NutriVida nace como un espacio de atención nutricional para acercar la educación alimentaria y el seguimiento clínico a las personas y sus familias. Nuestro equipo trabaja para que cada proceso considere la realidad, las preferencias y los objetivos de quien consulta.</p>
        </section>
        <section className="col-12 col-md-6" aria-labelledby="mision-nosotros">
          <h2 id="mision-nosotros" className="h3">Nuestra misión</h2>
          <p>Entregar atención nutricional profesional, personalizada y respetuosa, promoviendo hábitos sostenibles y una relación saludable con la alimentación.</p>
          <h2 className="h3 mt-4">Nuestra visión</h2>
          <p>Ser un referente local de acompañamiento nutricional integral y accesible, comprometido con el bienestar de la comunidad.</p>
        </section>
      </div>

      <section className="mb-5" aria-labelledby="valores-nosotros">
        <h2 id="valores-nosotros" className="h3 text-center mb-4">Nuestros valores</h2>
        <div className="row g-3">
          {valores.map(([titulo, descripcion]) => (
            <div className="col-12 col-md-4" key={titulo}>
              <article className="card h-100 border-0 shadow-sm p-3">
                <h3 className="h5">{titulo}</h3>
                <p className="mb-0 text-secondary">{descripcion}</p>
              </article>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="equipo-nosotros">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h2 id="equipo-nosotros" className="h3 mb-0">Nuestro equipo</h2>
          <div className="d-flex flex-wrap gap-3">
            <Link to="/nutricionistas">Ver catálogo de especialistas</Link>
            <BotonReservar destino="/mis-citas/nueva" etiqueta="Reservar una hora" comoEnlace />
          </div>
        </div>
        <ul className="row g-3 list-unstyled">
          {NUTRICIONISTAS_REFERENCIALES.map((profesional) => (
            <li className="col-12 col-sm-6 col-lg-3" key={profesional.id}>
              <article className="card h-100 border-0 shadow-sm text-center p-3">
                <img src={`/${profesional.fotoUrl.replace(/^\/+/, '')}`} alt={`Nutricionista ${profesional.nombreCompleto}`}
                  className="rounded-circle mx-auto mb-3" width="112" height="112" loading="lazy"
                  style={{ objectFit: 'cover' }} />
                <h3 className="h6 fw-bold">{profesional.nombreCompleto}</h3>
                <p className="small text-secondary">{profesional.especialidades.join(', ')}</p>
                <EnlaceBoton variante="contorno" to="/nutricionistas" className="mt-auto">Consultar y reservar</EnlaceBoton>
              </article>
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
