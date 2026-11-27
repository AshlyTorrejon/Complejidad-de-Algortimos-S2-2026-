// Utilidad, tiempos de caminata y función objetivo F(S)
(function (global) {
  'use strict';

  const datos = (global.RoadToFest && global.RoadToFest.datos) ||
    (typeof require === 'function' ? require('./datosFestival.js') : null);
  if (!datos) throw new Error('evaluador.js necesita que datosFestival.js se cargue antes.');

  const { MATRIZ_TIEMPOS, PESOS_PRIORIDAD, PARAMETROS } = datos;

  // Ui = pi * wi
  function calcularUtilidad(concierto) {
    const p = concierto.afinidad ?? 50;
    const w = PESOS_PRIORIDAD[concierto.prioridad] ?? 1.0;
    return Number((p * w).toFixed(2));
  }

  function obtenerTiempoCaminata(escenarioA, escenarioB) {
    if (!escenarioA || !escenarioB) return 0;
    return MATRIZ_TIEMPOS[escenarioA]?.[escenarioB] ?? 0;
  }

  function formatearMinutosAHora(minutosTotales) {
    const horas = Math.floor(minutosTotales / 60) % 24;
    const minutos = minutosTotales % 60;
    return `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}`;
  }

  // fi + T(ei, ej) <= sj
  function esTransicionFactible(a, b) {
    return a.minutoFin + obtenerTiempoCaminata(a.escenarioId, b.escenarioId) <= b.minutoInicio;
  }

  // F(S) = suma de Ui - lambda * caminata - mu * minutos de choque
  function evaluarItinerario(itinerario, opciones = {}) {
    const lambda = opciones.lambda ?? PARAMETROS.lambda;
    const mu = opciones.mu ?? PARAMETROS.mu;

    if (!itinerario || itinerario.length === 0) {
      return {
        itinerario: [], utilidadBruta: 0, caminataTotal: 0, minutosConflicto: 0,
        cantidadConflictos: 0, esperaTotal: 0, puntaje: 0, esFactible: true, transiciones: []
      };
    }

    const ordenado = [...itinerario].sort((a, b) => a.minutoInicio - b.minutoInicio);

    let utilidadBruta = 0;
    let caminataTotal = 0;
    let minutosConflicto = 0;
    let cantidadConflictos = 0;
    let esperaTotal = 0;
    const transiciones = [];

    for (const c of ordenado) utilidadBruta += calcularUtilidad(c);

    for (let i = 0; i < ordenado.length - 1; i++) {
      const actual = ordenado[i];
      const siguiente = ordenado[i + 1];
      const caminata = obtenerTiempoCaminata(actual.escenarioId, siguiente.escenarioId);
      const llegadaMinima = actual.minutoFin + caminata;
      const solapamiento = llegadaMinima - siguiente.minutoInicio;
      const hayConflicto = solapamiento > 0;
      const espera = hayConflicto ? 0 : -solapamiento;

      caminataTotal += caminata;
      if (hayConflicto) {
        minutosConflicto += solapamiento;
        cantidadConflictos++;
      } else {
        esperaTotal += espera;
      }

      transiciones.push({
        desde: actual,
        hacia: siguiente,
        caminata,
        llegadaMinima,
        llegadaMinimaHora: formatearMinutosAHora(llegadaMinima),
        solapamiento,
        espera,
        hayConflicto
      });
    }

    const puntaje = Number((utilidadBruta - lambda * caminataTotal - mu * minutosConflicto).toFixed(1));

    return {
      itinerario: ordenado,
      utilidadBruta: Number(utilidadBruta.toFixed(1)),
      caminataTotal,
      minutosConflicto,
      cantidadConflictos,
      esperaTotal,
      puntaje,
      esFactible: cantidadConflictos === 0,
      transiciones
    };
  }

  // Motivo por el que un concierto quedó fuera de la ruta
  function explicarExclusion(concierto, rutaFinal, fnCaminata = obtenerTiempoCaminata, heuristica = 'la heurística') {
    const ordenada = [...rutaFinal].sort((a, b) => a.minutoInicio - b.minutoInicio);

    for (const elegido of ordenada) {
      if (elegido.minutoInicio < concierto.minutoFin && concierto.minutoInicio < elegido.minutoFin) {
        return `Se superpone con ${elegido.artista} (${elegido.horaInicio}–${elegido.horaFin} en ${elegido.escenarioId}), que quedó en tu ruta.`;
      }
      const primero = elegido.minutoInicio <= concierto.minutoInicio ? elegido : concierto;
      const segundo = primero === elegido ? concierto : elegido;
      const caminata = fnCaminata(primero.escenarioId, segundo.escenarioId);
      const llegada = primero.minutoFin + caminata;
      if (llegada > segundo.minutoInicio) {
        return `No alcanzas a llegar: ${primero.artista} termina a las ${primero.horaFin} en ${primero.escenarioId} y caminar a ${segundo.escenarioId} toma ${caminata} min (llegarías a las ${formatearMinutosAHora(llegada)}, ${llegada - segundo.minutoInicio} min tarde a ${segundo.artista}).`;
      }
    }
    return `Criterio de optimización: ${heuristica} obtuvo un mayor puntaje F(S) sin este artista.`;
  }

  const evaluador = {
    calcularUtilidad,
    obtenerTiempoCaminata,
    formatearMinutosAHora,
    esTransicionFactible,
    evaluarItinerario,
    explicarExclusion
  };

  global.RoadToFest = Object.assign(global.RoadToFest || {}, { evaluador });
  if (typeof module === 'object' && module.exports) module.exports = evaluador;
})(typeof window !== 'undefined' ? window : globalThis);
