import { useState } from 'react';
import { Boton } from '../../components/ui/Boton.jsx';
import { CampoAreaTexto, CampoSeleccion, CampoTexto } from '../../components/ui/Campo.jsx';
import { EstadoConsulta, Mensaje } from '../../components/ui/EstadoConsulta.jsx';
import { Insignia } from '../../components/ui/Insignia.jsx';
import { Tarjeta } from '../../components/ui/Tarjeta.jsx';
import { useConsulta } from '../../hooks/useConsulta.js';
import { autenticacionApi } from '../../servicios/autenticacionApi.js';
import { clinicoApi } from '../../servicios/clinicoApi.js';
import { describirError } from '../../servicios/clienteApi.js';

const PERFIL_VACIO = {
  usuarioId: '', nombreCompleto: '', titulo: 'Nutricionista', especialidades: '', experiencia: '', biografia: '', fotoUrl: '',
};

function valoresIniciales(nutricionista) {
  return {
    usuarioId: '',
    nombreCompleto: nutricionista.nombreCompleto,
    titulo: nutricionista.titulo ?? '',
    especialidades: nutricionista.especialidades.join(', '),
    experiencia: nutricionista.experiencia ?? '',
    biografia: nutricionista.biografia ?? '',
    fotoUrl: nutricionista.fotoUrl ?? '',
  };
}

function validarFotografia(ruta) {
  return ruta && !/^(https?:\/\/|\/?img\/)\S+$/.test(ruta)
    ? 'Usa una ruta que comience con img/ o una dirección http'
    : null;
}

function FormularioPerfil({ usuarios, servicios, editado, onGuardado, onCancelar }) {
  const [valores, setValores] = useState(editado ? valoresIniciales(editado) : PERFIL_VACIO);
  const [serviciosElegidos, setServiciosElegidos] = useState(editado?.serviciosIds ?? []);
  const [errorFoto, setErrorFoto] = useState(null);
  const [resultado, setResultado] = useState({ tipo: 'exito', texto: '' });

  const modificar = (evento) => setValores({ ...valores, [evento.target.id]: evento.target.value });
  const alternarServicio = (servicioId) => setServiciosElegidos(
    serviciosElegidos.includes(servicioId) ? serviciosElegidos.filter((id) => id !== servicioId) : [...serviciosElegidos, servicioId],
  );

  const guardar = async (evento) => {
    evento.preventDefault();
    const fotoUrl = valores.fotoUrl.trim();
    const problemaFoto = validarFotografia(fotoUrl);
    setErrorFoto(problemaFoto);
    if (problemaFoto) {
      return;
    }
    const descriptivos = { biografia: valores.biografia.trim(), experiencia: valores.experiencia.trim(), fotoUrl };
    const comunes = {
      nombreCompleto: valores.nombreCompleto,
      titulo: valores.titulo.trim(),
      especialidades: valores.especialidades.split(',').map((elemento) => elemento.trim()).filter(Boolean),
      serviciosIds: serviciosElegidos,
    };
    try {
      if (editado) {
        await clinicoApi.actualizarNutricionista(editado.id, { ...comunes, ...descriptivos });
      } else {
        await clinicoApi.crearNutricionista({
          usuarioId: valores.usuarioId,
          ...comunes,
          ...Object.fromEntries(Object.entries(descriptivos).filter(([, valor]) => valor)),
        });
        setValores(PERFIL_VACIO);
        setServiciosElegidos([]);
        setResultado({ tipo: 'exito', texto: 'Perfil de nutricionista creado' });
      }
      onGuardado();
    } catch (falla) {
      setResultado({ tipo: 'error', texto: describirError(falla) });
    }
  };

  return (
    <Tarjeta titulo={editado ? `Editar perfil de ${editado.nombreCompleto}` : 'Crear perfil de nutricionista'}>
      <Mensaje tipo={resultado.tipo}>{resultado.texto}</Mensaje>
      <form onSubmit={guardar}>
        {!editado && (
        <CampoSeleccion etiqueta="Usuario con rol Nutricionista" id="usuarioId" marcador="Selecciona un usuario" value={valores.usuarioId}
          onChange={modificar} opciones={usuarios.map((usuario) => ({ valor: usuario.id, etiqueta: `${usuario.nombreCompleto} (${usuario.correo})` }))} />
        )}
        <CampoTexto etiqueta="Nombre profesional" id="nombreCompleto" required value={valores.nombreCompleto} onChange={modificar} />
        <CampoTexto etiqueta="Título profesional" id="titulo" maxLength={120} value={valores.titulo} onChange={modificar} />
        <CampoTexto etiqueta="Especialidades (separadas por coma)" id="especialidades" required value={valores.especialidades} onChange={modificar} />
        <CampoAreaTexto etiqueta="Experiencia" id="experiencia" maxLength={600} value={valores.experiencia} onChange={modificar} />
        <CampoAreaTexto etiqueta="Descripción profesional" id="biografia" maxLength={1000} value={valores.biografia} onChange={modificar} />
        <CampoTexto etiqueta="Fotografía (ruta img/ o dirección http)" id="fotoUrl" maxLength={300} error={errorFoto}
          value={valores.fotoUrl} onChange={modificar} />
        <fieldset className="mb-4">
          <legend className="mb-1 text-sm font-semibold">Servicios que ofrece</legend>
          {servicios.map((servicio) => (
            <label key={servicio.id} className="mr-4 inline-flex items-center gap-1 text-sm">
              <input type="checkbox" checked={serviciosElegidos.includes(servicio.id)} onChange={() => alternarServicio(servicio.id)} />
              {servicio.nombre}
            </label>
          ))}
        </fieldset>
        <div className="flex gap-2">
          <Boton type="submit">{editado ? 'Guardar cambios' : 'Crear perfil'}</Boton>
          {editado && <Boton variante="suave" onClick={onCancelar}>Cancelar edición</Boton>}
        </div>
      </form>
    </Tarjeta>
  );
}

