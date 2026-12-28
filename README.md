# Imperios de Bruma

Juego de estrategia local para escritorio. Una campaña por turnos conecta 42 dominios originales en seis regiones. Las batallas se resuelven por dados o en una arena en tiempo real. La campaña admite de dos a seis participantes en el mismo dispositivo. Los bots resuelven sus ataques con dados. En la arena, una persona dirige el ataque y la IA controla la defensa.

## Ejecución

Con Node 22.22 y npm, desde la raíz del proyecto:

```sh
npm ci
npm run dev
```

Abre la dirección local que muestra Vite. Para generar la versión estática ejecuta `npm run build` y sirve el directorio `dist` por HTTP. Los gráficos y efectos de sonido se generan en el cliente.

## Campaña

Elige victoria por dominación o misión. Con dos jugadores hay una tercera fuerza neutral. Puedes repartir las tropas automáticamente o desplegar los refuerzos iniciales por turnos. En cada turno, reparte todos los refuerzos, elige un dominio con dos o más tropas y un vecino de otro color. Puedes lanzar los dados una vez o hasta que un bando agote sus tropas comprometidas. Fortificar permite mover tropas una sola vez por una ruta aliada.

Cada dominio aporta reservas según su bioma. Las reservas alimentan la siguiente batalla táctica. Se gana destruyendo la ciudad enemiga. Las tropas comprometidas se convierten en unidades hasta el límite de población que dejan tres aldeanos. El número de supervivientes militares se convierte proporcionalmente en guarnición, con un máximo igual al contingente original. Retirarse conserva los supervivientes de ambos bandos. Dados vuelve a resolver el enfrentamiento estratégico completo.

El navegador guarda una campaña en localStorage. Iniciar otra la reemplaza. Si recargas durante una batalla, vuelves al mapa previo al combate.

## Controles tácticos

| Acción | Control |
| --- | --- |
| Seleccionar, seleccionar tipo visible o grupo | Clic, doble clic o arrastre izquierdo |
| Mover, atacar, recolectar, construir, reparar o fijar reunión | Clic derecho sobre destino |
| Cámara | Flechas, WASD sostenido, arrastre central, clic o arrastre en minimapa |
| Zoom | Rueda sobre el punto de interés |
| Avanzar atacando | A breve y clic |
| Detener | S breve |
| Grupos | Ctrl + 1–9 para guardar, 1–9 para llamar |
| Aldeano inactivo, ciudad | Punto, H |
| Pausa con órdenes | Espacio |
| Construir, entrenar o investigar | Teclas indicadas en el panel contextual |
| Cancelar colocación | Esc |

## Arquitectura y validación

Los datos se encuentran en `src/data`. El motor estratégico está en `src/engine/risk`. El puente de batalla está en `src/engine/bridge.ts`. La simulación de `src/engine/rts` avanza a 20 Hz. Canvas interpola posiciones en cada fotograma. Zustand actualiza el HUD a un máximo de 8 Hz. La generación del terreno usa una semilla por dominio. La campaña y los dados usan aleatoriedad independiente.

```sh
npx tsc --noEmit
npm test
npm run build
```

Con Vite en 127.0.0.1:5173 y Chrome instalado, `node smoke.mjs` prueba el flujo de campaña, la arena, la pausa, la retirada y la recuperación de partida en un perfil aislado.
