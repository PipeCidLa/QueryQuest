import { ApiClient } from '../services/ApiClient.js';
import { $, enfocar } from '../utils/dom.js';
import { mostrarVista } from '../views/navegacion.js';

const nombresEstado = {
  correcto: 'Correcto',
  incorrecto: 'Incorrecto',
  error_sintaxis: 'Error de SQL',
  rechazado_seguridad: 'Consulta rechazada',
  timeout: 'Tiempo agotado',
  error_evaluador: 'Fallo del evaluador',
};

let historialPropio;
let revisionPanel = 0;
let revisionHistorialDocente = 0;

const totalMisiones = 30;
const fechaIntento = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short' });
const estadosDocente = {
  correcto: 'Correcta',
  incorrecto: 'Resultado distinto',
  error_sintaxis: 'Error de sintaxis',
  rechazado_seguridad: 'Consulta no permitida',
  timeout: 'Tiempo agotado',
  error_evaluador: 'Fallo técnico',
};

function elemento(etiqueta, texto, clase) {
  const nodo = document.createElement(etiqueta);
  if (texto !== undefined) nodo.textContent = texto;
  if (clase) nodo.className = clase;
  return nodo;
}

function tarjetaIntento(intento) {
  const ficha = elemento('details', undefined, 'seguimiento-intento');
  ficha.dataset.estado = intento.estado;
  const estado = nombresEstado[intento.estado] ?? intento.estado;
  const titulo = `${intento.numero_orden} · ${intento.titulo} · ${estado}`;
  const resumen = elemento('summary', titulo);
  const fecha = elemento('p', `${intento.fecha} · Versión ${intento.numero_version}`, 'texto-menor');
  const consulta = elemento('pre', intento.consulta_sql, 'seguimiento-sql');
  ficha.append(resumen, fecha, consulta);
  if (intento.retroalimentacion) ficha.append(elemento('p', intento.retroalimentacion));
  return ficha;
}

function indicadorDocente(resultado) {
  const indicador = elemento('span', estadosDocente[resultado] ?? resultado, 'docente-intento-estado');
  indicador.dataset.estado = resultado;
  return indicador;
}

function tarjetaIntentoDocente(intento) {
  const ficha = elemento('details', undefined, 'seguimiento-intento docente-intento');
  const resumen = elemento('summary');
  const datos = elemento('span', undefined, 'docente-intento-mision');
  const fecha = new Date(intento.fecha.replace(' ', 'T'));
  const fechaVisible = Number.isNaN(fecha.getTime()) ? intento.fecha : fechaIntento.format(fecha);
  datos.append(
    elemento('strong', fechaVisible),
    elemento('small', `Versión ${intento.numero_version}`, 'texto-menor'),
  );
  resumen.append(datos, indicadorDocente(intento.estado));

  const cuerpo = elemento('div', undefined, 'docente-intento-cuerpo');
  if (intento.retroalimentacion) {
    cuerpo.append(elemento('p', intento.retroalimentacion, 'docente-intento-comentario'));
  }
  cuerpo.append(elemento('pre', intento.consulta_sql, 'seguimiento-sql'));
  ficha.append(resumen, cuerpo);
  return ficha;
}

function mostrarAviso(nodo, mensaje, tipo = '') {
  nodo.textContent = mensaje;
  nodo.dataset.tipo = tipo;
}

function mostrarErrorDocente(nodo, boton, error, seccion) {
  const mensajes = {
    401: 'Tu sesión terminó. Inicia sesión de nuevo para continuar.',
    403: 'Tu cuenta no tiene acceso a esta sección.',
    404: 'El curso o el estudiante ya no está disponible. Actualiza la lista de estudiantes.',
    429: 'Se hicieron varias solicitudes seguidas. Espera un momento y vuelve a intentar.',
  };
  mostrarAviso(nodo, mensajes[error.status] ?? `No pudimos cargar ${seccion}.`, 'error');
  boton.hidden = [401, 403, 404].includes(error.status);
}

