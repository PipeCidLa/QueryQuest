import { $ } from '../utils/dom.js';
import { estado } from '../state/GameState.js';
import { mostrarVista, abrirMapa } from './navegacion.js';
import { abrirCatalogoLogros, actualizarInsignia } from './logros.js';

const historias = {
  1: 'Mara revisa la lista y cierra el códice. Ya saben quién puede leer la marca de cantera. Elia les espera en el almacén del paso.',
  2: 'Elia revisa el inventario. La cuadrilla reúne las provisiones y parte a Vetatabla para revisar el registro de piedras con Darío.',
  3: 'Darío presenta la marca recuperada al guardián. Con el códice corregido, la compuerta vuelve a abrirse y el agua regresa a los canales de Tabularia. Completaste las tres regiones y dominaste todos los desafíos de SQL del reino.',
};

function cierreObtenido(mision) {
  if (!mision) return null;
  const region = estado.regiones.find(item => item.misiones.at(-1)?.id_mision === mision.id_mision);
  if (!region || region.completadas !== region.misiones.length) return null;
  const logro = estado.progreso?.logros.find(item => item.region_nombre === region.nombre);
  return logro ? { logro, orden: region.orden } : null;
}

export function actualizarAccesoCierreRegion(mision) {
  $('volver-a-ver-logro').hidden = !cierreObtenido(mision);
}

function abrirCierre(logro, orden, consulta = '') {
  const modal = $('cierre-region');
  if (modal.open) return;
  const aventuraCompleta = orden === 3;
  $('cierre-constancia').hidden = !aventuraCompleta;
  modal.setAttribute('aria-describedby', aventuraCompleta ? 'cierre-historia cierre-constancia' : 'cierre-historia');
  modal.dataset.cierre = aventuraCompleta ? 'aventura' : 'region';
  modal.dataset.consulta = String(Boolean(consulta));
  $('cierre-titulo').textContent = logro.nombre;
  actualizarInsignia($('insignia-cierre-region'), logro.nombre);
  $('cierre-banderola').textContent = consulta ? 'Logro ya obtenido'
    : aventuraCompleta ? 'Aventura completada' : 'Región completada';
  $('cierre-historia').textContent = historias[orden];
  $('cierre-resumen').textContent = consulta ? logro.descripcion
    : aventuraCompleta ? '30 / 30 misiones · 1500 XP · Reino completado'
      : estado.progreso.misiones_completadas + ' misiones completadas · ' + estado.progreso.xp_total + ' XP acumulados';
  $('cierre-campamento').textContent = consulta === 'mision' ? 'Volver a la misión' : 'Volver al campamento';
  const siguiente = estado.regiones.find(region => region.orden === orden + 1);
  $('cierre-continuar').hidden = consulta || !siguiente?.desbloqueada || !siguiente.misiones.length;
  modal.showModal();
}

export function abrirLogroCampamento(idLogro) {
  const logro = estado.progreso?.logros.find(item => String(item.id_logro) === idLogro);
  if (!logro) return;
  const region = estado.regiones.find(item => item.nombre === logro.region_nombre);
  if (region) abrirCierre(logro, region.orden, 'campamento');
}

export function iniciarCierreRegion() {
  const modal = $('cierre-region');
  $('volver-a-ver-logro').onclick = () => {
    const cierre = cierreObtenido(estado.misionActual);
    if (cierre) abrirCierre(cierre.logro, cierre.orden, 'mision');
  };
  $('cierre-campamento').onclick = () => {
    modal.close();
    if (modal.dataset.consulta === 'true') return;
    abrirMapa(false);
    mostrarVista('campamento');
    abrirCatalogoLogros();
  };
  $('cierre-continuar').onclick = () => {
    modal.close();
    abrirMapa(true);
    mostrarVista('campamento', 'titulo-mapa');
  };
}

export function mostrarCierreRegion(resultado) {
  const mision = estado.misionActual;
  actualizarAccesoCierreRegion(mision);
  if (resultado.logro_nuevo && mision) {
    abrirCierre(resultado.logro_nuevo, Math.ceil(mision.numero_orden / 10));
  }
}
