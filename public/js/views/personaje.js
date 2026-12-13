// Muestra el personaje elegido en la entrada, la fogata, el mapa y la misión.

import { PERSONAJES } from '../config.js';
import { estado } from '../state/GameState.js';
import { $ } from '../utils/dom.js';

export function personajeActual() {
  return PERSONAJES[estado.personajeActual] ?? PERSONAJES[0];
}

export function iniciarSelectorPersonaje(alSeleccionar) {
  const plantilla = $('plantilla-personaje').content.firstElementChild;
  const personajes = [...PERSONAJES].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const tarjetas = personajes.map(personaje => {
    const tarjeta = plantilla.cloneNode(true);
    tarjeta.value = personaje.codigo;
    tarjeta.querySelector('img').src = personaje.imagen;
    tarjeta.querySelector('.personaje-opcion-nombre').textContent = personaje.nombre;
    tarjeta.onclick = () => alSeleccionar(personaje.codigo);
    return tarjeta;
  });
  $('selector-personaje').replaceChildren(...tarjetas);
}

export function marcarPersonajeEnSelector(codigo) {
  $('selector-personaje').querySelectorAll('button').forEach(tarjeta => {
    tarjeta.setAttribute('aria-pressed', String(tarjeta.value === codigo));
  });
}

export function aplicarPersonaje() {
  const personaje = personajeActual();
  ['icono-campamento', 'icono-mapa', 'icono-mision']
    .forEach(id => { $(id).src = personaje.imagen; });
  ['personaje-campamento', 'personaje-mapa']
    .forEach(id => { $(id).textContent = personaje.nombre; });
}

export function aplicarPersonajePorCodigo(codigo) {
  estado.personajeActual = Math.max(0, PERSONAJES.findIndex(p => p.codigo === codigo));
  aplicarPersonaje();
}
