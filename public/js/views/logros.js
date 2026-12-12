import { $ } from '../utils/dom.js';

const INSIGNIAS = new Map([
  ['El archivo en orden', 'archivo'],
  ['Provisiones listas', 'provisiones'],
  ['El cauce recuperado', 'cauce'],
]);

export function actualizarInsignia(imagen, nombre) {
  const recurso = INSIGNIAS.get(nombre);
  imagen.hidden = !recurso;
  if (recurso) imagen.src = `assets/logros/${recurso}.svg`;
}

export function renderLogros(jugador) {
  const contenedor = $('lista-logros');
  contenedor.replaceChildren();
  const logros = jugador?.catalogo_logros ?? [];
  $('contador-logros').textContent = `${jugador?.logros.length ?? 0} / ${logros.length || 3} obtenidos`;
  const obtenidos = logros.filter(logro => logro.obtenido);
  const ultimo = obtenidos.reduce((anterior, actual) =>
    !anterior || (actual.otorgado_en ?? '') > (anterior.otorgado_en ?? '') ? actual : anterior, null);
  const destacado = ultimo ?? logros.find(logro => !logro.obtenido);
  $('etiqueta-ultimo-logro').textContent = ultimo ? 'Último logro' : 'Tu próximo logro';
  $('nombre-ultimo-logro').textContent = destacado?.nombre ?? 'Logros de la aventura';
  $('detalle-ultimo-logro').textContent = ultimo ? ultimo.descripcion
    : destacado ? `Completa las diez misiones de la región «${destacado.region_nombre}».` : '';
  const insignia = $('insignia-ultimo-logro');
  actualizarInsignia(insignia, destacado?.nombre);
  insignia.classList.toggle('insignia-pendiente', !ultimo);
  logros.forEach(logro => {
    const tarjeta = document.createElement('article');
    tarjeta.className = 'logro' + (logro.obtenido ? ' logro--obtenido' : '');
    tarjeta.dataset.logroId = logro.id_logro;
    tarjeta.dataset.obtenido = String(logro.obtenido);
    const icono = document.createElement('img');
    icono.className = 'logro-icono';
    icono.alt = '';
    actualizarInsignia(icono, logro.nombre);
    const nombre = document.createElement('h3');
    nombre.textContent = logro.nombre;
    const descripcion = document.createElement('p');
    descripcion.textContent = logro.obtenido
      ? logro.descripcion
      : `Completa las diez misiones de la región «${logro.region_nombre}».`;
    const estado = document.createElement('small');
    estado.textContent = logro.obtenido ? 'Obtenido' : 'Por conseguir';
    if (logro.obtenido && logro.otorgado_en) {
      const fecha = new Date(logro.otorgado_en.replace(' ', 'T'));
      if (!Number.isNaN(fecha.getTime())) estado.textContent += ` · ${fecha.toLocaleDateString('es-CL')}`;
    }
    tarjeta.append(icono, nombre, descripcion, estado);
    contenedor.append(tarjeta);
  });
}

function acercarCatalogo() {
  const panel = $('panel-logros');
  if (!panel.getClientRects().length) return;
  const movimientoReducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('titulo-logros').scrollIntoView({ block: 'start', behavior: movimientoReducido ? 'instant' : 'smooth' });
}

export function abrirCatalogoLogros() {
  const panel = $('panel-logros');
  if (panel.open) acercarCatalogo();
  else panel.open = true;
  $('titulo-logros').focus({ preventScroll: true });
}

export function iniciarPanelLogros() {
  const panel = $('panel-logros');
  const acceso = $('ir-a-logros');
  acceso.onclick = abrirCatalogoLogros;
  panel.addEventListener('toggle', () => {
    $('accion-logros').textContent = panel.open ? 'Ocultar logros' : 'Ver todos los logros';
    acceso.setAttribute('aria-expanded', String(panel.open));
    if (panel.open) acercarCatalogo();
  });
}
