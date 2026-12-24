# 🐱 SUPER MICHIS v2.0 — Salem, Luna, Yoshi & Mario Kart (16-Bit SNES)

Videojuego web retro 16-bits estilo **Super Mario World + Super Mario Kart (SNES)** protagonizado por **Salem**, **Luna (Luni)** y **tus propios personajes creados con selfie**, con Yoshi, 5 Mundos + Mundo Estrella secreto, música chiptune 100% sintética (Web Audio API) y multijugador en tiempo real por Wi-Fi local o Internet (HTTPS).

---

## ✨ Novedades Versión 2.0

- **🎭 Selector Universal + Creador de Personaje con Selfie:**
  - Disponible tanto en **Un Jugador** como en **Multijugador**.
  - En salas multijugador, **Salem** y **Luna** son exclusivos (si alguien los elige aparece *"En uso por [Nombre]"* hasta que salga o cambie).
  - Crea tu propio personaje con nombre, color de gorra/traje y foto de tu cara (cámara en vivo con guía ovalada + botón alternativo de cámara/galería para móviles en HTTP). Se recorta en `96×96` transparente, se guarda en `localStorage` y se comparte en tiempo real por Socket.IO.
- **🦖 Yoshi (Super Mario World + 1 Revivir por Nivel):**
  - Eclosiona desde bloques `?` con huevo (`🥚`).
  - Súbete, bájate (incluso en el aire con `E`/`C` o `↑ + Saltar` para impulso extra) y saca la lengua con `Shift`/`X` para comer enemigos, frutas y caparazones (rojo = fuego triple, azul = alas/impulso aéreo, amarillo = golpe sísmico).
  - Si recibes un golpe montado, Yoshi huye asustado para que puedas volver a atraparlo. Además, **Yoshi revive 1 vez por nivel** en una burbuja brillante si cae a un precipicio o lava.
- **🌍 5 Mundos Principales + ⭐ Mundo Estrella + Tuberías Warp:**
  1. **Mundo 1 — Pradera Gatuna** (colinas, cuarto secreto en tubería, salida secreta con llave y *Copa Pradera Kart*).
  2. **Mundo 2 — Cuevas de Estambre** (cuarto secreto, salida secreta y tubería Warp al Mundo 3).
  3. **Mundo 3 — Isla Tropical / Playa** (agua tropical, plataformas flotantes, tubería Estrella y *Copa Playa Kart*).
  4. **Mundo 4 — Montaña Nevada** (nieve y bloques de hielo resbaladizos `I`, bloques invisibles y salida secreta).
  5. **Mundo 5 — Castillo del Rasguño** (lava, puentes móviles y Jefe Final: **Mega Aspiradora Robot**).
  6. **⭐ Mundo Estrella (Secreto):** Mapa constelación en estrella con Yoshis de colores especiales (rojo, azul, amarillo), atajo directo al Mundo 5 y **🌈 Pista Arcoíris Kart**.
- **🏎️ Modo Carreras estilo Super Mario Kart:**
  - 3 circuitos (*Circuito Pradera*, *Circuito Playa* y *Pista Arcoíris*), conteo `3-2-1-¡YA!`, 3 vueltas, minimapa, velocímetro, tabla de posiciones, derrape con mini-turbo, paneles turbo e ítems (`🌿 Catnip Turbo`, `🧶 Bola de Estambre`, `🐢 Caparazón`, `⭐ Estrella`).
  - Karts personalizados con la cara real de cada jugador (Salem, Luna o Selfie) y multijugador en tiempo real completado con bots IA.

---

## 🎮 Controles

| Acción | Plataformas (PC) | Mario Kart (PC) | Celular / Tablet |
|---|---|---|---|
| Mover / Girar | Flechas o `W A S D` | `←` `→` o `A` `D` | Cruceta izquierda |
| Saltar / Acelerar | `Espacio` o `Z` | `↑` / `W` / `Espacio` | Botón `B` |
| Correr / Lengua / Ítem / Derrape | `Shift` o `X` | `Shift` o `X` | Botón `Y` |
| Bajar de Yoshi / Usar Ítem | `E` o `C` | `E` o `C` | Botón `X` |
| Entrar a Tubería / Frenar | `↓` o `S` | `↓` / `S` / `Enter` | Cruceta abajo / Botón `A` |
| Pausa / Configuración | `Esc` o `P` | `Esc` o `P` | Botón `⚙️` |

---

## 🚀 Cómo Ejecutar en Local (PC + Wi-Fi Local)

```bash
npm install
npm start
```

