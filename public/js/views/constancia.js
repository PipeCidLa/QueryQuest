import { ApiClient } from '../services/ApiClient.js';
import { estado } from '../state/GameState.js';
import { $ } from '../utils/dom.js';
import { actualizarInsignia } from './logros.js';
import { mostrarVista } from './navegacion.js';

const regionesPorLogro = new Map([
  ['El archivo en orden', { codigo: 'archivo', nombre: 'Archivo de Tabularia' }],
  ['Provisiones listas', { codigo: 'almacen', nombre: 'Almacén del Paso' }],
  ['El cauce recuperado', { codigo: 'sierra', nombre: 'Sierra de Vetatabla' }],
]);

const numerosRomanos = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
  [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
  [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
];

const formatoXp = new Intl.NumberFormat('es-CL');
const camposConstancia = [
  'constancia-nombre', 'constancia-resumen', 'constancia-fecha', 'constancia-error',
  'constancia-misiones', 'constancia-xp', 'constancia-regiones', 'constancia-sello-misiones',
];

function aRomano(numero) {
  let texto = '';
  for (const [valor, letra] of numerosRomanos) {
    texto += letra.repeat(Math.floor(numero / valor));
    numero %= valor;
  }
  return texto;
}

function renderFecha(emitidaEn) {
  // La fecha de MariaDB representa el día de emisión local.
  const [fecha] = emitidaEn.split(/[ T]/);
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const etiqueta = $('constancia-fecha');
  etiqueta.dateTime = fecha;
  etiqueta.textContent = ['Valparaíso', aRomano(dia), aRomano(mes), aRomano(anio)].join(' · ');
}

function tarjetaLogro(nombre) {
  const item = document.createElement('li');
  const icono = document.createElement('img');
  icono.alt = '';
  icono.width = 40;
  icono.height = 44;
  actualizarInsignia(icono, nombre);

  const contenido = document.createElement('div');
  const titulo = document.createElement('strong');
  titulo.textContent = nombre;
  contenido.append(titulo);

  const region = regionesPorLogro.get(nombre);
  if (region) {
    const datos = estado.regiones.find(({ codigo }) => codigo === region.codigo);
    const detalle = document.createElement('span');
    detalle.textContent = datos
      ? region.nombre + ' (' + datos.completadas + '/' + datos.misiones.length + ')'
      : region.nombre;
    contenido.append(detalle);
  }

  item.append(icono, contenido);
  return item;
}

function renderConstancia(constancia) {
  const hechas = constancia.misiones_completadas;
  const total = estado.progreso.total_misiones;
  const misiones = hechas + ' / ' + total;
  $('constancia-nombre').textContent = constancia.nombre;
  $('constancia-resumen').textContent = 'Por resolver con éxito las ' + hechas
    + ' misiones progresivas de práctica SQL y restituir el flujo de las tres regiones de Tabularia.';
  $('constancia-misiones').textContent = misiones;
  $('constancia-xp').textContent = formatoXp.format(estado.progreso.xp_total);
  $('constancia-regiones').textContent = constancia.logros.length + ' / ' + estado.regiones.length;
  $('constancia-sello-misiones').textContent = misiones;
  $('constancia-logros').replaceChildren(...constancia.logros.map(tarjetaLogro));
  renderFecha(constancia.emitida_en);
}

export function mostrarAccesoConstancia(progreso) {
  $('abrir-constancia').hidden = progreso?.misiones_completadas !== 30 || progreso?.logros?.length !== 3;
}

export function limpiarConstancia() {
  camposConstancia.forEach(id => { $(id).textContent = ''; });
  $('constancia-fecha').removeAttribute('datetime');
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
      renderConstancia(constancia);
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
