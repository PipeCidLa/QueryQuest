// Carga regiones y misiones; envía consultas y conserva su resultado.

import { ApiClient } from './ApiClient.js';
import { estado } from '../state/GameState.js';
import { Mission } from '../models/Mission.js';
import { AttemptResult } from '../models/AttemptResult.js';

export const MissionService = {
  async cargarRegiones() {
    estado.regiones = await ApiClient.get('/regiones');
    return estado.regiones;
  },

  async abrir(idMision) {
    const dto = await ApiClient.get(`/misiones/${idMision}`);
    return new Mission(dto);
  },

  async consultarAyuda(idMision) {
    const { ayuda } = await ApiClient.get(`/misiones/${idMision}/ayuda`);
    return ayuda;
  },

  async ejecutar(consulta, mision = estado.misionActual) {
    if (!mision) throw new Error('No hay misión abierta.');
    const dto = await ApiClient.post(
      `/misiones/${mision.id_mision}/ejecutar`,
      { consulta, id_version: mision.id_version }
    );
    if (estado.misionActual === mision) {
      estado.siguienteMisionId = dto.hay_siguiente ? dto.siguiente_mision_id ?? null : null;
    }
    return new AttemptResult(dto);
  },

  // Devuelve la siguiente misión disponible tras completar la actual, si existe.
  buscarSiguiente() {
    const idActual = estado.misionActual?.id_mision;
    if (!idActual) return null;
    const planas = estado.regiones.flatMap(r => r.misiones);
    const idx = planas.findIndex(m => m.id_mision === idActual);
    if (idx < 0) return null;
    const siguiente = planas[idx + 1];
    return siguiente && siguiente.estado_usuario !== 'bloqueada' ? siguiente : null;
  },
};
