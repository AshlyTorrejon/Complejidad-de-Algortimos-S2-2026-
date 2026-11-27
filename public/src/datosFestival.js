// Datos del festival: escenarios, tiempos de caminata, prioridades y cartel
(function (global) {
  'use strict';

  // x, y: posición del escenario en el mapa
  const ESCENARIOS = {
    E1: { id: 'E1', nombre: 'Cenco Malls Stage', nombreCorto: 'CENCO MALLS', tipo: 'Principal ★', numero: 1, x: 79, y: 141 },
    E2: { id: 'E2', nombre: 'Banco de Chile Stage', nombreCorto: 'BANCO DE CHILE', tipo: 'Principal ★', numero: 2, x: 287, y: 204 },
    E3: { id: 'E3', nombre: 'Alternative Stage', nombreCorto: 'ALTERNATIVE', tipo: 'Alternativo', numero: 3, x: 91, y: 367 },
    E4: { id: 'E4', nombre: "Perry's Stage", nombreCorto: "PERRY'S", tipo: 'Electrónica', numero: 4, x: 200, y: 85 }
  };

  // Minutos caminando entre escenarios
  const MATRIZ_TIEMPOS = {
    E1: { E1: 0, E2: 10, E3: 12, E4: 15 },
    E2: { E1: 10, E2: 0, E3: 10, E4: 18 },
    E3: { E1: 12, E2: 10, E3: 0, E4: 8 },
    E4: { E1: 15, E2: 18, E3: 8, E4: 0 }
  };

  // Peso de cada prioridad (wi)
  const PESOS_PRIORIDAD = {
    'ME GUSTA': 1.0,
    'FAVORITO': 1.25,
    'IMPERDIBLE': 1.5
  };

  const PARAMETROS = {
    lambda: 0.4,   // por minuto caminando
    mu: 1000.0     // por minuto de choque
  };

  // Parámetros del recocido simulado
  const PARAMETROS_RECOCIDO = {
    temperaturaInicial: 100,
    temperaturaMinima: 0.1,
    enfriamiento: 0.92,
    pasosPorNivel: 15,
    nivelesMaximos: 300,
    semilla: 2026
  };

  // Cartel (horarios de ejemplo). minutoInicio y minutoFin se cuentan desde las 00:00
  const CONCIERTOS = [
    // ================= VIERNES =================
    { id: 'v1', dia: 'VIERNES', artista: 'Dominic Fike', escenarioId: 'E1', horaInicio: '17:00', horaFin: '18:00', minutoInicio: 1020, minutoFin: 1080, duracion: 60, afinidad: 60, prioridad: 'ME GUSTA', imagen: './assets/dominicfike.svg', seleccionado: false },
    { id: 'v2', dia: 'VIERNES', artista: 'SOMBR', escenarioId: 'E1', horaInicio: '20:00', horaFin: '21:00', minutoInicio: 1200, minutoFin: 1260, duracion: 60, afinidad: 88, prioridad: 'ME GUSTA', imagen: './assets/sombr.jpeg', seleccionado: true },
    { id: 'v3', dia: 'VIERNES', artista: 'David Guetta', escenarioId: 'E1', horaInicio: '22:00', horaFin: '23:15', minutoInicio: 1320, minutoFin: 1395, duracion: 75, afinidad: 80, prioridad: 'FAVORITO', imagen: './assets/davidguetta.jpeg', esCierre: true, seleccionado: true },
    { id: 'v4', dia: 'VIERNES', artista: 'Lola Young', escenarioId: 'E2', horaInicio: '17:15', horaFin: '18:10', minutoInicio: 1035, minutoFin: 1090, duracion: 55, afinidad: 55, prioridad: 'ME GUSTA', imagen: './assets/lolayoung.svg', seleccionado: false },
    { id: 'v5', dia: 'VIERNES', artista: 'Leon Bridges', escenarioId: 'E2', horaInicio: '21:05', horaFin: '21:45', minutoInicio: 1265, minutoFin: 1305, duracion: 40, afinidad: 65, prioridad: 'ME GUSTA', imagen: './assets/leonbridges.svg', seleccionado: false },
    { id: 'v6', dia: 'VIERNES', artista: 'Charli XCX', escenarioId: 'E2', horaInicio: '22:00', horaFin: '23:15', minutoInicio: 1320, minutoFin: 1395, duracion: 75, afinidad: 94, prioridad: 'IMPERDIBLE', imagen: './assets/charlixcx.jpeg', esCierre: true, seleccionado: true },
    { id: 'v7', dia: 'VIERNES', artista: 'Ana Tijoux', escenarioId: 'E3', horaInicio: '17:00', horaFin: '17:50', minutoInicio: 1020, minutoFin: 1070, duracion: 50, afinidad: 50, prioridad: 'ME GUSTA', imagen: './assets/anatijoux.svg', seleccionado: false },
    { id: 'v8', dia: 'VIERNES', artista: 'Cage The Elephant', escenarioId: 'E3', horaInicio: '19:20', horaFin: '20:20', minutoInicio: 1160, minutoFin: 1220, duracion: 60, afinidad: 70, prioridad: 'FAVORITO', imagen: './assets/cagetheelephant.svg', seleccionado: false },
    { id: 'v9', dia: 'VIERNES', artista: 'Gondwana & Q. Neira', escenarioId: 'E3', horaInicio: '21:00', horaFin: '22:00', minutoInicio: 1260, minutoFin: 1320, duracion: 60, afinidad: 62, prioridad: 'ME GUSTA', imagen: './assets/gondwana.svg', seleccionado: false },
    { id: 'v10', dia: 'VIERNES', artista: 'Yorghaki', escenarioId: 'E4', horaInicio: '17:00', horaFin: '18:00', minutoInicio: 1020, minutoFin: 1080, duracion: 60, afinidad: 45, prioridad: 'ME GUSTA', imagen: './assets/yorghaki.svg', seleccionado: false },
    { id: 'v11', dia: 'VIERNES', artista: 'Tomora', escenarioId: 'E4', horaInicio: '19:00', horaFin: '20:15', minutoInicio: 1140, minutoFin: 1215, duracion: 75, afinidad: 50, prioridad: 'ME GUSTA', imagen: './assets/tomora.svg', seleccionado: false },
    { id: 'v12', dia: 'VIERNES', artista: 'Snow Strippers', escenarioId: 'E4', horaInicio: '21:30', horaFin: '22:45', minutoInicio: 1290, minutoFin: 1365, duracion: 75, afinidad: 75, prioridad: 'FAVORITO', imagen: './assets/snowstrippers.svg', seleccionado: false },

    // ================= SÁBADO =================
    { id: 's1', dia: 'SÁBADO', artista: 'Los Bunkers', escenarioId: 'E1', horaInicio: '17:30', horaFin: '18:45', minutoInicio: 1050, minutoFin: 1125, duracion: 75, afinidad: 85, prioridad: 'FAVORITO', imagen: './assets/losbunkers.svg', seleccionado: true },
    { id: 's2', dia: 'SÁBADO', artista: 'Olivia Rodrigo', escenarioId: 'E1', horaInicio: '20:15', horaFin: '21:45', minutoInicio: 1215, minutoFin: 1305, duracion: 90, afinidad: 92, prioridad: 'IMPERDIBLE', imagen: './assets/oliviarodrigo.svg', seleccionado: true },
    { id: 's3', dia: 'SÁBADO', artista: 'Rüfüs Du Sol', escenarioId: 'E1', horaInicio: '22:15', horaFin: '23:30', minutoInicio: 1335, minutoFin: 1410, duracion: 75, afinidad: 82, prioridad: 'FAVORITO', imagen: './assets/rufusdusol.svg', esCierre: true, seleccionado: false },
    { id: 's4', dia: 'SÁBADO', artista: 'Francisca Valenzuela', escenarioId: 'E2', horaInicio: '17:00', horaFin: '18:00', minutoInicio: 1020, minutoFin: 1080, duracion: 60, afinidad: 70, prioridad: 'ME GUSTA', imagen: './assets/franciscavalenzuela.svg', seleccionado: false },
    { id: 's5', dia: 'SÁBADO', artista: 'Foster The People', escenarioId: 'E2', horaInicio: '19:15', horaFin: '20:15', minutoInicio: 1155, minutoFin: 1215, duracion: 60, afinidad: 80, prioridad: 'ME GUSTA', imagen: './assets/fosterthepeople.svg', seleccionado: false },
    { id: 's6', dia: 'SÁBADO', artista: 'Justice', escenarioId: 'E2', horaInicio: '22:15', horaFin: '23:30', minutoInicio: 1335, minutoFin: 1410, duracion: 75, afinidad: 95, prioridad: 'IMPERDIBLE', imagen: './assets/justice.svg', esCierre: true, seleccionado: true },
    { id: 's7', dia: 'SÁBADO', artista: 'Mon Laferte', escenarioId: 'E3', horaInicio: '18:00', horaFin: '19:15', minutoInicio: 1080, minutoFin: 1155, duracion: 75, afinidad: 78, prioridad: 'ME GUSTA', imagen: './assets/monlaferte.svg', seleccionado: false },
    { id: 's8', dia: 'SÁBADO', artista: 'Babasónicos', escenarioId: 'E3', horaInicio: '20:00', horaFin: '21:15', minutoInicio: 1200, minutoFin: 1275, duracion: 75, afinidad: 74, prioridad: 'ME GUSTA', imagen: './assets/babasonicos.svg', seleccionado: false },
    { id: 's9', dia: 'SÁBADO', artista: 'The Marías', escenarioId: 'E3', horaInicio: '21:45', horaFin: '22:45', minutoInicio: 1305, minutoFin: 1365, duracion: 60, afinidad: 83, prioridad: 'FAVORITO', imagen: './assets/themarias.svg', seleccionado: false },
    { id: 's10', dia: 'SÁBADO', artista: 'Young Cister', escenarioId: 'E4', horaInicio: '17:15', horaFin: '18:15', minutoInicio: 1035, minutoFin: 1095, duracion: 60, afinidad: 65, prioridad: 'ME GUSTA', imagen: './assets/youngcister.svg', seleccionado: false },
    { id: 's11', dia: 'SÁBADO', artista: 'Polimá Westcoast', escenarioId: 'E4', horaInicio: '19:00', horaFin: '20:15', minutoInicio: 1140, minutoFin: 1215, duracion: 75, afinidad: 68, prioridad: 'ME GUSTA', imagen: './assets/polima.svg', seleccionado: false },
    { id: 's12', dia: 'SÁBADO', artista: 'Alan Walker', escenarioId: 'E4', horaInicio: '21:45', horaFin: '23:00', minutoInicio: 1305, minutoFin: 1380, duracion: 75, afinidad: 80, prioridad: 'FAVORITO', imagen: './assets/alanwalker.svg', seleccionado: false },

    // ================= DOMINGO =================
    { id: 'd1', dia: 'DOMINGO', artista: 'Teddy Swims', escenarioId: 'E1', horaInicio: '17:00', horaFin: '18:00', minutoInicio: 1020, minutoFin: 1080, duracion: 60, afinidad: 75, prioridad: 'ME GUSTA', imagen: './assets/teddyswims.svg', seleccionado: false },
    { id: 'd2', dia: 'DOMINGO', artista: 'Shawn Mendes', escenarioId: 'E1', horaInicio: '19:30', horaFin: '21:00', minutoInicio: 1170, minutoFin: 1260, duracion: 90, afinidad: 84, prioridad: 'FAVORITO', imagen: './assets/shawnmendes.svg', seleccionado: true },
    { id: 'd3', dia: 'DOMINGO', artista: 'Tool', escenarioId: 'E1', horaInicio: '21:45', horaFin: '23:15', minutoInicio: 1305, minutoFin: 1395, duracion: 90, afinidad: 98, prioridad: 'IMPERDIBLE', imagen: './assets/tool.svg', esCierre: true, seleccionado: true },
    { id: 'd4', dia: 'DOMINGO', artista: 'Benson Boone', escenarioId: 'E2', horaInicio: '17:15', horaFin: '18:15', minutoInicio: 1035, minutoFin: 1095, duracion: 60, afinidad: 65, prioridad: 'ME GUSTA', imagen: './assets/bensonboone.svg', seleccionado: false },
    { id: 'd5', dia: 'DOMINGO', artista: 'Sabrina Carpenter', escenarioId: 'E2', horaInicio: '19:15', horaFin: '20:45', minutoInicio: 1155, minutoFin: 1245, duracion: 90, afinidad: 88, prioridad: 'FAVORITO', imagen: './assets/sabrinacarpenter.svg', seleccionado: false },
    { id: 'd6', dia: 'DOMINGO', artista: 'Zedd', escenarioId: 'E2', horaInicio: '21:45', horaFin: '23:15', minutoInicio: 1305, minutoFin: 1395, duracion: 90, afinidad: 82, prioridad: 'FAVORITO', imagen: './assets/zedd.svg', esCierre: true, seleccionado: false },
    { id: 'd7', dia: 'DOMINGO', artista: 'Lucybell', escenarioId: 'E3', horaInicio: '17:30', horaFin: '18:30', minutoInicio: 1050, minutoFin: 1110, duracion: 60, afinidad: 80, prioridad: 'ME GUSTA', imagen: './assets/lucybell.svg', seleccionado: true },
    { id: 'd8', dia: 'DOMINGO', artista: 'Sepultura', escenarioId: 'E3', horaInicio: '19:15', horaFin: '20:30', minutoInicio: 1155, minutoFin: 1230, duracion: 75, afinidad: 85, prioridad: 'FAVORITO', imagen: './assets/sepultura.svg', seleccionado: false },
    { id: 'd9', dia: 'DOMINGO', artista: 'Fontaines D.C.', escenarioId: 'E3', horaInicio: '21:15', horaFin: '22:30', minutoInicio: 1275, minutoFin: 1350, duracion: 75, afinidad: 79, prioridad: 'ME GUSTA', imagen: './assets/fontainesdc.svg', seleccionado: false },
    { id: 'd10', dia: 'DOMINGO', artista: 'DrefQuila', escenarioId: 'E4', horaInicio: '17:00', horaFin: '18:00', minutoInicio: 1020, minutoFin: 1080, duracion: 60, afinidad: 60, prioridad: 'ME GUSTA', imagen: './assets/drefquila.svg', seleccionado: false },
    { id: 'd11', dia: 'DOMINGO', artista: 'Cris Mj', escenarioId: 'E4', horaInicio: '18:45', horaFin: '20:00', minutoInicio: 1125, minutoFin: 1200, duracion: 75, afinidad: 70, prioridad: 'ME GUSTA', imagen: './assets/crismj.svg', seleccionado: false },
    { id: 'd12', dia: 'DOMINGO', artista: 'Peggy Gou', escenarioId: 'E4', horaInicio: '21:30', horaFin: '23:00', minutoInicio: 1290, minutoFin: 1380, duracion: 90, afinidad: 86, prioridad: 'FAVORITO', imagen: './assets/peggygou.svg', seleccionado: false }
  ];

  const datos = { ESCENARIOS, MATRIZ_TIEMPOS, PESOS_PRIORIDAD, PARAMETROS, PARAMETROS_RECOCIDO, CONCIERTOS };

  global.RoadToFest = Object.assign(global.RoadToFest || {}, { datos });
  if (typeof module === 'object' && module.exports) module.exports = datos;
})(typeof window !== 'undefined' ? window : globalThis);
