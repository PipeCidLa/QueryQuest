// Envía la consulta a PHP y gestiona el resultado y el paso a otra misión.

import { estado } from '../state/GameState.js';
import { $, mostrarMensaje } from '../utils/dom.js';
import { MissionService } from '../services/MissionService.js';
import {
  pintarResultado,
  pintarMensajeResultado,
  alternarPistaUI,
  limpiarEditorUI,
  mostrarBotonSiguiente,
} from '../views/mision.js';
import { mostrarCierreRegion } from '../views/cierre_region.js';
import { actualizarAyudaMision, mostrarAyudaPendiente } from '../views/ayuda_mision.js';
import { abrirMision, refrescarMapaYHeader } from './campamento.js';

let misionEnEjecucion = null;

function misionVisible(mision) {
  return estado.misionActual === mision && !$('vista-mision').hidden;
}

async function ejecutarConsulta() {
  const mision = estado.misionActual;
  if (!mision || misionEnEjecucion === mision) return;
  const consulta = $('sql').value;
  if (!consulta.trim()) {
    $('panel-resultado').hidden = false;
    $('resultado').replaceChildren();
    mostrarMensaje('Escribe una consulta primero.', 'error');
    $('siguiente').hidden = true;
    $('sql').focus();
    return;
  }
  misionEnEjecucion = mision;
  $('ejecutar').disabled = true;
  $('panel-resultado').hidden = false;
  $('siguiente').hidden = true;
  $('resultado').replaceChildren();
  mostrarMensaje('Ejecutando…');

  try {
    const r = await MissionService.ejecutar(consulta, mision);
    if (!misionVisible(mision)) return;
    pintarResultado(r);
    pintarMensajeResultado(r);
    if (r.ayuda) actualizarAyudaMision(mision, r.ayuda);

    if (r.estado === 'correcto') {
      await refrescarMapaYHeader();
      if (!misionVisible(mision)) return;
      const siguiente = buscarSiguienteMision(mision.numero_orden);
      mostrarBotonSiguiente(Boolean(siguiente) && siguiente.estado_usuario !== 'bloqueada');
      mostrarCierreRegion(r);
    } else {
      mostrarBotonSiguiente(false);
    }
  } catch (e) {
    if (misionVisible(mision)) mostrarMensaje(e.message, 'error');
  } finally {
    if (misionEnEjecucion === mision) misionEnEjecucion = null;
    if (misionVisible(mision)) {
      $('ejecutar').disabled = false;
      mostrarAyudaPendiente();
    }
  }
}

function buscarSiguienteMision(numero_orden) {
  return estado.regiones
    .flatMap(r => r.misiones)
    .find(m => m.numero_orden === numero_orden + 1) ?? null;
}

function siguienteMision() {
  const actual = estado.misionActual;
  if (!actual) return;
  const siguiente = buscarSiguienteMision(actual.numero_orden);
  if (!siguiente || siguiente.estado_usuario === 'bloqueada') return;
  abrirMision(siguiente.id_mision, error => mostrarMensaje(error.message, 'error'));
}

export function initMision() {
  $('ejecutar').onclick = ejecutarConsulta;
  $('limpiar').onclick = limpiarEditorUI;
  $('pista').onclick = alternarPistaUI;
  $('siguiente').onclick = siguienteMision;

  $('sql').addEventListener('keydown', evento => {
    if ((evento.ctrlKey || evento.metaKey) && evento.key === 'Enter') {
      evento.preventDefault();
      ejecutarConsulta();
    }
  });
}
