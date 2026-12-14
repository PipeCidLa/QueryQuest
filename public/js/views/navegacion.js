// Cambia de pantalla, mueve el foco y abre o cierra el mapa.

import { vistas, vistasEntrada } from '../config.js';
import { estado } from '../state/GameState.js';
import { $, enfocar } from '../utils/dom.js';
import { actualizarTituloBarra } from './header.js';

const titulosBarra = {
  menu: ['QueryQuest', 'Tabularia · Reino de los Datos'],
  campamento: ['Campamento', 'Progreso, logros y regiones'],
  mapa: ['Los caminos de Tabularia', 'Selecciona una región', 'Mapa'],
  logros: ['Logros', 'Logros de la aventura'],
  historial: ['Historial de intentos', 'Consultas ejecutadas', 'Historial'],
  constancia: ['Constancia', 'Registro de finalización'],
  docente: ['Panel docente', 'Seguimiento del curso'],
};

export function actualizarTituloVista(vista) {
  if (vista === 'mision') {
    const mision = estado.misionActual;
    const numero = Number(mision?.numero_orden);
    const titulo = Number.isInteger(numero) && numero > 0
      ? 'Misión ' + String(numero).padStart(2, '0') + ' · Mesa de consultas'
      : 'Mesa de consultas';
    actualizarTituloBarra(titulo, mision?.titulo ?? '', 'Mesa de consultas');
    return;
  }
  actualizarTituloBarra(...(titulosBarra[vista] ?? titulosBarra.menu));
}

export function mostrarVista(vista, idTitulo) {
  document.body.classList.toggle('en-campamento', vista === 'campamento');
  document.body.classList.toggle('en-mision', vista === 'mision');
  document.body.classList.toggle('en-historial', vista === 'historial');
  document.body.classList.toggle('en-constancia', vista === 'constancia');
  const esEntrada = vistasEntrada.includes(vista);
  $('cabecera').hidden = vista === 'personaje';
  $('estadisticas-cabecera').hidden = esEntrada;
  const esDocente = vista === 'docente';
  $('xp').hidden = esDocente;
  $('contador').hidden = esDocente;
  vistas.forEach(nombre => { $('vista-' + nombre).hidden = nombre !== vista; });
  const enMapa = vista === 'campamento' && idTitulo === 'titulo-mapa' && !$('vista-mapa').hidden;
  actualizarTituloVista(enMapa ? 'mapa' : vista);
  enfocar(idTitulo);
  document.dispatchEvent(new Event('queryquest:vista'));
}

export function abrirMapa(abierto) {
  $('vista-mapa').hidden = !abierto;
  $('alternar-mapa').setAttribute('aria-expanded', String(abierto));
  $('alternar-mapa').textContent = abierto ? '◈ Ocultar mapa' : '◈ Abrir mapa';
  if (!$('vista-campamento').hidden) actualizarTituloVista(abierto ? 'mapa' : 'campamento');
  document.dispatchEvent(new Event('queryquest:vista'));
}
