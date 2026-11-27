import { ApiClient } from '../services/ApiClient.js';
import { estado } from '../state/GameState.js';
import { $ } from '../utils/dom.js';
import { mostrarVista } from './navegacion.js';

export function mostrarAccesoConstancia(progreso) {
  $('abrir-constancia').hidden = progreso?.misiones_completadas !== 30 || progreso?.logros?.length !== 3;
}

export function limpiarConstancia() {
  for (const id of ['constancia-nombre', 'constancia-resumen', 'constancia-fecha', 'constancia-error']) {
    $(id).textContent = '';
  }
  $('constancia-logros').replaceChildren();
  $('abrir-constancia').disabled = false;
}

export function iniciarConstancia() {
  $('abrir-constancia').onclick = async () => {
    const usuario = estado.usuario?.id_usuario;
    const boton = $('abrir-constancia');
    boton.disabled = true;
    $('constancia-error').textContent = '';
    try {
      const constancia = await ApiClient.post('/constancia', {});
      if (estado.usuario?.id_usuario !== usuario) return;
      $('constancia-nombre').textContent = constancia.nombre;
      $('constancia-resumen').textContent = `Completó las ${constancia.misiones_completadas} misiones de práctica SQL de QueryQuest.`;
      $('constancia-fecha').textContent = 'Emitida el ' + new Intl.DateTimeFormat('es-CL', { dateStyle: 'long' })
        .format(new Date(constancia.emitida_en.replace(' ', 'T')));
      const logros = constancia.logros.map(nombre => {
        const item = document.createElement('li');
        item.textContent = nombre;
        return item;
      });
      $('constancia-logros').replaceChildren(...logros);
      mostrarVista('constancia', 'titulo-constancia');
    } catch (error) {
      if (estado.usuario?.id_usuario === usuario) $('constancia-error').textContent = error.message;
    } finally {
      boton.disabled = false;
    }
  };
  $('volver-constancia').onclick = () => mostrarVista('campamento', 'titulo-campamento');
  $('imprimir-constancia').onclick = () => window.print();
}