export default function GestionNutricionistas() {
  const profesionales = useConsulta(() => clinicoApi.listarNutricionistas({ soloActivos: false, tamano: 50 }));
  const usuarios = useConsulta(() => autenticacionApi.listarUsuarios({ rol: 'NUTRICIONISTA', activo: true, tamano: 100 }));
  const servicios = useConsulta(() => clinicoApi.listarServicios({ tamano: 50 }));
  const [error, setError] = useState('');
  const [editado, setEditado] = useState(null);

  const cambiarEstado = async (nutricionista) => {
    try {
      await clinicoApi.cambiarEstadoNutricionista(nutricionista.id, !nutricionista.activo);
      setError('');
      profesionales.recargar();
    } catch (falla) {
      setError(describirError(falla));
    }
  };

  return (
    <div className="space-y-5">
      <EstadoConsulta cargando={usuarios.cargando || servicios.cargando} error={usuarios.error || servicios.error}
        onReintentar={() => { usuarios.recargar(); servicios.recargar(); }}>
        <FormularioPerfil key={editado?.id ?? 'nuevo'} editado={editado} usuarios={usuarios.datos?.contenido ?? []}
          servicios={servicios.datos?.contenido ?? []} onCancelar={() => setEditado(null)}
          onGuardado={() => { setEditado(null); profesionales.recargar(); }} />
      </EstadoConsulta>
      <Tarjeta titulo="Nutricionistas">
        <Mensaje>{error}</Mensaje>
        <EstadoConsulta cargando={profesionales.cargando} error={profesionales.error} onReintentar={profesionales.recargar}
          vacio={profesionales.datos?.contenido.length === 0}>
          <ul className="divide-y divide-gray-100">
            {profesionales.datos?.contenido.map((nutricionista) => (
              <li key={nutricionista.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <p className="font-semibold">{nutricionista.nombreCompleto}</p>
                  <p className="text-sm text-gray-500">{nutricionista.especialidades.join(', ')}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Insignia tipo={nutricionista.activo ? 'positivo' : 'negativo'}>{nutricionista.activo ? 'Activo' : 'Inactivo'}</Insignia>
                  <Boton variante="suave" onClick={() => setEditado(nutricionista)}
                    aria-label={`Editar a ${nutricionista.nombreCompleto}`}>Editar</Boton>
                  <Boton variante={nutricionista.activo ? 'peligro' : 'contorno'} onClick={() => cambiarEstado(nutricionista)}>
                    {nutricionista.activo ? 'Desactivar' : 'Activar'}
                  </Boton>
                </div>
              </li>
            ))}
          </ul>
        </EstadoConsulta>
      </Tarjeta>
    </div>
  );
}
