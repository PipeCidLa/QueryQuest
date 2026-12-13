// Entrada y registro comparten el formulario; cada modo valida solo sus campos.
import { estado } from '../state/GameState.js';
import { $, mostrarMensajeAuth } from '../utils/dom.js';
import { validarAcceso } from '../utils/validaciones.js';
import { mostrarVista, abrirMapa } from '../views/navegacion.js';
import {
  aplicarPersonajePorCodigo, iniciarSelectorPersonaje, marcarPersonajeEnSelector, personajeActual,
} from '../views/personaje.js';
import { ApiClient } from '../services/ApiClient.js';
import { AuthService } from '../services/AuthService.js';
import { MissionService } from '../services/MissionService.js';
import { ProgressService } from '../services/ProgressService.js';
import { renderHeader } from '../views/header.js';
import { renderMapa } from '../views/mapa.js';
import { abrirPanelDocente, iniciarSeguimiento, limpiarSeguimiento } from './seguimiento.js';
import { iniciarConstancia, limpiarConstancia } from '../views/constancia.js';

let registro = false;
let enviando = false;
let editandoPersonaje = false;
let seleccionPersonaje;
let abrirMisionDesdeMapa = () => {};
export function registrarAbrirMision(fn) { abrirMisionDesdeMapa = fn; }

function seleccionarPersonaje(codigo) {
  seleccionPersonaje = codigo;
  marcarPersonajeEnSelector(codigo);
}

function abrirSelectorPersonaje(editar = false) {
  editandoPersonaje = editar;
  seleccionarPersonaje(personajeActual().codigo);
  $('titulo-personaje').textContent = editar ? 'Cambiar personaje' : 'Elige tu personaje';
  $('volver-entrada').textContent = editar ? 'Cancelar' : '← Volver';
  $('comenzar').textContent = editar ? 'Guardar' : 'Entrar al campamento';
  mostrarMensajeAuth('');
  mostrarVista('personaje', 'titulo-personaje');
}

function volverDelSelector() {
  mostrarMensajeAuth('');
  if (editandoPersonaje) mostrarVista('campamento', 'cambiar-personaje');
  else mostrarVista('menu', 'titulo-menu');
}

function mostrarPassword(visible) {
  $('password').type = visible ? 'text' : 'password';
  $('alternar-password').setAttribute('aria-pressed', String(visible));
}

function cambiarModo(crearCuenta) {
  registro = crearCuenta;
  $('campos-registro').hidden = !registro;
  $('nombre-usuario').maxLength = registro ? 15 : 60;
  $('nombre-visible').required = registro;
  $('correo').required = registro;
  $('password').autocomplete = registro ? 'new-password' : 'current-password';
  mostrarPassword(false);
  $('boton-acceso').textContent = registro ? 'Crear mi cuenta' : 'Iniciar sesión';
  $('boton-registro').textContent = registro ? 'Inicia sesión' : 'Crea tu cuenta';
  $('texto-alternar-acceso').textContent = registro ? '¿Ya tienes cuenta?' : '¿Primera vez en el reino?';
  $('descripcion-acceso').textContent = registro
    ? 'Crea tu cuenta y guarda tu progreso.'
    : 'Ingresa con tu usuario y contraseña para continuar tu aventura.';
  limpiarErrores();
  mostrarMensajeAuth('');
  $('nombre-usuario').focus();
}

function limpiarErrores() {
  ['nombre-usuario', 'password', 'nombre-visible', 'correo'].forEach(id => $(id).removeAttribute('aria-invalid'));
}

async function irAlInicioDeSesion() {
  if (estado.usuario.rol === 'docente') {
    $('jugador-cabecera').textContent = estado.usuario.nombre_visible;
    mostrarVista('docente', 'titulo-docente');
    await abrirPanelDocente(estado.usuario.nombre_visible);
    return;
  }
  aplicarPersonajePorCodigo(estado.usuario.personaje);
  await irAlCampamento();
}

