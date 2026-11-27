# RoadToFest · Planificador de Festival

Aplicación móvil para la planificación y generación de rutas de conciertos en festivales de música con múltiples escenarios en simultáneo.

**Integrantes:** Ashly Torrejón, Bruno Orrego  
**Asignatura:** Complejidad de Algoritmos  
**Universidad Central de Chile - Sede Coquimbo**  

---

## Estructura de las 3 Pantallas

1. **Pantalla 1 (Inicio / Login): `Acceso · RoadToFest`**
   - Bienvenida con el diseño festivalero de alta fidelidad basado en Figma.
   - Formulario de acceso con correo y contraseña.
   - Botón principal de ingreso (`INGRESAR AL FESTIVAL`) y acceso rápido.

2. **Pantalla 2 (Panel Principal): `Horarios y Artistas`**
   - **Selector interactivo desplegable de días:** Permite filtrar y alternar de forma dinámica la programación completa entre **VIERNES**, **SÁBADO** y **DOMINGO**.
   - Cartel de presentaciones ordenado por los 4 escenarios (Cenco Malls, Banco de Chile, Alternative y Perry's).
   - Alternador entre vista de grilla por escenario y timeline horario (17:00–23:30).
   - Buscador de artistas en tiempo real.
   - Configuración de preferencias por artista: afinidad numérica (1 a 100) mediante deslizadores y nivel de prioridad (Me Gusta, Favorito, Imperdible).
   - Botón flotante `⚡ GENERAR Y OPTIMIZAR RUTAS`, que ejecuta una solución inicial Greedy y luego la mejora con recocido simulado.

3. **Pantalla 3 (Resultado): `Ruta e Itinerario Optimizado`**
   - Mapa ilustrativo del Parque O'Higgins con la ubicación de los escenarios y la ruta a pie recomendada, sincronizado con el día seleccionado.
   - **Greedy + recocido simulado:** Construye un baseline factible mediante densidad de utilidad y luego explora vecinos con inserción, intercambio y split. Puede aceptar temporalmente movimientos peores o con llegada tardía mediante el criterio de Metropolis, y conserva como salida la mejor solución factible visitada. Si no hay artistas seleccionados, no genera shows automáticamente.
   - Métricas en vivo: puntaje de satisfacción neta, minutos totales de caminata y verificación de conflictos en ruta (0 conflictos).
   - Detalle de la secuencia cronológica con horarios de inicio, fin, tiempos de traslado y tarjetas explicativas de artistas excluidos por cruce de horario.

---

## Archivos del Proyecto

```text
roadtofest/
├── index.html                 # Aplicación móvil completa (abrir directamente en navegador)
├── README.md                  # Documentación explicativa del proyecto
├── INFORME_LABORATORIO_7.md   # Informe del prototipo funcional
├── assets/                    # Recursos visuales y capturas oficiales
│   ├── screen1_export.png     # Captura de Pantalla 1
│   ├── screen2_export.png     # Captura de Pantalla 2
│   ├── screen3_export.png     # Captura de Pantalla 3
│   └── *.jpeg, *.svg          # Imágenes de artistas y trazados de mapa
└── src/
    ├── app.js                 # Controlador lógico principal de eventos y vistas
    ├── estilos.css            # Estilos CSS autónomos (diseño neo-brutalista)
    ├── datosFestival.js       # Base de datos del festival (días, escenarios, tiempos)
    ├── evaluador.js           # Cálculo de función objetivo y restricciones
    ├── algoritmoInicial.js    # Algoritmo base conservado como referencia
    └── recocidoSimulado.js    # Heurística principal de optimización
```

---

## Cómo Ejecutar el Proyecto

No requiere Node.js ni compilación previa. Se abre directamente en cualquier navegador moderno:
1. Haz doble clic en el archivo `index.html`.
2. O bien, ábrelo desde la terminal con:
   ```powershell
   Start-Process index.html
   ```
