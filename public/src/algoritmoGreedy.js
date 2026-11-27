// Algoritmo alternativo: Greedy por densidad de utilidad
(function (global) {
  'use strict';

  const evaluadorBase = (global.RoadToFest && global.RoadToFest.evaluador) ||
    (typeof require === 'function' ? require('./evaluador.js') : null);

  class AlgoritmoGreedy {
    static ordenarPorHorario(ruta) {
      return [...ruta].sort((a, b) => {
        if (a.minutoInicio !== b.minutoInicio) return a.minutoInicio - b.minutoInicio;
        return String(a.id).localeCompare(String(b.id));
      });
    }

    // También la usa el recocido como solución inicial
    static construirSolucionVoraz(candidatos, fnUtilidad, fnCaminata, alpha = 0.4) {
      const ruta = [];
      let anterior = null;
      let iteraciones = 0;
      let restantes = [...candidatos].sort((a, b) => a.minutoInicio - b.minutoInicio);

      while (restantes.length > 0) {
        iteraciones++;

        // Compatibles con el último elegido
        const compatibles = restantes.filter((c) =>
          !anterior || anterior.minutoFin + fnCaminata(anterior.escenarioId, c.escenarioId) <= c.minutoInicio
        );
        if (compatibles.length === 0) break;

        // Ventana: los que se solapan con el primero en terminar
        const primerFin = Math.min(...compatibles.map((c) => c.minutoFin));
        const ventana = compatibles.filter((c) => c.minutoInicio < primerFin);
        const grupo = ventana.length > 0 ? ventana : compatibles;

        // Se elige el de mayor densidad Ui / (di + alpha * T)
        const densidad = (c) => {
          const traslado = anterior ? fnCaminata(anterior.escenarioId, c.escenarioId) : 0;
          return fnUtilidad(c) / (c.duracion + alpha * traslado + 0.0001);
        };
        grupo.sort((a, b) => densidad(b) - densidad(a));

        const elegido = grupo[0];
        ruta.push(elegido);
        anterior = elegido;

        restantes = restantes.filter((c) =>
          c.id !== elegido.id &&
          c.minutoInicio >= anterior.minutoFin + fnCaminata(anterior.escenarioId, c.escenarioId)
        );
      }

      return { ruta: this.ordenarPorHorario(ruta), iteraciones };
    }

    static ejecutar(candidatos, opciones = {}) {
      const fnUtilidad = opciones.calcularUtilidad || evaluadorBase.calcularUtilidad;
      const fnCaminata = opciones.obtenerTiempoCaminata || evaluadorBase.obtenerTiempoCaminata;
      const fnEvaluar = opciones.evaluarItinerario || evaluadorBase.evaluarItinerario;
      const alpha = opciones.alpha ?? 0.4;

      const listaCandidatos = [...new Map((candidatos || []).map((c) => [c.id, c])).values()];

      if (listaCandidatos.length === 0) {
        return {
          itinerario: [],
          evaluacion: fnEvaluar([]),
          excluidos: [],
          heuristica: 'Greedy',
          estadisticas: { iteraciones: 0, evaluaciones: 1 }
        };
      }

      const { ruta, iteraciones } = this.construirSolucionVoraz(listaCandidatos, fnUtilidad, fnCaminata, alpha);
      const idsFinales = new Set(ruta.map((c) => c.id));

      return {
        itinerario: ruta,
        evaluacion: fnEvaluar(ruta),
        excluidos: listaCandidatos
          .filter((c) => !idsFinales.has(c.id))
          .map((concierto) => ({
            concierto,
            motivo: evaluadorBase.explicarExclusion(concierto, ruta, fnCaminata, 'Greedy')
          })),
        heuristica: 'Greedy',
        estadisticas: { iteraciones, evaluaciones: 1 }
      };
    }
  }

  const algoritmoGreedy = (candidatos, opciones) => AlgoritmoGreedy.ejecutar(candidatos, opciones);

  global.RoadToFest = Object.assign(global.RoadToFest || {}, { AlgoritmoGreedy, algoritmoGreedy });
  global.AlgoritmoGreedy = AlgoritmoGreedy;
  global.algoritmoGreedy = algoritmoGreedy;
  if (typeof module === 'object' && module.exports) module.exports = { AlgoritmoGreedy, algoritmoGreedy };
})(typeof window !== 'undefined' ? window : globalThis);