async function irAlCampamento() {
  await MissionService.cargarRegiones();
  await ProgressService.refrescar();
  renderHeader();
  renderMapa(abrirMisionDesdeMapa);
  abrirMapa(true);
  mostrarVista('campamento', 'titulo-campamento');
}

async function enviarAcceso(evento) {
  evento.preventDefault();
  if (enviando) return;
  limpiarErrores();
  const datos = {
    nombre_usuario: $('nombre-usuario').value.trim(),
    password: $('password').value,
    nombre_visible: $('nombre-visible').value.trim().replace(/\s+/g, ' '),
    correo: $('correo').value.trim(),
    personaje: personajeActual().codigo,
  };
  const error = validarAcceso(datos, registro);
  if (error) {
    mostrarMensajeAuth(error.mensaje, 'error');
    $(error.campo).setAttribute('aria-invalid', 'true');
    $(error.campo).focus();
    return;
  }

  enviando = true;
  mostrarPassword(false);
  $('boton-acceso').disabled = true;
  $('boton-registro').setAttribute('aria-disabled', 'true');
  $('formulario-entrada').setAttribute('aria-busy', 'true');
  mostrarMensajeAuth(registro ? 'Creando tu cuenta…' : 'Comprobando tus datos…');
  try {
    if (registro) {
      await AuthService.registrar(datos);
      aplicarPersonajePorCodigo(estado.usuario.personaje);
      abrirSelectorPersonaje();
    } else {
      await AuthService.login(datos);
      await irAlInicioDeSesion();
      mostrarMensajeAuth('');
    }
  } catch (error) {
    const mensaje = !registro && error.status === 401
      ? 'Usuario o contraseña incorrectos.'
      : error.message;
    mostrarMensajeAuth(mensaje, 'error');
  } finally {
    enviando = false;
    $('boton-acceso').disabled = false;
    $('boton-registro').removeAttribute('aria-disabled');
    $('formulario-entrada').removeAttribute('aria-busy');
  }
}

async function guardarPersonaje() {
  const controles = ['comenzar', 'volver-entrada', 'selector-personaje'];
  controles.forEach(id => { $(id).disabled = true; });
  mostrarMensajeAuth('Guardando personaje…');
  try {
    const { usuario } = await ApiClient.patch('/usuarios/me', { personaje: seleccionPersonaje });
    estado.usuario = usuario;
    aplicarPersonajePorCodigo(usuario.personaje);
    if (editandoPersonaje) {
      estado.progreso.personajeCodigo = usuario.personaje;
      mostrarVista('campamento', 'cambiar-personaje');
    } else {
      await irAlCampamento();
    }
    mostrarMensajeAuth('');
  } catch (error) {
    mostrarMensajeAuth(error.message, 'error');
  } finally {
    controles.forEach(id => { $(id).disabled = false; });
  }
}

async function cerrarSesion() {
  try {
    await AuthService.logout();
    limpiarSeguimiento();
    limpiarConstancia();
    $('password').value = '';
    cambiarModo(false);
    mostrarVista('menu', 'titulo-menu');
  } catch (error) {
    alert(error.message);
  }
}

export function initEntrada() {
  $('formulario-entrada').onsubmit = enviarAcceso;
  $('boton-registro').onclick = evento => {
    evento.preventDefault();
    if (!enviando) cambiarModo(!registro);
  };
  $('alternar-password').onclick = () => mostrarPassword($('password').type === 'password');
  $('cambiar-personaje').onclick = () => abrirSelectorPersonaje(true);
  $('volver-entrada').onclick = volverDelSelector;
  iniciarSelectorPersonaje(seleccionarPersonaje);
  $('comenzar').onclick = guardarPersonaje;
  $('cerrar-sesion').onclick = cerrarSesion;
  iniciarSeguimiento();
  iniciarConstancia();
}

export async function restaurarEntrada() {
  try {
    if (await AuthService.restaurar()) {
      await irAlInicioDeSesion();
    }
  } catch (error) {
    mostrarMensajeAuth(error.message, 'error');
  }
}