function prepararHistorial(lista, aviso, mas, reintentar = null) {
  let ruta;
  let siguiente;
  let revision = 0;

  function limpiar() {
    revision += 1;
    ruta = undefined;
    siguiente = null;
    lista.replaceChildren();
    mostrarAviso(aviso, '');
    if (reintentar) {
      reintentar.hidden = true;
      reintentar.onclick = null;
    }
    mas.hidden = true;
    mas.disabled = false;
  }

  async function cargar(anterior) {
    const actual = ++revision;
    const separador = ruta.includes('?') ? '&' : '?';
    const consulta = anterior ? separador + 'antes=' + encodeURIComponent(anterior) : '';
    mas.disabled = true;
    mostrarAviso(aviso, 'Cargando intentos…');
    if (reintentar) reintentar.hidden = true;
    try {
      const datos = await ApiClient.get(ruta + consulta);
      if (actual !== revision || !lista.isConnected) return;
      lista.append(...datos.intentos.map(reintentar ? tarjetaIntentoDocente : tarjetaIntento));
      siguiente = datos.siguiente;
      mostrarAviso(aviso, lista.childElementCount ? '' : 'Todavía no hay intentos registrados.');
      mas.hidden = !siguiente;
    } catch (error) {
      if (actual !== revision) return;
      if (reintentar) {
        mostrarErrorDocente(aviso, reintentar, error, 'los intentos');
        reintentar.onclick = () => cargar(anterior);
      } else {
        mostrarAviso(aviso, error.message);
      }
    } finally {
      if (actual === revision) mas.disabled = false;
    }
  }

  mas.onclick = () => cargar(siguiente);
  return {
    limpiar,
    abrir(rutaHistorial) {
      limpiar();
      ruta = rutaHistorial;
      return cargar(null);
    },
  };
}

function tarjetaMisionDocente(ruta, mision) {
  const ficha = elemento('details', undefined, 'docente-mision-historial');
  ficha.setAttribute('name', 'misiones-historial-docente');
  const resumen = elemento('summary');
  const datos = elemento('span', undefined, 'docente-intento-mision');
  const intentos = mision.total_intentos === 1 ? '1 intento' : `${mision.total_intentos} intentos`;
  datos.append(
    elemento('strong', `${mision.numero_orden} · ${mision.titulo}`),
    elemento('small', `${intentos} · Último resultado`, 'texto-menor'),
  );
  resumen.append(datos, indicadorDocente(mision.ultimo_estado));

  const cuerpo = elemento('div', undefined, 'docente-mision-detalle');
  const aviso = elemento('p', '', 'docente-mensaje');
  aviso.setAttribute('role', 'status');
  const reintentar = elemento('button', 'Volver a intentar', 'boton docente-reintentar');
  const lista = elemento('div', undefined, 'seguimiento-intentos');
  const mas = elemento('button', 'Ver intentos anteriores', 'boton');
  reintentar.type = mas.type = 'button';
  reintentar.hidden = mas.hidden = true;
  cuerpo.append(aviso, reintentar, lista, mas);
  ficha.append(resumen, cuerpo);

  const historial = prepararHistorial(lista, aviso, mas, reintentar);
  let cargada = false;
  ficha.addEventListener('toggle', () => {
    if (!ficha.open || cargada || !ficha.isConnected) return;
    cargada = true;
    historial.abrir(`${ruta}/historial?mision=${mision.id_mision}`);
  });
  return ficha;
}

function mostrarRegionesDocente(ruta, { regiones, region_reciente }) {
  const pestanas = $('regiones-historial-docente');
  const panel = $('region-historial-docente');
  const lista = $('misiones-historial-docente');
  const niveles = { inicial: 'Inicial', intermedio: 'Intermedio', aplicacion: 'Aplicación' };
  if (!regiones.length) {
    mostrarAviso($('estado-historial-docente'), 'No hay regiones disponibles.');
    return;
  }

  const botones = regiones.map(region => {
    const boton = elemento('button', niveles[region.nivel] ?? region.nombre, 'boton docente-region-boton');
    boton.type = 'button';
    boton.setAttribute('aria-controls', panel.id);
    boton.onclick = () => elegirRegion(region);
    return boton;
  });

  function elegirRegion(region) {
    botones.forEach((boton, indice) => {
      boton.setAttribute('aria-pressed', String(regiones[indice].id_region === region.id_region));
    });
    $('nombre-region-historial').textContent = region.nombre;
    $('avance-region-historial').textContent = `${region.completadas} de 10 misiones completadas`;
    $('region-sin-intentos').hidden = Boolean(region.misiones.length);
    lista.replaceChildren(...region.misiones.map(mision => tarjetaMisionDocente(ruta, mision)));
    lista.scrollTop = 0;
  }

  pestanas.replaceChildren(...botones);
  elegirRegion(regiones.find(region => region.id_region === region_reciente) ?? regiones[0]);
  pestanas.hidden = panel.hidden = false;
}

