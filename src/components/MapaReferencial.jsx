
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const UBICACION_CLINICA = {
    latitud: -33.044541,
    longitud: -71.615485,
    direccion: 'Av. Brasil 2021, Valparaíso',
};

export default function MapaReferencial() {
    const contenedorMapa = useRef(null);
    const mapaRef = useRef(null);
    const marcadorUsuarioRef = useRef(null);
    const rutaRef = useRef(null);
    const [estadoUbicacion, setEstadoUbicacion] = useState('');
    const [distanciaKm, setDistanciaKm] = useState(null);
    const [coordenadasUsuario, setCoordenadasUsuario] = useState(null);

    useEffect(() => {
        if (!contenedorMapa.current) return;

        const coordenadas = [
            UBICACION_CLINICA.latitud,
            UBICACION_CLINICA.longitud,
        ];

        const mapa = L.map(contenedorMapa.current).setView(coordenadas, 16);
        mapaRef.current = mapa;

        L.tileLayer(
            'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
            {
                maxZoom: 19,
                referrerPolicy: 'strict-origin-when-cross-origin',
                attribution:
                    '&copy; OpenStreetMap contributors, Humanitarian OpenStreetMap Team, OpenStreetMap France',
            }
        ).addTo(mapa);


        const iconoClinica = L.divIcon({
            className: 'icono-pin-clinica',
            html: '<div class="pin-clinica"><span>🏥</span></div>',
            iconSize: [36, 36],
            iconAnchor: [18, 36],
            popupAnchor: [0, -34],
        });

        L.marker(coordenadas, { icon: iconoClinica })
            .addTo(mapa)
            .bindPopup(`
        <strong>Clínica NutriVida</strong>
        <p>${UBICACION_CLINICA.direccion}</p>
        <small>Ubicación referencial del proyecto académico.</small>
      `);

        return () => {
            mapa.remove();
            mapaRef.current = null;
        };
    }, []);

    const solicitarIndicaciones = () => {
        if (!navigator.geolocation) {
            setEstadoUbicacion('Este navegador no permite consultar la ubicación. Puedes abrir las indicaciones en el mapa.');
            return;
        }

        setEstadoUbicacion('Solicitando acceso a tu ubicación…');
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                const origen = [coords.latitude, coords.longitude];
                const destino = [UBICACION_CLINICA.latitud, UBICACION_CLINICA.longitud];
                const radioTierraKm = 6371;
                const latitud1 = origen[0] * Math.PI / 180;
                const latitud2 = destino[0] * Math.PI / 180;
                const diferenciaLatitud = (destino[0] - origen[0]) * Math.PI / 180;
                const diferenciaLongitud = (destino[1] - origen[1]) * Math.PI / 180;
                const termino = Math.sin(diferenciaLatitud / 2) ** 2
                    + Math.cos(latitud1) * Math.cos(latitud2) * Math.sin(diferenciaLongitud / 2) ** 2;
                const distancia = radioTierraKm * 2 * Math.atan2(Math.sqrt(termino), Math.sqrt(1 - termino));

                marcadorUsuarioRef.current?.remove();
                rutaRef.current?.remove();
                const mapa = mapaRef.current;
                if (mapa) {
                    marcadorUsuarioRef.current = L.marker(origen)
                        .addTo(mapa)
                        .bindPopup('Tu ubicación aproximada');
                    rutaRef.current = L.polyline([origen, destino], {
                        color: '#198754',
                        weight: 5,
                        opacity: 0.8,
                        dashArray: '8 8',
                    }).addTo(mapa);
                    mapa.fitBounds(rutaRef.current.getBounds(), { padding: [24, 24] });
                }

                setCoordenadasUsuario(origen);
                setDistanciaKm(distancia);
                setEstadoUbicacion('Ubicación encontrada. La distancia indicada es aproximada en línea recta.');
            },
            (error) => {
                const mensaje = error.code === 1
                    ? 'No se concedió permiso para acceder a tu ubicación. Puedes habilitarlo en el navegador o abrir las indicaciones externas.'
                    : error.code === 2
                        ? 'No fue posible determinar tu ubicación. Inténtalo nuevamente o abre las indicaciones externas.'
                        : 'La solicitud de ubicación expiró. Inténtalo nuevamente o abre las indicaciones externas.';
                setEstadoUbicacion(mensaje);
            },
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
        );
    };

    const enlaceIndicaciones = coordenadasUsuario
        ? `https://www.google.com/maps/dir/?api=1&origin=${coordenadasUsuario[0]},${coordenadasUsuario[1]}&destination=${UBICACION_CLINICA.latitud},${UBICACION_CLINICA.longitud}`
        : `https://www.google.com/maps/dir/?api=1&destination=${UBICACION_CLINICA.latitud},${UBICACION_CLINICA.longitud}`;

    return (
        <section
            id="ubicacion"
            className="ubicacion-contacto"
            aria-labelledby="titulo-ubicacion"
        >
            <div className="ubicacion-contacto-info">
                <h2 id="titulo-ubicacion">¿Dónde estamos?</h2>
                <p>{UBICACION_CLINICA.direccion}</p>
                <p className="ubicacion-contacto-aviso">
                    Ubicación utilizada para la demostración académica.
                </p>
                <div className="d-flex flex-wrap gap-2">
                    <button type="button" className="btn btn-success" onClick={solicitarIndicaciones}>
                        Cómo llegar desde mi ubicación
                    </button>
                    <a className="btn btn-outline-success" href={enlaceIndicaciones} target="_blank" rel="noreferrer">
                        Abrir indicaciones paso a paso
                    </a>
                </div>
                {distanciaKm !== null && <p className="mt-2 mb-0">Distancia aproximada: {distanciaKm.toFixed(1)} km.</p>}
                <p className="mt-2 mb-0" role="status" aria-live="polite">{estadoUbicacion}</p>
            </div>

            <div
                ref={contenedorMapa}
                className="mapa-interactivo"
                role="region"
                aria-label="Mapa de ubicación de Clínica NutriVida"
            />
        </section>
    );
}
