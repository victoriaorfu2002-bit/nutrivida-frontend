export default function FotografiaProfesional({ profesional, tamano = 130 }) {
  const medidas = { width: `${tamano}px`, height: `${tamano}px` };

  if (!profesional.fotoUrl) {
    return (
      <span
        aria-hidden="true"
        className="rounded-circle bg-success text-white d-flex align-items-center justify-content-center shadow-sm my-3 fs-1 fw-bold flex-shrink-0"
        style={medidas}
      >
        {profesional.nombreCompleto?.charAt(0) ?? '?'}
      </span>
    );
  }

  const imagen = /^https?:\/\//.test(profesional.fotoUrl)
    ? profesional.fotoUrl
    : `/${profesional.fotoUrl.replace(/^\/+/, '')}`;

  return (
    <img
      src={imagen}
      alt={`Nutricionista ${profesional.nombreCompleto}`}
      className="rounded-circle shadow-sm my-3 flex-shrink-0"
      style={{ ...medidas, objectFit: 'cover' }}
    />
  );
}