function limpiarResumenDocente() {
  revisionHistorialDocente += 1;
  $('regiones-historial-docente').hidden = true;
  $('regiones-historial-docente').replaceChildren();
  $('region-historial-docente').hidden = true;
  $('misiones-historial-docente').replaceChildren();
  mostrarAviso($('estado-historial-docente'), '');
  $('reintentar-historial-docente').hidden = true;
  $('reintentar-historial-docente').onclick = null;
}

function abrirHistorialDocente(idCurso, estudiante, boton) {
  $('lista-estudiantes-docente').querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
  boton.setAttribute('aria-pressed', 'true');
  limpiarResumenDocente();
  $('titulo-historial-docente').textContent = 'Intentos de ' + estudiante.nombre_visible;
  $('guia-historial-docente').hidden = true;
  $('historial-docente').hidden = false;
  enfocar('titulo-historial-docente');

  const ruta = `/docente/cursos/${idCurso}/estudiantes/${estudiante.id_usuario}`;
  const aviso = $('estado-historial-docente');
  const reintentar = $('reintentar-historial-docente');

  async function cargarResumen() {
    const actual = ++revisionHistorialDocente;
    mostrarAviso(aviso, 'Cargando regiones…');
    reintentar.hidden = true;
    try {
      const datos = await ApiClient.get(ruta + '/resumen');
      if (actual !== revisionHistorialDocente) return;
      mostrarAviso(aviso, '');
      mostrarRegionesDocente(ruta, datos);
    } catch (error) {
      if (actual === revisionHistorialDocente) {
        mostrarErrorDocente(aviso, reintentar, error, 'las regiones del historial');
      }
    }
  }

  reintentar.onclick = cargarResumen;
  cargarResumen();
}

function mostrarEstudiantes(idCurso, estudiantes) {
  const lista = elemento('ul', undefined, 'seguimiento-estudiantes');
  for (const estudiante of estudiantes) {
    const fila = elemento('li');
    const inicial = elemento('span', estudiante.nombre_visible.trim().slice(0, 1).toLocaleUpperCase('es'), 'docente-estudiante-icono');
    inicial.setAttribute('aria-hidden', 'true');
    const datos = elemento('span', undefined, 'docente-estudiante-datos');
    const completadas = Number(estudiante.misiones_completadas);
    const barra = elemento('progress');
    barra.max = totalMisiones;
    barra.value = completadas;
    barra.setAttribute('aria-hidden', 'true');
    datos.append(
      elemento('strong', estudiante.nombre_visible),
      elemento('small', `${completadas} de ${totalMisiones} misiones · ${estudiante.xp_total} XP`),
      barra,
    );
    const abrir = elemento('button', undefined, 'docente-estudiante');
    abrir.type = 'button';
    abrir.setAttribute('aria-label', 'Ver historial de ' + estudiante.nombre_visible);
    abrir.setAttribute('aria-controls', 'historial-docente');
    abrir.setAttribute('aria-pressed', 'false');
    abrir.onclick = () => abrirHistorialDocente(idCurso, estudiante, abrir);
    abrir.append(inicial, datos, elemento('span', 'Ver historial', 'docente-estudiante-abrir'));
    fila.append(abrir);
    lista.append(fila);
  }
  $('lista-estudiantes-docente').replaceChildren(lista);
}

