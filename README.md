# RoadToFest

Aplicación móvil para planificar tu ruta de conciertos en un festival con varios escenarios. Eliges a tus artistas, les das una afinidad y una prioridad, y la app arma el mejor itinerario evitando choques de horario y considerando el tiempo de caminata entre escenarios.

**Integrantes:** Ashly Torrejón · Bruno Orrego
**Asignatura:** Complejidad de Algoritmos · Universidad Central de Chile, Sede Coquimbo

## Cómo usarla

- **En el navegador:** abrir `public/index.html` (doble clic).
- **En Android:** `npm install`, luego `npm run sync` y `npm run open:android`, y ejecutar desde Android Studio.

En la app: **Ingresar** → elegir artistas del cartel → elegir **Recocido Simulado** o **Greedy** → **Generar y optimizar rutas**.

## Algoritmos

- **Greedy:** arma la ruta paso a paso eligiendo, entre los shows que se solapan, el de mayor utilidad por minuto.
- **Recocido Simulado:** parte de la ruta del Greedy y prueba cambios (agregar, intercambiar o dividir shows), aceptando a veces rutas peores para no quedarse estancado. Devuelve la mejor ruta encontrada.

El puntaje de una ruta es la suma de afinidad × prioridad de cada artista, menos 0.4 puntos por minuto caminando.

## Estructura

```text
public/
├── index.html
├── assets/
└── src/
    ├── datosFestival.js     # escenarios, tiempos de caminata y cartel
    ├── evaluador.js         # puntaje de una ruta
    ├── algoritmoGreedy.js
    ├── recocidoSimulado.js
    ├── app.js               # interfaz
    └── estilos.css
android/                     # proyecto Android (Capacitor)
```

Horarios y escenarios de ejemplo, no oficiales.
