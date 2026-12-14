import { ESTADOS_MISION } from '../config.js';
import { estado } from '../state/GameState.js';
import { $ } from '../utils/dom.js';

const BANDERAS = {
  inicial: 'bandera1.png',
  intermedio: 'bandera2.png',
  aplicacion: 'bandera3.png',
};
let regionSeleccionada = null;

function pintarMisiones(region, abrirMision, enfocar) {
  regionSeleccionada = region.id_region;
  $('region-detalle').hidden = false;
  $('titulo-region').textContent = region.nombre;
  $('descripcion-region').textContent = region.descripcion;
  const lista = $('lista-misiones');
  lista.replaceChildren();
  if (!region.misiones.length) {
    const aviso = document.createElement('p');
    aviso.textContent = 'Has abierto el camino a esta región. Sus misiones estarán disponibles más adelante.';
    lista.append(aviso);
  }
  region.misiones.forEach(mision => {
    const boton = document.createElement('button');
    boton.className = 'mision';
    boton.type = 'button';
    boton.dataset.misionId = mision.id_mision;
    boton.dataset.estado = mision.estado_usuario;
    boton.disabled = mision.estado_usuario === ESTADOS_MISION.BLOQUEADA;
    const numero = document.createElement('span');
    numero.className = 'numero-mision';
    numero.textContent = String(mision.numero_orden).padStart(2, '0');
    if (mision.estado_usuario === 'disponible') boton.setAttribute('aria-current', 'step');
    const titulo = document.createElement('strong');
    titulo.textContent = mision.titulo;
    const situacion = document.createElement('small');
    situacion.className = 'mision-estado';
    situacion.textContent = mision.completada ? '✓ Completada' : boton.disabled ? 'Bloqueada' : 'Disponible';
    boton.append(numero, titulo, situacion);
    boton.onclick = () => abrirMision(mision.id_mision);
    lista.append(boton);
  });
  $('ruta-misiones').querySelectorAll('button').forEach(boton => {
    boton.setAttribute('aria-expanded', String(Number(boton.dataset.regionId) === region.id_region));
  });
  if (enfocar) $('titulo-region').focus();
}

export function renderMapa(abrirMision) {
  const ruta = $('ruta-misiones');
  ruta.replaceChildren();
  const siguienteRegion = estado.regiones.find(region => region.misiones.some(mision => mision.estado_usuario === 'disponible'))
    ?? estado.regiones.find(region => region.desbloqueada && region.completadas < 10);
  $('ayuda-mapa').textContent = siguienteRegion
    ? 'Selecciona la región con la bandera para ver sus misiones. Cada misión completada abre la siguiente.'
    : 'Selecciona una región para volver a practicar sus misiones.';
  estado.regiones.forEach(region => {
    const grupo = document.createElement('div');
    grupo.className = 'grupo nodo-region';
    grupo.dataset.nivel = region.nivel;
    grupo.classList.toggle('grupo--completada', region.completadas >= 10);
    const boton = document.createElement('button');
    boton.className = 'region';
    boton.type = 'button';
    boton.dataset.regionId = region.id_region;
    const actual = region.id_region === siguienteRegion?.id_region;
    if (actual) {
      grupo.classList.add('grupo--actual');
      boton.setAttribute('aria-current', 'location');
    }
    boton.disabled = !region.desbloqueada;
    boton.setAttribute('aria-controls', 'region-detalle');
    boton.setAttribute('aria-expanded', String(region.id_region === regionSeleccionada));
    const banderin = document.createElement('span');
    banderin.className = 'banderin';
    const icono = document.createElement('img');
    icono.className = 'mapa-icono banderin-grafico';
    icono.src = `assets/mapa/${BANDERAS[region.nivel] ?? BANDERAS.inicial}`;
    icono.alt = '';
    banderin.append(icono);
    const nombre = document.createElement('strong');
    nombre.textContent = region.nombre;
    const avance = document.createElement('small');
    avance.textContent = !region.desbloqueada ? 'Bloqueada'
      : !region.misiones.length ? 'Camino abierto · Próximamente'
        : `${region.completadas} / 10 misiones`;
    const rotulo = document.createElement('span');
    rotulo.className = 'region-rotulo etiqueta-region';
    if (region.completadas >= 10 && region.desbloqueada) {
      const marca = document.createElement('span');
      marca.setAttribute('aria-hidden', 'true');
      marca.textContent = '✓ ';
      avance.prepend(marca);
    }
    rotulo.append(nombre, avance);
    boton.append(banderin, rotulo);
    if (actual && region.misiones.length) {
      const indicacion = document.createElement('span');
      indicacion.className = 'region-accion';
      indicacion.textContent = region.completadas === 0 ? 'Comenzar aquí →' : 'Continuar aquí →';
      rotulo.append(indicacion);
    }
    boton.onclick = () => pintarMisiones(region, abrirMision, true);
    grupo.append(boton);
    ruta.append(grupo);
  });
  const seleccionada = estado.regiones.find(r => r.id_region === regionSeleccionada && r.desbloqueada);
  if (seleccionada) pintarMisiones(seleccionada, abrirMision, false);
  else $('region-detalle').hidden = true;
}
