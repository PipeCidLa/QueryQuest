import { MissionService } from '../services/MissionService.js';
import { estado } from '../state/GameState.js';
import { $ } from '../utils/dom.js';

const presentadas = new Set();
let contexto = null;
let temporizador = null;

function enMision(actual) {
  return actual && contexto === actual && estado.misionActual === actual.mision
    && !$('vista-mision').hidden;
}

function detenerTemporizador() {
  clearTimeout(temporizador);
  temporizador = null;
}

function abrirAyuda() {
  if (!enMision(contexto) || !contexto.ayuda?.disponible) return;
  const dialogo = $('ayuda-complementaria');
  if (dialogo.open || $('bienvenida-mision').open) return;
  presentadas.add(contexto.clave);
  dialogo.showModal();
}

export function mostrarAyudaPendiente() {
  if (!contexto || $('ejecutar').disabled || presentadas.has(contexto.clave)) return;
  abrirAyuda();
}

function programarConsulta(actual, segundos) {
  temporizador = setTimeout(async () => {
    if (!enMision(actual)) return;
    // Un intento puede actualizar las pistas antes de que responda el temporizador.
    const revision = actual.revision;
    try {
      const ayuda = await MissionService.consultarAyuda(actual.mision.id_mision);
      if (enMision(actual) && revision === actual.revision) {
        actualizarAyudaMision(actual.mision, ayuda);
      }
    } catch (error) {
      if (enMision(actual) && revision === actual.revision && ![401, 403, 404].includes(error.status)) {
        programarConsulta(actual, 10);
      }
    }
  }, Math.max(1, segundos) * 1000);
}

export function actualizarAyudaMision(mision, ayuda) {
  if (!enMision(contexto) || contexto.mision !== mision) return;
  detenerTemporizador();
  contexto.revision++;
  contexto.ayuda = ayuda;

  const disponible = Boolean(ayuda?.activa && ayuda.disponible);
  const pistaComplementaria = $('pista-complementaria');
  $('ver-ayuda-complementaria').hidden = !disponible;
  pistaComplementaria.textContent = disponible ? ayuda.pista ?? '' : '';
  pistaComplementaria.hidden = !pistaComplementaria.textContent;
  if (disponible) {
    // Cada nivel se abre automáticamente una sola vez por usuario y versión.
    contexto.clave = `${contexto.base}:${ayuda.nivel}`;
    const pedirApoyo = ayuda.nivel === 4;
    $('titulo-ayuda-complementaria').textContent = pedirApoyo
      ? 'Pide apoyo a tu docente'
      : `Pista complementaria ${ayuda.nivel} de 3`;
    $('orientacion-ayuda-complementaria').textContent = pedirApoyo
      ? 'Muéstrale tu consulta y el último resultado. Puedes seguir practicando mientras tanto.'
      : 'Revisa estas pistas y vuelve al editor cuando quieras.';
    mostrarAyudaPendiente();
  } else if (ayuda?.activa) {
    programarConsulta(contexto, ayuda.segundos_restantes);
  } else if ($('ayuda-complementaria').open) {
    $('ayuda-complementaria').close();
  }
}

function abandonarAyudaMision() {
  detenerTemporizador();
  contexto = null;
  $('ver-ayuda-complementaria').hidden = true;
  if ($('ayuda-complementaria').open) $('ayuda-complementaria').close();
}

export function prepararAyudaMision(mision) {
  abandonarAyudaMision();
  contexto = {
    mision,
    base: `${estado.usuario?.id_usuario}:${mision.id_mision}:${mision.id_version}`,
    ayuda: null,
    revision: 0,
  };
  actualizarAyudaMision(mision, mision.ayuda);
}

export function iniciarAyudaMision() {
  const dialogo = $('ayuda-complementaria');
  const cerrar = () => {
    dialogo.close();
    if (enMision(contexto)) $('sql').focus();
  };
  $('seguir-practicando').onclick = cerrar;
  $('ver-ayuda-complementaria').onclick = abrirAyuda;
  $('abrir-pista-desde-ayuda').onclick = () => {
    dialogo.close();
    if (!enMision(contexto)) return;
    if ($('texto-pista').hidden) $('pista').click();
    $('pista').focus();
  };
  dialogo.addEventListener('cancel', evento => {
    evento.preventDefault();
    cerrar();
  });
  $('bienvenida-mision').addEventListener('close', mostrarAyudaPendiente);
  document.addEventListener('queryquest:vista', () => {
    if (contexto && !enMision(contexto)) abandonarAyudaMision();
  });
}
