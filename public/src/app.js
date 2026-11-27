// Controlador principal de RoadToFest: pantallas, selección de artistas y resultados.

(function () {
  'use strict';

  const { datos, evaluador, algoritmoGreedy, recocido } = window.RoadToFest;
  const { ESCENARIOS, PESOS_PRIORIDAD, PARAMETROS, PARAMETROS_RECOCIDO, CONCIERTOS } = datos;
  const { calcularUtilidad, obtenerTiempoCaminata, evaluarItinerario } = evaluador;

  const LISTA_ESCENARIOS = ['E1', 'E2', 'E3', 'E4'];

  const ESTILO_ALGORITMO = {
    recocido: { nombre: 'RECOCIDO SIMULADO', fondo: '#faff00', texto: '#000000' },
    greedy: { nombre: 'GREEDY (VORAZ)', fondo: '#ff2a85', texto: '#ffffff' }
  };

  // Los dos algoritmos reciben las mismas funciones
  function opcionesComunes() {
    return { calcularUtilidad, obtenerTiempoCaminata, evaluarItinerario, alpha: PARAMETROS.lambda };
  }

  function ejecutarAlgoritmo(modo, candidatos) {
    if (modo === 'greedy') return algoritmoGreedy(candidatos, opcionesComunes());
    return recocido.recocidoSimulado(candidatos, { ...opcionesComunes(), ...PARAMETROS_RECOCIDO });
  }

  // Tiempo promedio en ms (se repite para que los tiempos muy cortos no den 0)
  function medirTiempoMs(fn) {
    let repeticiones = 0;
    const t0 = performance.now();
    do {
      fn();
      repeticiones++;
    } while (performance.now() - t0 < 30 && repeticiones < 200);
    return (performance.now() - t0) / repeticiones;
  }

  function pesoMostrado(c) {
    return PESOS_PRIORIDAD[c.prioridad] ?? 1.0;
  }

  class ControladorApp {
    constructor() {
      this.diaActivo = 'VIERNES';
      this.vistaModo = 'grilla';
      this.textoBusqueda = '';
      this.modoAlgoritmo = 'recocido'; // 'recocido' | 'greedy'
      this.conciertos = CONCIERTOS.map((c) => ({ ...c }));
      this.resultadoRuta = null;
      this.tiempoEjecucion = 0;
      this.comparacion = null;
      this.iniciar();
    }

    iniciar() {
      this.vincularEventos();
      this.dibujarGrillaArtistas();
      this.dibujarTarjetasSeleccionadas();
      this.dibujarPistasTimeline();
      this.calcularRuta();
      this.dibujarRutaOptimizada();
    }

    seleccionadosDelDia() {
      return this.conciertos.filter((c) => c.dia === this.diaActivo && c.seleccionado);
    }

    cambiarPantalla(idPantalla) {
      document.querySelectorAll('.pantalla-vista').forEach((p) => p.classList.remove('activa'));
      const destino = document.getElementById(idPantalla);
      if (destino) {
        destino.classList.add('activa');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      document.querySelectorAll('.item-navegacion').forEach((item) => {
        item.classList.remove('activo');
        item.querySelector('.indicador-nav')?.classList.remove('activo');
      });
      const idNav = idPantalla === 'pantalla-2' ? 'nav-btn-horarios' : idPantalla === 'pantalla-3' ? 'nav-btn-ruta' : null;
      const nav = idNav && document.getElementById(idNav);
      if (nav) {
        nav.classList.add('activo');
        nav.querySelector('.indicador-nav')?.classList.add('activo');
      }
    }

    generarYMostrarRuta() {
      this.calcularRuta();
      this.dibujarRutaOptimizada();
      this.cambiarPantalla('pantalla-3');
    }

    vincularEventos() {
      const porId = (id) => document.getElementById(id);

      // Pantalla 1
      porId('btn-login-ingresar')?.addEventListener('click', () => this.cambiarPantalla('pantalla-2'));
      porId('btn-login-google')?.addEventListener('click', () => this.cambiarPantalla('pantalla-2'));

      // Pantalla 2
      porId('btn-volver-p1')?.addEventListener('click', () => this.cambiarPantalla('pantalla-1'));

      const btnDropdown = porId('btn-dropdown-dia');
      const menuDropdown = porId('menu-dropdown-dias');
      if (btnDropdown && menuDropdown) {
        btnDropdown.addEventListener('click', (e) => {
          e.stopPropagation();
          menuDropdown.classList.toggle('oculto');
        });
        document.querySelectorAll('.opcion-dia').forEach((opcion) => {
          opcion.addEventListener('click', () => {
            this.cambiarDia(opcion.getAttribute('data-dia'));
            menuDropdown.classList.add('oculto');
          });
        });
        document.addEventListener('click', (e) => {
          if (!menuDropdown.contains(e.target) && !btnDropdown.contains(e.target)) menuDropdown.classList.add('oculto');
        });
      }

      porId('input-buscar')?.addEventListener('input', (e) => {
        this.textoBusqueda = e.target.value.toLowerCase().trim();
        this.dibujarGrillaArtistas();
      });

      const btnGrilla = porId('btn-tab-grilla');
      const btnTimeline = porId('btn-tab-timeline');
      if (btnGrilla && btnTimeline) {
        const activarVista = (modo) => {
          this.vistaModo = modo;
          const [activo, inactivo] = modo === 'grilla' ? [btnGrilla, btnTimeline] : [btnTimeline, btnGrilla];
          activo.style.backgroundColor = '#000';
          activo.style.color = '#faff00';
          inactivo.style.backgroundColor = '#fff';
          inactivo.style.color = '#000';
          porId('bloque-grilla')?.classList.toggle('oculto', modo !== 'grilla');
          porId('bloque-timeline')?.classList.toggle('oculto', modo !== 'timeline');
        };
        btnGrilla.addEventListener('click', () => activarVista('grilla'));
        btnTimeline.addEventListener('click', () => activarVista('timeline'));
      }

      porId('btn-modo-recocido-p2')?.addEventListener('click', () => this.cambiarModoAlgoritmo('recocido'));
      porId('btn-modo-greedy-p2')?.addEventListener('click', () => this.cambiarModoAlgoritmo('greedy'));
      porId('btn-generar-rutas')?.addEventListener('click', () => this.generarYMostrarRuta());

      // Pantalla 3
      porId('btn-volver-p2')?.addEventListener('click', () => this.cambiarPantalla('pantalla-2'));
      porId('btn-conmutar-recocido')?.addEventListener('click', () => this.cambiarModoAlgoritmo('recocido'));
      porId('btn-conmutar-greedy')?.addEventListener('click', () => this.cambiarModoAlgoritmo('greedy'));
      porId('btn-guardar-agenda')?.addEventListener('click', () => {
        alert(`¡Itinerario del ${this.diaActivo} guardado con éxito en tu dispositivo!`);
      });

      // Navegación inferior
      porId('nav-btn-horarios')?.addEventListener('click', () => this.cambiarPantalla('pantalla-2'));
      porId('nav-btn-ruta')?.addEventListener('click', () => this.generarYMostrarRuta());
      porId('nav-btn-entradas')?.addEventListener('click', () => alert('Sección Entradas · Preventa 2 disponible'));
    }

    cambiarDia(nuevoDia) {
      this.diaActivo = nuevoDia;
      const textoDia = document.getElementById('texto-dia-activo');
      if (textoDia) textoDia.innerText = nuevoDia;

      document.querySelectorAll('.opcion-dia').forEach((opcion) => {
        const activa = opcion.getAttribute('data-dia') === nuevoDia;
        opcion.style.backgroundColor = activa ? '#faff00' : '#fff';
        opcion.style.fontWeight = activa ? 'bold' : 'normal';
      });

      this.dibujarGrillaArtistas();
      this.dibujarPistasTimeline();
      this.dibujarTarjetasSeleccionadas();

      const etiquetaMapa = document.getElementById('etiqueta-mapa-dia');
      if (etiquetaMapa) etiquetaMapa.innerText = `${nuevoDia} · PARQUE O'HIGGINS`;

      this.calcularRuta();
      this.dibujarRutaOptimizada();
    }

    cambiarModoAlgoritmo(nuevoModo) {
      this.modoAlgoritmo = nuevoModo;
      const esRecocido = nuevoModo === 'recocido';
      const estilo = ESTILO_ALGORITMO[nuevoModo];

      [['btn-modo-recocido-p2', 'btn-modo-greedy-p2'], ['btn-conmutar-recocido', 'btn-conmutar-greedy']].forEach(([idRec, idGrd]) => {
        document.getElementById(idRec)?.classList.toggle('activo', esRecocido);
        document.getElementById(idGrd)?.classList.toggle('activo', !esRecocido);
      });

      const badgeP2 = document.getElementById('badge-modo-p2');
      if (badgeP2) {
        badgeP2.innerText = estilo.nombre;
        badgeP2.style.background = estilo.fondo;
        badgeP2.style.color = estilo.texto;
      }

      this.calcularRuta();
      this.dibujarRutaOptimizada();
    }

    conmutarSeleccion(idConcierto) {
      const c = this.conciertos.find((item) => item.id === idConcierto);
      if (!c) return;
      c.seleccionado = !c.seleccionado;
      this.dibujarGrillaArtistas();
      this.dibujarPistasTimeline();
      this.dibujarTarjetasSeleccionadas();
    }

    // Solo se actualiza el número para no cortar el arrastre del deslizador
    cambiarAfinidad(idConcierto, valor) {
      const c = this.conciertos.find((item) => item.id === idConcierto);
      if (!c) return;
      c.afinidad = parseInt(valor, 10);
      const etiqueta = document.getElementById(`valor-afinidad-${idConcierto}`);
      if (etiqueta) etiqueta.innerText = `${c.afinidad} / 100`;
    }

    cambiarPrioridad(idConcierto, nombrePrioridad) {
      const c = this.conciertos.find((item) => item.id === idConcierto);
      if (!c) return;
      c.prioridad = nombrePrioridad;
      this.dibujarTarjetasSeleccionadas();
    }

    calcularRuta() {
      const seleccionados = this.seleccionadosDelDia();

      this.resultadoRuta = ejecutarAlgoritmo(this.modoAlgoritmo, seleccionados);
      this.tiempoEjecucion = seleccionados.length === 0
        ? 0
        : medirTiempoMs(() => ejecutarAlgoritmo(this.modoAlgoritmo, seleccionados));

      // También se ejecuta el otro algoritmo para la comparación
      if (seleccionados.length === 0) {
        this.comparacion = null;
        return;
      }
      const otroModo = this.modoAlgoritmo === 'greedy' ? 'recocido' : 'greedy';
      const otroResultado = ejecutarAlgoritmo(otroModo, seleccionados);
      const otroTiempo = medirTiempoMs(() => ejecutarAlgoritmo(otroModo, seleccionados));
      const actual = { resultado: this.resultadoRuta, tiempo: this.tiempoEjecucion };
      const otro = { resultado: otroResultado, tiempo: otroTiempo };
      this.comparacion = {
        n: seleccionados.length,
        greedy: this.modoAlgoritmo === 'greedy' ? actual : otro,
        recocido: this.modoAlgoritmo === 'recocido' ? actual : otro
      };
    }

    dibujarGrillaArtistas() {
      const contenedor = document.getElementById('contenedor-grilla-escenarios');
      if (!contenedor) return;

      contenedor.innerHTML = LISTA_ESCENARIOS.map((escId) => {
        const esc = ESCENARIOS[escId];
        const bloques = this.conciertos
          .filter((c) => c.escenarioId === escId && c.dia === this.diaActivo)
          .map((c) => {
            const coincide = !this.textoBusqueda || c.artista.toLowerCase().includes(this.textoBusqueda);
            return `
              <div class="caja-artista-bloque ${c.seleccionado ? 'seleccionado' : ''}"
                   style="opacity:${coincide ? '1' : '0.35'};"
                   onclick="window.app.conmutarSeleccion('${c.id}')">
                <div>
                  <p style="font-family:'Anton'; font-size:13px; line-height:1.05; color:#000; padding-right:12px;">${c.artista}</p>
                  <p style="font-size:10px; font-weight:600; color:#555;">${c.horaInicio}–${c.horaFin}</p>
                </div>
                ${c.seleccionado ? '<span class="icono-favorito">♥</span>' : ''}
              </div>`;
          }).join('');

        return `
          <div class="columna-escenario">
            <div class="cabecera-caja-escenario">
              <span style="color:#faff00; font-family:'Anton'; font-size:11px;">${esc.nombreCorto}</span>
              <span style="font-size:9px; color:#b8b8b8;">${esc.tipo}</span>
            </div>
            ${bloques}
          </div>`;
      }).join('');
    }

    dibujarPistasTimeline() {
      const contenedor = document.getElementById('contenedor-timeline-escenarios');
      if (!contenedor) return;

      const minInicio = 1020; // 17:00
      const duracionTotal = 390; // hasta 23:30

      contenedor.innerHTML = LISTA_ESCENARIOS.map((escId) => {
        const esc = ESCENARIOS[escId];
        const bloques = this.conciertos
          .filter((c) => c.escenarioId === escId && c.dia === this.diaActivo)
          .map((c) => {
            const izq = Math.max(0, ((c.minutoInicio - minInicio) / duracionTotal) * 100);
            const ancho = Math.min(100 - izq, (c.duracion / duracionTotal) * 100);
            const colorFondo = c.seleccionado ? (c.escenarioId === 'E1' ? '#00b4d8' : '#ffffff') : '#292929';
            const colorTexto = c.seleccionado ? '#0d0d0d' : '#b8b8b8';
            return `
              <div class="bloque-concierto-timeline"
                   style="left:${izq}%; width:${ancho}%; background-color:${colorFondo}; color:${colorTexto}; cursor:pointer;"
                   onclick="window.app.conmutarSeleccion('${c.id}')"
                   title="${c.artista} (${c.horaInicio} - ${c.horaFin})">
                ${c.artista} ${c.seleccionado ? '♥' : ''}
              </div>`;
          }).join('');

        return `
          <div class="pista-timeline">
            <div class="etiqueta-pista"><span>${escId} ${esc.nombreCorto}</span></div>
            ${bloques}
          </div>`;
      }).join('');
    }

    dibujarTarjetasSeleccionadas() {
      const lista = document.getElementById('lista-artistas-seleccionados');
      const badgeConteo = document.getElementById('conteo-badge');
      const resumenAbajo = document.getElementById('resumen-seleccion-abajo');
      if (!lista) return;

      const seleccionados = this.seleccionadosDelDia();
      if (badgeConteo) badgeConteo.innerText = String(seleccionados.length).padStart(2, '0');
      if (resumenAbajo) resumenAbajo.innerText = `${seleccionados.length} artistas seleccionados · ${this.diaActivo}`;

      if (seleccionados.length === 0) {
        lista.innerHTML = `
          <div style="background:#1c1c1c; border:1px solid #363636; padding:16px; text-align:center; color:#b8b8b8; font-size:13px;">
            No tienes artistas seleccionados para el día ${this.diaActivo}. Elige del cartel para armar tu ruta.
          </div>`;
        return;
      }

      const pildora = (c, nombre, claseActiva) => `
        <span class="pildora-prioridad ${c.prioridad === nombre ? claseActiva : 'inactiva'}"
              onclick="window.app.cambiarPrioridad('${c.id}', '${nombre}')">${nombre}</span>`;

      lista.innerHTML = seleccionados.map((c) => {
        const esc = ESCENARIOS[c.escenarioId];
        return `
          <div class="tarjeta-brutal" style="display:flex; flex-direction:column; margin-bottom:12px; overflow:hidden;">
            <div style="display:flex; gap:12px; padding:12px; align-items:flex-start;">
              <img src="${c.imagen || './assets/sombr.jpeg'}"
                   style="width:84px; height:108px; object-fit:cover; border:2px solid #000; flex-shrink:0;"
                   alt="${c.artista}" />
              <div style="display:flex; flex-direction:column; flex:1; min-width:0; justify-content:space-between;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <p style="font-family:'Anton'; font-size:20px; color:#000; margin:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${c.artista}</p>
                  <button style="color:#ff3b81; font-size:18px; border:none; background:none; cursor:pointer;"
                          onclick="window.app.conmutarSeleccion('${c.id}')" title="Quitar">♥</button>
                </div>
                <p style="font-weight:700; font-size:12px; color:#000; margin:3px 0;">${c.horaInicio} → ${c.horaFin}</p>
                <p style="font-size:11px; color:#555; margin:0;">${c.escenarioId} · ${esc.nombre}</p>
                <div style="display:flex; gap:5px; margin-top:8px; flex-wrap:wrap;">
                  ${pildora(c, 'ME GUSTA', 'activa-verde')}
                  ${pildora(c, 'FAVORITO', 'activa-rosada')}
                  ${pildora(c, 'IMPERDIBLE', 'activa-negra')}
                </div>
              </div>
            </div>
            <div style="background:#f3a8d1; border-top:2px solid #000; padding:10px 14px; display:flex; flex-direction:column; gap:6px;">
              <div style="display:flex; justify-content:space-between; font-size:11px; font-weight:700; color:#000;">
                <span>Afinidad · 1–100</span>
                <span id="valor-afinidad-${c.id}" style="font-family:'Anton'; font-size:13px;">${c.afinidad} / 100</span>
              </div>
              <input type="range" min="1" max="100" value="${c.afinidad}" class="control-deslizador"
                     oninput="window.app.cambiarAfinidad('${c.id}', this.value)" />
            </div>
          </div>`;
      }).join('');
    }

    dibujarMapaRuta(itinerario, evaluacion) {
      const svg = document.getElementById('svg-ruta-mapa');
      const etiquetaCaminata = document.getElementById('etiqueta-caminata-mapa');
      const escenariosEnRuta = new Set(itinerario.map((c) => c.escenarioId));

      LISTA_ESCENARIOS.forEach((escId) => {
        const marcador = document.getElementById(`marcador-${escId}`);
        if (!marcador) return;
        const activo = escenariosEnRuta.has(escId);
        marcador.querySelector('.circulo-marcador')?.classList.toggle('inactivo', !activo);
        const etiqueta = marcador.querySelector('.etiqueta-marcador');
        if (etiqueta) {
          etiqueta.style.background = activo ? '#ffffff' : '#b8b8b8';
        }
      });

      if (etiquetaCaminata) etiquetaCaminata.innerText = `${evaluacion.caminataTotal} min`;
      if (!svg) return;

      const puntos = [];
      itinerario.forEach((c) => {
        const esc = ESCENARIOS[c.escenarioId];
        const ultimo = puntos[puntos.length - 1];
        if (!ultimo || ultimo.id !== esc.id) puntos.push(esc);
      });

      if (puntos.length < 2) {
        svg.innerHTML = '';
        return;
      }
      const trazo = puntos.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
      svg.innerHTML = `
        <path d="${trazo}" stroke="#ffffff" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${trazo}" stroke="#ff2a85" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="8,5"/>`;
    }

    dibujarRutaOptimizada() {
      if (!this.resultadoRuta) return;

      const { evaluacion, itinerario, excluidos } = this.resultadoRuta;
      const estadisticas = this.resultadoRuta.estadisticas || {};
      const esGreedy = this.modoAlgoritmo === 'greedy';
      const estilo = ESTILO_ALGORITMO[this.modoAlgoritmo];
      const colorAcento = esGreedy ? '#ff2a85' : '#faff00';
      const texto = (id, valor) => {
        const el = document.getElementById(id);
        if (el) el.innerText = valor;
      };

      texto('kpi-sat', evaluacion.puntaje.toFixed(1));
      texto('kpi-cam', evaluacion.caminataTotal);
      texto('kpi-shows', itinerario.length);
      texto('indicador-tiempo', `${this.tiempoEjecucion.toFixed(2)} ms`);
      texto('indicador-iteraciones', estadisticas.iteraciones ?? 0);
      texto('indicador-evaluaciones', estadisticas.evaluaciones ?? 0);
      texto('indicador-aceptados', esGreedy ? 'N/A' : (estadisticas.movimientosAceptados ?? 0));
      texto('indicador-empeoramientos', esGreedy ? 'N/A' : (estadisticas.empeoramientosAceptados ?? 0));
      texto('indicador-temperatura', esGreedy ? 'N/A' : `${estadisticas.temperaturaFinal ?? 0}°`);

      const cajaInfo = document.getElementById('caja-info-algoritmo');
      if (cajaInfo) cajaInfo.style.backgroundColor = estilo.fondo;
      const tituloAlgo = document.getElementById('titulo-algoritmo-ejecutado');
      if (tituloAlgo) {
        tituloAlgo.innerText = estilo.nombre;
        tituloAlgo.style.color = estilo.texto;
      }
      const badgeFactible = document.getElementById('badge-factible');
      if (badgeFactible) {
        badgeFactible.innerText = evaluacion.esFactible ? 'SIN CHOQUES' : 'CON CHOQUES';
        badgeFactible.style.color = estilo.fondo;
      }
      const dotAlgo = document.getElementById('dot-algoritmo');
      if (dotAlgo) dotAlgo.style.background = estilo.texto;
      const descAlgo = document.getElementById('desc-algoritmo-ejecutado');
      if (descAlgo) {
        descAlgo.style.color = estilo.texto;
        descAlgo.innerText = esGreedy
          ? 'Arma tu ruta eligiendo en cada momento el show que más te conviene.'
          : 'Prueba muchas combinaciones de shows y se queda con la mejor ruta para ti.';
      }

      const totalElegidos = this.seleccionadosDelDia().length;
      texto('resumen-secuencia-titulo', 'TU RUTA');
      texto('resumen-favoritos-excluidos', `${itinerario.length} de ${totalElegidos} artistas en tu ruta`);
      texto('subtitulo-secuencia-horas', itinerario.length > 0
        ? `${itinerario[0].horaInicio} → ${itinerario[itinerario.length - 1].horaFin}`
        : '--:-- → --:--');

      this.dibujarMapaRuta(itinerario, evaluacion);

      const contenedorSecuencia = document.getElementById('contenedor-cronograma-secuencia');
      const contenedorExcluidos = document.getElementById('contenedor-excluidos');
      const contenedorDetalle = document.getElementById('contenedor-detalle-calculo');
      const contenedorComparacion = document.getElementById('contenedor-comparacion');
      const contenedorProceso = document.getElementById('contenedor-proceso');
      if (!contenedorSecuencia) return;

      if (itinerario.length === 0) {
        contenedorSecuencia.innerHTML = `
          <div style="background:#1c1c1c; border:1px solid #363636; padding:16px; text-align:center; color:#b8b8b8; font-size:13px;">
            No tienes artistas seleccionados para este día. Vuelve a Horarios, elige al menos un artista y genera nuevamente tu itinerario.
          </div>`;
        [contenedorExcluidos, contenedorDetalle, contenedorComparacion, contenedorProceso].forEach((c) => { if (c) c.innerHTML = ''; });
        return;
      }

      contenedorSecuencia.innerHTML = this.htmlSecuencia(itinerario, evaluacion);
      if (contenedorExcluidos) contenedorExcluidos.innerHTML = this.htmlExcluidos(excluidos);
      if (contenedorDetalle) contenedorDetalle.innerHTML = this.htmlDetalle(itinerario, evaluacion, colorAcento);
      if (contenedorComparacion) contenedorComparacion.innerHTML = this.htmlComparacion();
      if (contenedorProceso) contenedorProceso.innerHTML = esGreedy ? '' : this.htmlProceso(evaluacion, estadisticas);
    }

    htmlSecuencia(itinerario, evaluacion) {
      return itinerario.map((c, idx) => {
        const esc = ESCENARIOS[c.escenarioId];
        let html = `
          <div style="display:flex; gap:12px; align-items:flex-start; width:100%; margin-bottom:6px;">
            <div style="width:51px; padding-top:4px; display:flex; flex-direction:column; font-family:'Anton'; color:#fff;">
              <span style="font-size:14px;">${c.horaInicio}</span>
              <span style="font-size:11px; color:#b8b8b8;">${c.horaFin}</span>
            </div>
            <div class="tarjeta-brutal" style="flex:1; padding:12px; display:flex; flex-direction:column; gap:4px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                <p style="font-family:'Anton'; font-size:20px; color:#000; margin:0;">${c.artista}</p>
                <span class="pildora-prioridad activa-rosada" style="font-size:9px;">${c.afinidad}% AFINIDAD</span>
              </div>
              <p style="font-size:11px; color:#000; margin:0;">${c.escenarioId} · ${esc.nombre} · ${c.duracion} min</p>
              <div style="display:flex; gap:6px; margin-top:4px; flex-wrap:wrap;">
                <span class="pildora-prioridad activa-verde" style="font-size:9px;">${c.prioridad}</span>
                ${c.esCierre ? '<span class="pildora-prioridad activa-negra" style="font-size:9px;">CIERRE PRINCIPAL ★</span>' : ''}
              </div>
            </div>
          </div>`;

        const trans = idx < itinerario.length - 1 ? evaluacion.transiciones[idx] : null;
        if (trans && trans.caminata > 0) {
          html += `
            <div style="background:#1c1c1c; border:2px solid #ff2a85; display:flex; gap:12px; align-items:center; padding:10px 12px; margin:4px 0 6px 0;">
              <div style="width:51px; display:flex; justify-content:center;"><div style="width:3px; height:44px; background:#ff2a85; border-radius:2px;"></div></div>
              <div style="flex:1; color:#fff;">
                <p style="font-family:'Anton'; color:#ff2a85; font-size:13px; margin:0;">🚶 CAMINATA ENTRE ESCENARIOS (${trans.caminata} MIN)</p>
                <p style="font-size:11px; color:#b8b8b8; margin:2px 0 0 0;">${trans.desde.escenarioId} → ${trans.hacia.escenarioId} · Llegada estimada: ${trans.llegadaMinimaHora}</p>
              </div>
            </div>`;
        }
        if (trans && trans.espera > 0) {
            html += `
              <div style="background:#1c1c1c; border:2px solid #444; display:flex; gap:12px; align-items:center; padding:10px 12px; margin:4px 0 6px 0;">
                <div style="width:51px; display:flex; justify-content:center;"><div style="width:3px; height:44px; background:#666; border-radius:2px;"></div></div>
                <div style="flex:1; color:#fff;">
                  <p style="font-family:'Anton'; color:#b8b8b8; font-size:13px; margin:0;">⏳ ESPERA EN ESCENARIO (${trans.espera} MIN)</p>
                  <p style="font-size:10px; color:#888; margin:2px 0 0 0;">Llegada con anticipación a ${trans.hacia.escenarioId} para asegurar buen lugar.</p>
                </div>
              </div>`;
        }
        return html;
      }).join('');
    }

    htmlExcluidos(excluidos) {
      if (excluidos.length === 0) return '';
      const filas = excluidos.map((ex) => {
        const c = ex.concierto;
        return `
          <div style="border-left:3px solid #ff3b81; padding:6px 0 6px 9px;">
            <div style="display:flex; justify-content:space-between; gap:8px;">
              <strong style="font-family:'Anton'; font-size:14px; color:#fff;">${c.artista}</strong>
              <span style="font-size:10px; color:#ff85a2; white-space:nowrap;">${c.horaInicio}–${c.horaFin} · ${c.escenarioId}</span>
            </div>
            <div style="font-size:11px; color:#ddd; line-height:1.35; margin-top:3px;">${ex.motivo}</div>
          </div>`;
      }).join('');
      return `
        <details class="desplegable-tecnico" style="border-color:#ff3b81;">
          <summary style="color:#ff3b81;">${excluidos.length} ${excluidos.length === 1 ? 'ARTISTA QUEDÓ' : 'ARTISTAS QUEDARON'} FUERA · VER POR QUÉ</summary>
          <div class="contenido-desplegable" style="display:flex; flex-direction:column; gap:6px;">${filas}</div>
        </details>`;
    }

    htmlDetalle(itinerario, evaluacion, colorAcento) {
      const filas = itinerario.map((c, i) => `
        <div style="display:flex; justify-content:space-between; gap:8px; border-left:3px solid ${colorAcento}; padding-left:8px;">
          <span>U<sub>${i + 1}</sub> ${c.artista} = ${c.afinidad} × ${pesoMostrado(c)}</span>
          <strong style="color:${colorAcento}; white-space:nowrap;">${calcularUtilidad(c).toFixed(1)} pts</strong>
        </div>`).join('');

      return `
        <p style="font-size:11px; color:#b8b8b8; margin:0 0 8px 0;">Cada artista vale afinidad × prioridad (Me gusta 1.0 · Favorito 1.25 · Imperdible 1.5). A eso se le resta 0.4 pts por cada minuto caminando.</p>
        <div style="display:flex; flex-direction:column; gap:6px; font-size:12px; font-family:monospace;">${filas}</div>
        <div style="border-top:1px solid #333; margin-top:8px; padding-top:8px; display:flex; flex-direction:column; gap:4px; font-size:12px;">
          <div style="display:flex; justify-content:space-between;"><span style="color:#b8b8b8;">Suma de artistas:</span><strong>${evaluacion.utilidadBruta.toFixed(1)} pts</strong></div>
          <div style="display:flex; justify-content:space-between;"><span style="color:#b8b8b8;">Caminata (${evaluacion.caminataTotal} min × ${PARAMETROS.lambda}):</span><span style="color:#00b4d8;">−${(PARAMETROS.lambda * evaluacion.caminataTotal).toFixed(1)} pts</span></div>
          <div style="display:flex; justify-content:space-between;"><span style="color:#faff00; font-weight:700;">Puntaje F(S):</span><strong style="color:#faff00; font-family:'Anton'; font-size:14px;">${evaluacion.puntaje.toFixed(1)} pts</strong></div>
        </div>`;
    }

    htmlProceso(evaluacion, estadisticas) {
      const inicial = this.resultadoRuta.solucionInicial.puntaje;
      const op = estadisticas.operadores || {};
      const filaOp = (nombre, clave) => `<tr><td>${nombre}</td><td>${op[clave]?.propuestos ?? 0}</td><td>${op[clave]?.aceptados ?? 0}</td></tr>`;
      const fila = (etiqueta, valor) => `<div style="display:flex; justify-content:space-between; gap:10px;"><span style="color:#b8b8b8;">${etiqueta}</span><span style="text-align:right;">${valor}</span></div>`;
      return `
        <div style="display:flex; flex-direction:column; gap:5px; font-size:11px; color:#fff;">
          ${fila('Ruta inicial (Greedy):', `${inicial.toFixed(1)} pts`)}
          ${fila('Mejor ruta encontrada:', `${evaluacion.puntaje.toFixed(1)} pts`)}
          ${fila('Niveles de temperatura × pasos:', `${estadisticas.nivelesTermicos} × ${estadisticas.parametros?.pasosPorNivel}`)}
          ${fila('Vecinos reparados:', estadisticas.vecinosReparados)}
          ${fila('Término:', estadisticas.motivoTermino)}
          <table class="tabla-comparativa">
            <tr><th>OPERADOR</th><th>PROPUESTOS</th><th>ACEPTADOS</th></tr>
            ${filaOp('Inserción', 'insercion')}${filaOp('Intercambio', 'intercambio')}${filaOp('Split 1→2', 'division')}
          </table>
        </div>`;
    }

    htmlComparacion() {
      const cmp = this.comparacion;
      if (!cmp) return '';
      const g = cmp.greedy;
      const r = cmp.recocido;
      const fila = (nombre, vg, vr) => `<tr><td>${nombre}</td><td>${vg}</td><td>${vr}</td></tr>`;
      const fsG = g.resultado.evaluacion.puntaje;
      const fsR = r.resultado.evaluacion.puntaje;
      const diferencia = fsR - fsG;
      const conclusion = diferencia > 0
        ? `El Recocido consigue <strong style="color:#faff00;">+${diferencia.toFixed(1)} pts (+${(100 * diferencia / Math.max(fsG, 1e-9)).toFixed(1)} %)</strong> más que el Greedy.`
        : 'Los dos llegan a la misma ruta con esta selección.';

      return `
        <div style="display:flex; flex-direction:column; gap:8px;">
          <span style="font-size:11px; color:#b8b8b8;">Mismos ${cmp.n} artistas para los dos algoritmos.</span>
          <table class="tabla-comparativa">
            <tr><th>INDICADOR</th><th><span class="tag-greedy">GREEDY</span></th><th><span class="tag-recocido">RECOCIDO</span></th></tr>
            ${fila('F(S)', fsG.toFixed(1), fsR.toFixed(1))}
            ${fila('Shows en ruta', g.resultado.itinerario.length, r.resultado.itinerario.length)}
            ${fila('Caminata (min)', g.resultado.evaluacion.caminataTotal, r.resultado.evaluacion.caminataTotal)}
            ${fila('Conflictos', g.resultado.evaluacion.cantidadConflictos, r.resultado.evaluacion.cantidadConflictos)}
            ${fila('Tiempo (ms)', g.tiempo.toFixed(3), r.tiempo.toFixed(3))}
            ${fila('Iteraciones', g.resultado.estadisticas.iteraciones, r.resultado.estadisticas.iteraciones)}
            ${fila('Evaluaciones F(S)', g.resultado.estadisticas.evaluaciones, r.resultado.estadisticas.evaluaciones)}
          </table>
          <p style="font-size:11px; color:#b8b8b8; margin:0; line-height:1.4;">${conclusion}</p>
        </div>`;
    }
  }

  window.ControladorApp = ControladorApp;
  window.addEventListener('DOMContentLoaded', () => {
    window.app = new ControladorApp();
  });
})();
