# Imperios de Bruma

Estrategia medieval original para escritorio con campaña para dos a seis participantes en un mismo dispositivo y escaramuzas contra la IA. El juego se ejecuta en el navegador y utiliza gráficos y música procedurales.

## Jugar

Abre **Imperios-de-Bruma.html** con Chrome o Edge. Para obtener el archivo desde el código fuente, usa Node 22.22 y npm en la raíz del proyecto.

```sh
npm ci
npm run build
```

El archivo está en `dist/Imperios-de-Bruma.html`. También puedes ejecutar `npm run dev` y abrir la dirección local que muestra Vite. Usa siempre el mismo navegador y la misma dirección para recuperar las partidas. El archivo local y el servidor de desarrollo tienen almacenamientos independientes.

## Escaramuza

Selecciona terreno, tamaño, civilización, dificultad, reservas, velocidad y semilla. Tu ciudad empieza en el norte. El objetivo es destruir la ciudad del sur.

- Usa punto para localizar aldeanos y envíalos con clic derecho a las bayas o la madera. Los recursos se entregan automáticamente.
- Selecciona la ciudad para entrenar aldeanos o investigar una edad. Las casas amplían el límite de población. El molino desbloquea granjas y cada resiembra consume 50 de madera.
- Selecciona un aldeano y elige un edificio. Confirma la posición en verde con clic izquierdo. El botón Más abre otras páginas de órdenes.
- Selecciona el cuartel para entrenar infantería. Protege los arqueros y ataca desde las colinas. La altura modifica el daño en un 25 %. El taller fabrica asedio.
- Los monjes curan automáticamente y pueden convertir enemigos. Haz clic derecho en una reliquia para que el monje la lleve al monasterio. El mercado permite comerciar en lotes de 100.
- La partida táctica se guarda cada 60 segundos. También puedes usar Menú → Guardar y salir. Hay una ranura táctica y una campaña. Comenzar otro combate reemplaza la ranura táctica.

## Campaña

Elige dominación o misión y despliegue rápido o por turnos. En el modo de dos jugadores participa una fuerza neutral. Reparte los refuerzos, elige un dominio con al menos dos tropas y selecciona un rival vecino. Puedes resolver el ataque mediante dados o dirigir el asalto en la arena. Los ataques de los bots se resuelven por dados. Fortificar permite transferir tropas una vez por turno entre territorios aliados conectados.

El bioma determina reservas y terreno. Las tropas se convierten en unidades hasta el límite de población que dejan los tres aldeanos. El resultado se transforma proporcionalmente en guarniciones, con el contingente original como límite. Retirada conserva los supervivientes. Resolver con dados calcula el enfrentamiento estratégico completo.

## Controles

| Acción | Control |
| --- | --- |
| Seleccionar, seleccionar tipo o grupo | Clic, doble clic o arrastre izquierdo |
| Añadir o quitar | Shift con selección |
| Mover, atacar, recolectar, cazar, reparar, guarecerse o fijar reunión | Clic derecho |
| Cámara | Flechas, WASD sostenido, arrastre central, bordes o minimapa |
| Zoom | Rueda sobre el punto de interés |
| Órdenes contextuales | Q W E R A S D F breves |
| Avance con ataque o detener tropas | A y clic o S cuando no hay otra orden asignada |
| Grupos | Ctrl + 1–9 guarda, 1–9 llama |
| Aldeano inactivo, ciudad, alerta | Punto, H, espacio |
| Pausa con órdenes | P o F3 |
| Cancelar o abrir menú | Esc |
| Eliminar selección con confirmación | Supr |
| Rendimiento, colisiones, rutas y estados | F9 |

## Estructura

- `src/core` contiene reloj fijo de 60 Hz, límite de 50 ms por fotograma, semilla, eventos y serialización.
- `src/sim` contiene el mundo, IA, economía, colisiones y combate. `src/engine` integra la campaña.
- `src/render` proyecta el terreno a 96 × 48, almacena fragmentos de terreno y sprites, interpola posiciones y dibuja el minimapa.
- `src/audio` reproduce sonido espacial y música original. Para añadir archivos propios antes de compilar, usa `public/assets/audio/music/ambient.mp3`, `music/combat.mp3`, `taunts/order.wav` o `sfx/hit.wav` bajo la misma carpeta de audio. Admite MP3 y WAV.
- `src/ui` y `src/components` contienen los controles y pantallas. El HUD observa el motor a 10 Hz.
- Los sprites opcionales se leen al compilar desde `public/assets/sprites/{nombre}-{acción}.png`. Cada hoja tiene cuatro columnas de fotogramas y ocho filas de orientación. Las acciones son idle, walk, attack y gather. El paquete por defecto genera todos los gráficos localmente.

## Verificar

```sh
npx tsc --noEmit
npm test
npm run build
node play.mjs --offline
```

Con Chrome instalado y Vite en 127.0.0.1:5173, ejecuta `node smoke.mjs` para recorrer la campaña y `node play.mjs` para recorrer la escaramuza desde un perfil temporal.
