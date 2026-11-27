// Controla el mapa, abre misiones y actualiza el avance desde PHP.

import { estado } from '../state/GameState.js';
import { $ } from '../utils/dom.js';
import { mostrarVista, abrirMapa } from '../views/navegacion.js';
import { renderMapa } from '../views/mapa.js';
import { renderHeader } from '../views/header.js';
import { pintarMisionEnPantalla } from '../views/mision.js';
import { MissionService } from '../services/MissionService.js';
import { ProgressService } from '../services/ProgressService.js';
import { registrarAbrirMision } from './entrada.js';

let solicitudMision = 0;

export async function abrirMision(idMision, mostrarError = error => alert(error.message)) {
  const solicitud = ++solicitudMision;
  const usuario = estado.usuario;
  try {
    const mision = await MissionService.abrir(idMision);
    if (solicitud !== solicitudMision || usuario !== estado.usuario) return;
    estado.misionActual = mision;
    pintarMisionEnPantalla(mision);
  } catch (e) {
    if (solicitud === solicitudMision && usuario === estado.usuario) mostrarError(e);
  }
}

export async function refrescarMapaYHeader() {
  try {
    await MissionService.cargarRegiones();
    await ProgressService.refrescar();
    renderHeader();
    renderMapa(abrirMision);
  } catch (error) {
    throw new Error(`No se pudo actualizar el avance: ${error.message}`);
  }
}

export function initCampamento() {
  registrarAbrirMision(abrirMision);
  document.addEventListener('queryquest:vista', () => { solicitudMision++; });

  $('continuar-aventura').onclick = () => {
    const misiones = estado.regiones.flatMap(region => region.misiones);
    const destino = misiones.find(mision => mision.estado_usuario === 'disponible')
      ?? misiones.find(mision => mision.completada);
    if (destino) abrirMision(destino.id_mision);
  };

  $('volver-menu').onclick = () => mostrarVista('menu', 'titulo-menu');

  $('alternar-mapa').onclick = () => {
    const abrir = $('vista-mapa').hidden;
    abrirMapa(abrir);
    if (abrir) $('titulo-mapa').focus();
  };

  $('volver-mapa').onclick = async () => {
    try {
      await refrescarMapaYHeader();
      abrirMapa(true);
      mostrarVista('campamento', 'titulo-mapa');
    } catch (error) {
      alert(error.message);
    }
  };
}
