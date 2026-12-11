import { useState } from 'react';
import { ARTICULOS_BLOG, VIDEO_BLOG } from '../datos/articulosBlog.js';

export default function Blog() {
  const [articuloAbierto, setArticuloAbierto] = useState(null);

  return (
    <section className="mx-auto w-full max-w-[64rem] px-4 py-6 sm:px-6 sm:py-8" aria-labelledby="titulo-blog">
      <header className="mb-6 text-center">
        <h1 id="titulo-blog" className="fw-bold">Blog NutriVida</h1>
        <p className="text-secondary">Información práctica para acompañar hábitos de alimentación saludables.</p>
      </header>

      <div className="row g-4">
        {ARTICULOS_BLOG.map((articulo) => {
          const expandido = articuloAbierto === articulo.id;
          return (
            <div className="col-12 col-md-6" key={articulo.id}>
              <article className="card h-100 border-0 shadow-sm">
                <img className="card-img-top" src={articulo.imagen} alt={articulo.textoAlternativo}
                  width="640" height="360" loading="lazy" />
                <div className="card-body d-flex flex-column">
                  <p className="small fw-semibold text-success mb-2">{articulo.categoria}</p>
                  <h2 className="h4">{articulo.titulo}</h2>
                  <p className="text-secondary">{articulo.resumen}</p>
                  <p className="small text-muted">
                    {articulo.autor} · {new Date(`${articulo.fecha}T12:00:00`).toLocaleDateString('es-CL')}
                    {' · '}{articulo.tiempoLectura} min de lectura
                  </p>
                  <div className="mb-3" id={`contenido-${articulo.id}`} hidden={!expandido}>
                    {articulo.contenido.map((parrafo) => <p key={parrafo}>{parrafo}</p>)}
                  </div>
                  <button type="button" className="btn btn-outline-success mt-auto align-self-start"
                    aria-expanded={expandido} aria-controls={`contenido-${articulo.id}`}
                    onClick={() => setArticuloAbierto(expandido ? null : articulo.id)}>
                    {expandido ? 'Cerrar artículo' : 'Leer artículo completo'}
                  </button>
                </div>
              </article>
            </div>
          );
        })}
      </div>

      <section className="mt-5" aria-labelledby="titulo-video">
        <h2 id="titulo-video" className="h3">Aprende también en video</h2>
        <p>{VIDEO_BLOG.descripcion}</p>
        <div className="aspect-video overflow-hidden rounded-3 bg-light" style={{ aspectRatio: '16 / 9' }}>
          <iframe
            src={VIDEO_BLOG.url}
            title={VIDEO_BLOG.titulo}
            className="h-100 w-100 border-0"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
        <aside className="mt-3 d-flex align-items-center gap-3 rounded-3 bg-light p-3">
          <img src="/img/blog-alimentacion-equilibrada.svg" alt="" width="96" height="54" loading="lazy" />
          <p className="small text-muted mb-0">
            Si el video no está disponible, revisa las recomendaciones de{' '}
            <a href="https://www.who.int/news-room/fact-sheets/detail/healthy-diet"
              target="_blank" rel="noreferrer">alimentación saludable de la Organización Mundial de la Salud</a>.
          </p>
        </aside>
      </section>
    </section>
  );
}
