import { $ } from '../utils/dom.js';
import { estado } from '../state/GameState.js';
import { mostrarVista, abrirMapa } from './navegacion.js';
import { abrirCatalogoLogros, actualizarInsignia } from './logros.js';

export function iniciarCierreRegion() {
  $('cerrar-cierre').onclick = () => $('cierre-region').close();
  $('cierre-campamento').onclick = () => {
    $('cierre-region').close();
    abrirMapa(false);
    mostrarVista('campamento');
    abrirCatalogoLogros();
  };
  $('cierre-continuar').onclick = () => {
    $('cierre-region').close();
    abrirMapa(true);
    mostrarVista('campamento', 'titulo-mapa');
  };
}

export function mostrarCierreRegion(resultado) {
  if (!resultado.logro_nuevo) return;
  $('cierre-titulo').textContent = resultado.logro_nuevo.nombre;
  actualizarInsignia($('insignia-cierre-region'), resultado.logro_nuevo.nombre);
  const orden = Math.ceil(estado.misionActual.numero_orden / 10);
  const aventuraCompleta = orden === 3;
  const modal = $('cierre-region');
  modal.dataset.cierre = aventuraCompleta ? 'aventura' : 'region';
  $('cierre-banderola').textContent = aventuraCompleta ? '★ AVENTURA COMPLETADA ★' : 'Región completada';
  const cierres = {
    1: 'Mara revisa la lista y cierra el códice. Ya saben quién puede leer la marca de cantera. Elia les espera en el almacén del paso.',
    2: 'Elia revisa el inventario. La cuadrilla reúne las provisiones y parte a Vetatabla para revisar el registro de piedras con Darío.',
    3: 'Darío presenta la marca recuperada al guardián. Con el códice corregido, la compuerta vuelve a abrirse y el agua regresa a los canales de Tabularia. Completaste las tres regiones y dominaste todos los desafíos de SQL del reino.',
  };
  $('cierre-historia').textContent = cierres[orden];
  $('cierre-resumen').textContent = aventuraCompleta
    ? '30 / 30 misiones · 1500 XP · Reino completado'
    : `${estado.progreso.misiones_completadas} misiones completadas · ${estado.progreso.xp_total} XP acumulados`;
  const siguiente = estado.regiones.find(region => region.orden === orden + 1);
  $('cierre-continuar').hidden = !siguiente?.desbloqueada || !siguiente.misiones.length;
  modal.showModal();
}
