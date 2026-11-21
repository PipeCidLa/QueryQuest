// La introducción se muestra en la misión 01; no modifica el avance del estudiante.
import { $ } from '../utils/dom.js';
import { estado } from '../state/GameState.js';

const vistas = new Set();
let claveActual = null;

function claveDeUsuario() {
  const id = estado.usuario?.id_usuario ?? estado.progreso?.id_usuario;
  return id == null ? null : `queryquest:ayuda-mision-01:v1:${id}`;
}

function yaVista(clave) {
  if (!clave) return false;
  if (vistas.has(clave)) return true;
  try { return localStorage.getItem(clave) === 'vista'; }
  catch { return false; }
}

function guardarVista() {
  if (!claveActual) return;
  vistas.add(claveActual);
  // Solo se guarda esta preferencia visual; puntos e intentos permanecen en MariaDB.
  try { localStorage.setItem(claveActual, 'vista'); } catch { /* El modo privado puede impedir guardarla. */ }
}

function abrirAyuda() {
  if (estado.misionActual?.numero_orden !== 1) return;
  claveActual = claveDeUsuario();
  if (!$('bienvenida-mision').open) $('bienvenida-mision').showModal();
}

export function prepararBienvenidaMision(mision) {
  const primera = mision.numero_orden === 1;
  $('ver-ayuda-inicial').hidden = !primera;
  const clave = claveDeUsuario();
  if (primera && (estado.progreso?.misiones_completadas ?? 0) === 0 && !yaVista(clave)) abrirAyuda();
}

export function iniciarBienvenidaMision() {
  const dialogo = $('bienvenida-mision');
  const cerrar = () => { guardarVista(); dialogo.close(); $('sql').focus(); };
  $('cerrar-bienvenida-mision').onclick = cerrar;
  $('entendido-bienvenida-mision').onclick = cerrar;
  $('ver-ayuda-inicial').onclick = abrirAyuda;
  dialogo.addEventListener('cancel', evento => { evento.preventDefault(); cerrar(); });
}