function restablecerHistorialDocente() {
  limpiarResumenDocente();
  $('historial-docente').hidden = true;
  $('guia-historial-docente').hidden = false;
  $('titulo-historial-docente').textContent = 'Historial de intentos';
}

function mostrarResumenCurso(estudiantes) {
  const completadas = estudiantes.reduce((total, alumno) => total + Number(alumno.misiones_completadas), 0);
  const promedio = estudiantes.length
    ? Math.round(completadas / (estudiantes.length * totalMisiones) * 100) + ' %'
    : '—';
  $('total-estudiantes-docente').textContent = estudiantes.length;
  $('avance-curso-docente').textContent = promedio;
  $('resumen-curso-docente').hidden = false;
}

async function cargarCurso() {
  const idCurso = $('curso-docente').value;
  if (!idCurso) return;
  const actual = ++revisionPanel;
  const aviso = $('estado-docente');
  const actualizar = $('actualizar-docente');
  const reintentar = $('reintentar-docente');
  reintentar.hidden = true;
  $('resumen-curso-docente').hidden = true;
  restablecerHistorialDocente();
  $('lista-estudiantes-docente').replaceChildren();
  mostrarAviso(aviso, 'Cargando estudiantes…');
  actualizar.disabled = true;
  try {
    const { estudiantes } = await ApiClient.get(`/docente/cursos/${idCurso}/estudiantes`);
    if (actual !== revisionPanel) return;
    mostrarResumenCurso(estudiantes);
    if (estudiantes.length) mostrarEstudiantes(idCurso, estudiantes);
    mostrarAviso(aviso, estudiantes.length ? '' : 'El curso aún no tiene estudiantes matriculados.');
  } catch (error) {
    if (actual === revisionPanel) {
      mostrarErrorDocente(aviso, reintentar, error, 'los estudiantes');
      reintentar.onclick = cargarCurso;
    }
  } finally {
    if (actual === revisionPanel) actualizar.disabled = false;
  }
}

export function limpiarSeguimiento() {
  revisionPanel += 1;
  restablecerHistorialDocente();
  historialPropio.limpiar();
  $('curso-docente').replaceChildren();
  $('lista-estudiantes-docente').replaceChildren();
  $('nombre-docente').textContent = '';
  mostrarAviso($('estado-docente'), '');
  $('selector-cursos-docente').hidden = true;
  $('resumen-curso-docente').hidden = true;
  $('reintentar-docente').hidden = true;
  $('reintentar-docente').onclick = null;
  $('actualizar-docente').disabled = false;
}

export async function abrirPanelDocente(nombre) {
  limpiarSeguimiento();
  const actual = revisionPanel;
  $('nombre-docente').textContent = nombre;
  const aviso = $('estado-docente');
  mostrarAviso(aviso, 'Cargando cursos…');
  try {
    const { cursos } = await ApiClient.get('/docente/cursos');
    if (actual !== revisionPanel) return;
    if (!cursos.length) {
      mostrarAviso(aviso, 'Aún no tienes cursos asignados.');
      return;
    }
    for (const curso of cursos) {
      const opcion = elemento('option', `${curso.nombre} (${curso.anio})`);
      opcion.value = curso.id_curso;
      $('curso-docente').append(opcion);
    }
    $('selector-cursos-docente').hidden = false;
    await cargarCurso();
  } catch (error) {
    if (actual === revisionPanel) {
      const reintentar = $('reintentar-docente');
      mostrarErrorDocente(aviso, reintentar, error, 'tus cursos');
      reintentar.onclick = () => abrirPanelDocente(nombre);
    }
  }
}

export function iniciarSeguimiento() {
  historialPropio = prepararHistorial($('intentos-propio'), $('estado-historial-propio'), $('siguiente-historial-propio'));
  $('curso-docente').onchange = cargarCurso;
  $('actualizar-docente').onclick = cargarCurso;
  $('abrir-historial-propio').onclick = () => {
    mostrarVista('historial', 'titulo-historial-propio');
    historialPropio.abrir('/historial');
  };
  $('volver-historial-propio').onclick = () => {
    historialPropio.limpiar();
    mostrarVista('campamento', 'titulo-campamento');
  };
}