El servidor arranca escuchando en `0.0.0.0:3000` y detecta automáticamente tu IP local Wi-Fi (ej. `http://192.168.x.x:3000`) mostrando un código QR en el Lobby.

### 🔧 Paso a paso: Abrir el puerto `3000` en el Firewall de Windows (para Wi-Fi local)
Si tus celulares o tablets en el mismo Wi-Fi no logran abrir la URL local:

**Opción rápida (PowerShell como Administrador):**
1. Abre el menú Inicio, busca **PowerShell**, haz clic derecho y elige **Ejecutar como administrador**.
2. Ejecuta este comando:
   ```powershell
   New-NetFirewallRule -DisplayName "Super Michis TCP 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private
   ```
3. Asegúrate de que tu red Wi-Fi en Windows esté configurada como **Perfil Privado** (*Configuración → Red e Internet → Wi-Fi → Propiedades → Perfil de red: Privado*).

**Opción visual (Panel de Control):**
1. Abre **Firewall de Windows Defender con seguridad avanzada** (`wf.msc`).
2. Haz clic en **Reglas de entrada → Nueva regla...**.
3. Selecciona **Puerto → Siguiente → TCP → Puertos locales específicos: `3000`**.
4. Elige **Permitir la conexión**, marca **Privado** y ponle nombre `Super Michis 3000`.

---

## 🌐 Cómo Desplegar Gratis en Internet con HTTPS (GitHub + Render.com)

Al desplegar en Render obtendrás una URL pública **`https://tu-app.onrender.com`** con **HTTPS automático** (necesario para usar la cámara en vivo `getUserMedia` en celulares y jugar con amigos desde cualquier lugar del mundo):

1. **Crea un repositorio en GitHub** y sube el proyecto:
   ```bash
   git init
   git add .
   git commit -m "Super Michis v2.0"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/Super-Michis.git
   git push -u origin main
   ```
   *(El archivo `.gitignore` ya ignora `node_modules` automáticamente.)*
2. **Despliega en [Render.com](https://render.com) (Plan Free):**
   - Inicia sesión con GitHub en Render.
   - Haz clic en **New + → Blueprint** (detecta automáticamente `render.yaml`) **o** **New + → Web Service** y selecciona tu repositorio `Super-Michis`.
   - Verifica la configuración (ya incluida en `render.yaml`):
     - **Runtime:** `Node`
     - **Build Command:** `npm install`
     - **Start Command:** `npm start`
     - **Health Check Path:** `/health`
   - Haz clic en **Deploy Web Service**.
3. En ~1 minuto Render te dará tu enlace `https://super-michis-xxxx.onrender.com`.
   - El juego detecta automáticamente que está en HTTPS y genera el **código QR de invitación online** en el Lobby y en cada Sala.
   - **Nota del plan gratuito de Render:** Si pasa 15 minutos sin visitas, el servidor duerme y tarda ~30 segundos en despertar al abrir la URL.

---

## 📁 Estructura del Proyecto

```text
Super-Michis/
├── assets/                   # Fotos originales (Salem.jpg, Luni.jpg)
├── scripts/
│   └── extract-faces.js      # Extractor automático de caras transparentes (sharp)
├── public/
│   ├── assets/               # Caras procesadas (salem-face.png, luna-face.png)
│   ├── css/style.css         # Interfaz SNES, Selfie Creator y mando táctil adaptable
│   ├── js/
│   │   ├── audio.js          # Sintetizador chiptune (9 temas + SFX Yoshi/Kart/Pipes)
│   │   ├── character-creator.js # Creador de personajes con cámara selfie + compresión 96x96
│   │   ├── game.js           # Motor 2D con Yoshi, tuberías, hielo, secretos y co-op
│   │   ├── input.js          # Teclado + mando táctil adaptable (Plataformas / Kart)
│   │   ├── kart.js           # Motor de carreras Super Mario Kart (3 pistas + IA + online)
│   │   ├── levels.js         # 5 Mundos principales + Mundo Estrella (19 nodos)
│   │   ├── main.js           # Lobby universal, Salas exclusivas, HUD, QR y guardado
│   │   ├── net.js            # Cliente Socket.IO relativo (HTTPS + Wi-Fi local)
│   │   ├── overworld.js      # Mapa interactivo de 5 Mundos + constelación Mundo Estrella
│   │   └── sprites.js        # Renderizador 16-bits (Salem, Luna, Selfies, Yoshi y Karts)
│   └── index.html
├── server.js                 # Express + Socket.IO + QR auto-Web/Wi-Fi + /health
├── render.yaml               # Configuración 1-clic para Render.com (HTTPS + WebSockets)
├── .gitignore
├── package.json
└── README.md
```
