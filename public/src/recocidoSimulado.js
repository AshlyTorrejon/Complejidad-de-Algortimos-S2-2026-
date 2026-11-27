// Recocido simulado: parte de la ruta del Greedy y busca una mejor
(function (global) {
  'use strict';

  const raiz = global.RoadToFest || {};
  const datos = raiz.datos || (typeof require === 'function' ? require('./datosFestival.js') : null);
  const evaluadorBase = raiz.evaluador || (typeof require === 'function' ? require('./evaluador.js') : null);
  const greedy = raiz.AlgoritmoGreedy ||
    (typeof require === 'function' ? require('./algoritmoGreedy.js').AlgoritmoGreedy : null);

  if (!datos || !evaluadorBase || !greedy) {
    throw new Error('recocidoSimulado.js necesita datosFestival.js, evaluador.js y algoritmoGreedy.js cargados antes.');
  }

  // Números aleatorios con semilla (mulberry32), así el resultado se puede repetir
  function crearGenerador(semilla) {
    if (semilla === null || semilla === undefined) return Math.random;
    let estado = semilla >>> 0;
    return function aleatorio() {
      estado = (estado + 0x6D2B79F5) >>> 0;
      let t = estado;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Ruleta: elige según el peso de cada elemento
  function elegirPonderado(lista, fnPeso, azar) {
    const pesos = lista.map((x) => Math.max(fnPeso(x), 1e-9));
    const total = pesos.reduce((s, p) => s + p, 0);
    let r = azar() * total;
    for (let i = 0; i < lista.length; i++) {
      r -= pesos[i];
      if (r <= 0) return lista[i];
    }
    return lista[lista.length - 1];
  }

  function ordenarPorHorario(ruta) {
    return [...ruta].sort((a, b) => {
      if (a.minutoInicio !== b.minutoInicio) return a.minutoInicio - b.minutoInicio;
      return String(a.id).localeCompare(String(b.id));
    });
  }

  function contieneConflicto(ruta, fnCaminata) {
    const ordenada = ordenarPorHorario(ruta);
    for (let i = 0; i < ordenada.length - 1; i++) {
      const actual = ordenada[i];
      const siguiente = ordenada[i + 1];
      if (actual.minutoFin + fnCaminata(actual.escenarioId, siguiente.escenarioId) > siguiente.minutoInicio) return true;
    }
    return false;
  }

  function cabeEnRuta(concierto, rutaOrdenada, fnCaminata) {
    let anterior = null;
    let siguiente = null;
    for (const c of rutaOrdenada) {
      if (c.minutoInicio <= concierto.minutoInicio) anterior = c;
      else { siguiente = c; break; }
    }
    if (anterior && anterior.minutoFin + fnCaminata(anterior.escenarioId, concierto.escenarioId) > concierto.minutoInicio) return false;
    if (siguiente && concierto.minutoFin + fnCaminata(concierto.escenarioId, siguiente.escenarioId) > siguiente.minutoInicio) return false;
    return true;
  }

  // Si dos conciertos chocan se elimina el de menor utilidad
  function repararSolucion(ruta, fnUtilidad, fnCaminata) {
    const reparada = ordenarPorHorario([...new Map(ruta.map((c) => [c.id, c])).values()]);
    let eliminados = 0;
    let i = 0;
    while (i < reparada.length - 1) {
      const actual = reparada[i];
      const siguiente = reparada[i + 1];
      if (actual.minutoFin + fnCaminata(actual.escenarioId, siguiente.escenarioId) > siguiente.minutoInicio) {
        const eliminarActual = fnUtilidad(siguiente) > fnUtilidad(actual);
        reparada.splice(eliminarActual ? i : i + 1, 1);
        eliminados++;
        if (eliminarActual && i > 0) i--;
      } else {
        i++;
      }
    }
    return { ruta: reparada, eliminados };
  }

  // Vecinos: inserción, intercambio o split. El concierto que sale se elige con
  // ruleta 1/Ui (es más probable que salga uno de baja utilidad)
  const OPERADORES = ['insercion', 'intercambio', 'division'];

  function crearVecino(idsActivos, candidatos, fnUtilidad, fnCaminata, azar) {
    const vecino = new Set(idsActivos);
    const dentro = candidatos.filter((c) => vecino.has(c.id));
    const fuera = candidatos.filter((c) => !vecino.has(c.id));

    if (fuera.length === 0) return { ids: vecino, operador: 'ninguno' };

    let operador = OPERADORES[Math.floor(azar() * OPERADORES.length)];
    if (dentro.length === 0) operador = 'insercion';

    const rutaDentro = ordenarPorHorario(dentro);
    const pesoBajaUtilidad = (c) => 1 / fnUtilidad(c);

    if (operador === 'insercion') {
      // Inserción
      const aptos = fuera.filter((c) => cabeEnRuta(c, rutaDentro, fnCaminata));
      const elegido = aptos.length > 0
        ? elegirPonderado(aptos, fnUtilidad, azar)
        : fuera[Math.floor(azar() * fuera.length)];
      vecino.add(elegido.id);
    } else if (operador === 'intercambio') {
      // Intercambio 1 a 1
      const quitar = elegirPonderado(dentro, pesoBajaUtilidad, azar);
      vecino.delete(quitar.id);
      vecino.add(fuera[Math.floor(azar() * fuera.length)].id);
    } else {
      // Split 1 a 2
      const quitar = elegirPonderado(dentro, pesoBajaUtilidad, azar);
      vecino.delete(quitar.id);
      let ruta = rutaDentro.filter((c) => c.id !== quitar.id);
      let agregados = 0;
      for (let k = 0; k < 2; k++) {
        const aptos = fuera.filter((c) => !vecino.has(c.id) && cabeEnRuta(c, ruta, fnCaminata));
        if (aptos.length === 0) break;
        const elegido = elegirPonderado(aptos, fnUtilidad, azar);
        vecino.add(elegido.id);
        ruta = ordenarPorHorario([...ruta, elegido]);
        agregados++;
      }
      if (agregados === 0) {
        const restantes = fuera.filter((c) => c.id !== quitar.id);
        for (let k = 0; k < 2 && restantes.length > 0; k++) {
          const idx = Math.floor(azar() * restantes.length);
          vecino.add(restantes.splice(idx, 1)[0].id);
        }
      }
    }

    return { ids: vecino, operador };
  }

  function rutaDesdeIds(ids, candidatos) {
    return ordenarPorHorario(candidatos.filter((c) => ids.has(c.id)));
  }

  function recocidoSimulado(candidatos, opciones = {}) {
    const fnUtilidad = opciones.calcularUtilidad || evaluadorBase.calcularUtilidad;
    const fnCaminata = opciones.obtenerTiempoCaminata || evaluadorBase.obtenerTiempoCaminata;
    const fnEvaluar = opciones.evaluarItinerario || evaluadorBase.evaluarItinerario;
    const base = datos.PARAMETROS_RECOCIDO;

    const parametros = {
      temperaturaInicial: opciones.temperaturaInicial ?? base.temperaturaInicial,
      temperaturaMinima: opciones.temperaturaMinima ?? base.temperaturaMinima,
      enfriamiento: opciones.enfriamiento ?? base.enfriamiento,
      pasosPorNivel: opciones.pasosPorNivel ?? base.pasosPorNivel,
      nivelesMaximos: opciones.nivelesMaximos ?? base.nivelesMaximos,
      semilla: opciones.semilla === undefined ? base.semilla : opciones.semilla,
      alpha: opciones.alpha ?? datos.PARAMETROS.lambda
    };

    const listaCandidatos = [...new Map((candidatos || []).map((c) => [c.id, c])).values()];
    const azar = crearGenerador(parametros.semilla);

    const estadisticas = {
      iteraciones: 0,
      nivelesTermicos: 0,
      evaluaciones: 0,
      movimientosAceptados: 0,
      empeoramientosAceptados: 0,
      mejoras: 0,
      vecinosReparados: 0,
      operadores: {
        insercion: { propuestos: 0, aceptados: 0 },
        intercambio: { propuestos: 0, aceptados: 0 },
        division: { propuestos: 0, aceptados: 0 }
      },
      temperaturaInicial: parametros.temperaturaInicial,
      temperaturaFinal: parametros.temperaturaInicial,
      motivoTermino: 'sin candidatos',
      parametros
    };

    if (listaCandidatos.length === 0) {
      estadisticas.evaluaciones = 1;
      return {
        itinerario: [], evaluacion: fnEvaluar([]), excluidos: [],
        heuristica: 'Recocido simulado', solucionInicial: { itinerario: [], puntaje: 0 },
        estadisticas, historial: []
      };
    }

    // Solución inicial = ruta del Greedy
    const rutaInicial = greedy.construirSolucionVoraz(listaCandidatos, fnUtilidad, fnCaminata, parametros.alpha).ruta;
    let idsActuales = new Set(rutaInicial.map((c) => c.id));
    let rutaActual = rutaDesdeIds(idsActuales, listaCandidatos);
    let evaluacionActual = fnEvaluar(rutaActual);
    estadisticas.evaluaciones = 1;

    let mejorRuta = rutaActual;
    let mejorEvaluacion = evaluacionActual;
    const historial = [];

    let temperatura = parametros.temperaturaInicial;
    let vecindarioVacio = false;

    while (!vecindarioVacio && temperatura > parametros.temperaturaMinima &&
           estadisticas.nivelesTermicos < parametros.nivelesMaximos) {
      for (let paso = 0; paso < parametros.pasosPorNivel; paso++) {
        const { ids, operador } = crearVecino(idsActuales, listaCandidatos, fnUtilidad, fnCaminata, azar);
        if (operador === 'ninguno') {
          // Todos los candidatos ya están en la ruta: no hay vecinos
          vecindarioVacio = true;
          break;
        }
        if (paso === 0) estadisticas.nivelesTermicos++;
        estadisticas.iteraciones++;
        estadisticas.operadores[operador].propuestos++;

        let rutaVecina = rutaDesdeIds(ids, listaCandidatos);
        if (contieneConflicto(rutaVecina, fnCaminata)) {
          rutaVecina = repararSolucion(rutaVecina, fnUtilidad, fnCaminata).ruta;
          estadisticas.vecinosReparados++;
        }

        const evaluacionVecina = fnEvaluar(rutaVecina);
        estadisticas.evaluaciones++;

        // Criterio de Metrópolis
        const delta = evaluacionVecina.puntaje - evaluacionActual.puntaje;
        if (delta >= 0 || azar() < Math.exp(delta / temperatura)) {
          if (delta < 0) estadisticas.empeoramientosAceptados++;
          estadisticas.movimientosAceptados++;
          estadisticas.operadores[operador].aceptados++;
          idsActuales = new Set(rutaVecina.map((c) => c.id));
          rutaActual = rutaVecina;
          evaluacionActual = evaluacionVecina;

          if (evaluacionActual.esFactible && evaluacionActual.puntaje > mejorEvaluacion.puntaje) {
            mejorRuta = rutaActual;
            mejorEvaluacion = evaluacionActual;
            estadisticas.mejoras++;
          }
        }
      }

      if (vecindarioVacio) break;
      historial.push({
        nivel: estadisticas.nivelesTermicos,
        temperatura: Number(temperatura.toFixed(3)),
        puntajeActual: evaluacionActual.puntaje,
        mejorPuntaje: mejorEvaluacion.puntaje
      });

      temperatura *= parametros.enfriamiento;
    }

    estadisticas.temperaturaFinal = Number(temperatura.toFixed(2));
    estadisticas.motivoTermino = vecindarioVacio
      ? 'vecindario vacío (todos los candidatos ya están en la ruta)'
      : temperatura <= parametros.temperaturaMinima ? 'temperatura mínima alcanzada' : 'máximo de niveles térmicos';

    const idsMejor = new Set(mejorRuta.map((c) => c.id));
    return {
      itinerario: ordenarPorHorario(mejorRuta),
      evaluacion: mejorEvaluacion,
      excluidos: listaCandidatos
        .filter((c) => !idsMejor.has(c.id))
        .map((concierto) => ({
          concierto,
          motivo: evaluadorBase.explicarExclusion(concierto, mejorRuta, fnCaminata, 'el Recocido Simulado')
        })),
      heuristica: 'Recocido simulado',
      solucionInicial: { itinerario: rutaInicial, puntaje: fnEvaluar(rutaInicial).puntaje },
      estadisticas,
      historial
    };
  }

  const api = { recocidoSimulado, crearVecino, repararSolucion, rutaDesdeIds, contieneConflicto, crearGenerador };

  global.RoadToFest = Object.assign(global.RoadToFest || {}, { recocido: api });
  global.recocidoSimulado = recocidoSimulado;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
