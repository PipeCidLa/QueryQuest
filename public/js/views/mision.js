// Muestra la consigna, la estructura de tablas, las pistas y los resultados.

import { prepararBienvenidaMision } from './bienvenida_mision.js';
import { prepararAyudaMision } from './ayuda_mision.js';
import { actualizarAccesoCierreRegion } from './cierre_region.js';
import { estado } from '../state/GameState.js';
import { $, crearTabla, mostrarMensaje, reiniciarResultado } from '../utils/dom.js';
import { mostrarVista } from './navegacion.js';

function pintarObjetivo(mision) {
  const identificadores = new Set(mision.tablas.flatMap(({ nombre, columnas }) => [
    nombre, ...columnas.map(([columna]) => columna),
  ]).map(identificador => identificador.toLowerCase()));
  const partes = (mision.consigna ?? '').split(/([\p{L}\p{M}\p{N}_]+)/u);
  $('objetivo').replaceChildren(...partes.map(parte => {
    if (!identificadores.has(parte.toLowerCase())) return parte;
    const codigo = document.createElement('code');
    codigo.textContent = parte;
    return codigo;
  }));
}

function crearTablaMision(encabezados, filas) {
  const contenedor = document.createElement('div');
  contenedor.className = 'mision-tabla';
  contenedor.append(crearTabla(encabezados, filas));
  return contenedor;
}

function pintarGuia(contexto) {
  const historia = contexto ?? '';
  const dialogo = historia.match(/^(\p{Lu}[\p{L}\p{M}]+):\s*/u);
  const nombre = dialogo?.[1] ?? historia.match(/\b(?:Mara|Elia|Darío)\b/u)?.[0];
  const locutor = $('guia-locutor');
  locutor.hidden = !nombre;
  locutor.textContent = nombre ?? '';
  $('historia').textContent = historia.slice(dialogo?.[0].length ?? 0);
}

export function pintarMisionEnPantalla(mision) {
  $('etapa').textContent = `${mision.nivel} · Misión ${String(mision.numero_orden).padStart(2, '0')}`;
  $('titulo-mision').textContent = 'Misión: ' + mision.titulo;
  pintarGuia(mision.contexto_narrativo);
  pintarObjetivo(mision);
  $('sql').value = '';
  $('ejecutar').disabled = false;
  const tablas = $('tabla-datos');
  tablas.replaceChildren();
  mision.tablas.forEach(tabla => {
    const titulo = document.createElement('h3');
    titulo.textContent = tabla.nombre;
    const resumen = tabla.columnas.map(([nombre, tipo, admiteNull]) => [nombre, describirTipo(tipo), admiteNull === 'Sí' ? 'No' : 'Sí']);
    const detalle = document.createElement('details');
    detalle.className = 'tipos-tecnicos';
    const etiqueta = document.createElement('summary');
    etiqueta.textContent = 'Ver tipos SQL';
    detalle.append(etiqueta, crearTablaMision(['Columna', 'Tipo SQL', 'Admite NULL'], tabla.columnas));
    tablas.append(titulo, crearTablaMision(['Columna', 'Tipo de dato', 'Dato obligatorio'], resumen), detalle);
  });

  $('texto-pista').textContent = mision.pista;
  $('texto-pista').hidden = true;
  $('pista').textContent = 'Ver pista';
  $('pista').setAttribute('aria-expanded', 'false');

  reiniciarResultado();
  actualizarAccesoCierreRegion(mision);
  mostrarVista('mision', 'titulo-mision');
  prepararBienvenidaMision(mision);
  prepararAyudaMision(mision);
}

export function pintarResultado(resultado) {
  if (!resultado.columnas.length) {
    $('resultado').replaceChildren();
    return;
  }
  $('resultado').append(crearTablaMision(resultado.columnas, resultado.filas));
}

export function pintarMensajeResultado(resultado) {
  const ok = resultado.estado === 'correcto';
  mostrarMensaje(resultado.retroalimentacion, ok ? 'ok' : 'error');
}

export function alternarPistaUI() {
  const texto = $('texto-pista');
  texto.hidden = !texto.hidden;
  $('pista').textContent = texto.hidden ? 'Ver pista' : 'Ocultar pista';
  $('pista').setAttribute('aria-expanded', String(!texto.hidden));
}

export function limpiarEditorUI() {
  $('sql').value = '';
  reiniciarResultado();
  $('sql').focus();
}

export function mostrarBotonSiguiente(visible) {
  $('siguiente').hidden = !visible;
}

export function seleccionarMisionActiva(id) {
  return estado.regiones
    .flatMap(r => r.misiones)
    .find(m => m.id_mision === id) ?? null;
}
function describirTipo(tipo) {
  const sql = tipo.toLowerCase();
  const texto = sql.match(/^varchar\((\d+)\)/);
  if (texto) return `Texto (hasta ${texto[1]} caracteres)`;
  if (/^(smallint|int|bigint|tinyint)/.test(sql)) {
    return (sql.startsWith('smallint') ? 'Entero pequeño' : 'Entero') + (sql.includes('unsigned') ? ' no negativo' : '');
  }
  if (/^(decimal|float|double)/.test(sql)) return 'Número decimal';
  return tipo;
}
