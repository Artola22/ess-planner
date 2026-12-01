# Guía de estilo · ESS Planner

Esta guía recoge el estilo visual de la web de European School of Sports (ess.school) y cómo se traslada a ESS Planner. Todo lo que aparece aquí está en un solo archivo de tema: `src/theme/theme.ts`. Los componentes no usan colores, fuentes ni radios sueltos.

## De dónde salen los datos

| Fuente | Qué se ha sacado |
|---|---|
| HTML de `https://ess.school/en/`, `/en/sports/tennis/` y `/en/about-ess/` (descargados el 1-12-2026) | Estructura, textos, clases de botones, horario "A day at ESS" |
| Hoja de estilos única de la web (`/_next/static/immutable/chunks/1im2eii58fxgw.css`, 83 KB) | Variables CSS: colores `--color-*`, tipografías `--font-*`, tamaños `--text-*`, radios `--radius-*`, interlineados `--leading-*`, espaciados `--spacing-*` |
| Etiquetas `<link rel="preload">` del HTML | Archivos de fuente: `karla_latin…woff2` y `montserrat_latin…woff2` |
| Capturas en escritorio (1440 × 900) y móvil (390 × 844) | Referencia visual. Están en `docs/referencias/` |

Los nombres de las variables de su CSS están en español (grafito, marfil, coral, rosa, amarillo, pastilla, boton…). He mantenido esos mismos nombres en el tema para que cualquier persona de ESS los reconozca.

**Instagram:** no se ha podido consultar. Instagram bloquea el acceso automático sin sesión (ya pasó en la auditoría anterior). La guía se basa solo en la web. Cuando ESS lo autorice conviene revisar su feed para afinar las fotos.

**Logotipo:** no se incrusta. El logo de ESS es un sol con rayos en degradado amarillo → coral → rosa sobre el texto "ESS". En la app hay un hueco de logo configurable (`src/config/brand.ts`) que por defecto muestra un monograma genérico.

## Paleta (valores reales de su CSS)

### Colores base

| Token | Hex | Uso en su web | Uso en ESS Planner |
|---|---|---|---|
| `marfil` | `#FFFBF3` | Fondo de la página (`body`) y texto sobre fondos oscuros | Fondo general, texto sobre oscuro |
| `marfil-200` | `#F7F0E4` | Hover de los menús, superficies suaves | Fondos de tarjetas secundarias, hover |
| `grafito` | `#445469` | Color del texto (`body`) | Texto principal, área Educación |
| `grafito-500` | `#5F6D7E` | Texto secundario | Texto secundario, metadatos |
| `grafito-900` | `#2B3644` | Títulos y secciones oscuras, botón secundario | Cabecera, títulos, bandas oscuras |
| `grafito-950` | `#1E2733` | Hover del botón oscuro | Hover del botón oscuro, pie |
| `coral` | `#D85A60` | Acentos, palabras destacadas en titulares | Detalles decorativos |
| `coral-300` | `#DE7276` | Acentos sobre oscuro | Acentos sobre oscuro |
| `coral-600` | `#BC4048` | **Botón principal** ("Request information"), enlaces | Botón principal, enlaces, área Deporte |
| `coral-700` | `#A93840` | Hover del botón principal | Hover, texto del área Deporte sobre tinte |
| `rosa` | `#D96075` | Detalles del logo y gráficos | Estado "Propuesta de otro horario" |
| `rosa-300` / `rosa-700` | `#EB92A6` / `#BC4D63` | Variantes | Variantes del estado anterior |
| `amarillo` | `#FABA65` | Cifras y horas sobre fondo oscuro, botón sobre oscuro | Área Residencia, horas de "Mi día" sobre oscuro |
| `trazo` | `#8190A0` | Líneas e iconos | Bordes de campos |
| `linea` | `#445469` al 16 % | Separadores | Separadores, bordes de tarjeta |

Fuentes en su CSS: `--color-marfil`, `--color-grafito-900`, `--color-coral-600`, etc. `#1E2733` aparece como color de hover del botón oscuro (`hover:bg-[#1e2733]`).

### Colores de las tres áreas

Salen de la propia paleta. Cada área tiene un color fuerte (bloques del calendario), un tinte claro (fondos) y un icono, para no depender solo del color.

| Área | Color fuerte | Texto encima | Contraste | Tinte | Texto sobre tinte | Contraste | Icono |
|---|---|---|---|---|---|---|---|
| Deporte | `#BC4048` (coral-600) | marfil | 5,13 : 1 ✅ AA | `#F6E2E3` | `#A93840` | 5,08 : 1 ✅ AA | Trofeo |
| Educación | `#445469` (grafito) | marfil | 7,49 : 1 ✅ AAA | `#E5E8ED` | `#2B3644` | 9,98 : 1 ✅ AAA | Birrete |
| Residencia | `#FABA65` (amarillo) | grafito-900 | 7,16 : 1 ✅ AAA | `#FDEFD9` | `#2B3644` | 10,81 : 1 ✅ AAA | Casa |

Por qué así: coral es el color de energía de la marca (botones y acentos), encaja con el deporte. Grafito es el color serio y "de aula" de la web. Amarillo es el color de las horas en su horario "A day at ESS" y de los detalles cálidos, encaja con la vida en la residencia. Son tres tonos muy distintos (rojo, azul pizarra, amarillo) y también se distinguen por luminosidad, lo que ayuda a personas con daltonismo.

### Colores de estado de las solicitudes

| Estado | Color | Nota |
|---|---|---|
| Pendiente | amarillo con texto grafito-900 | Espera de acción |
| Aprobada | `#2F6B4F` (verde) sobre `#E3EFE8` | **No está en su paleta.** ESS no tiene verde; lo añado porque "aprobado" necesita una señal inequívoca. Es un verde apagado que combina con grafito. Contraste 5,33 : 1 ✅ |
| Rechazada | coral-700 sobre tinte coral | |
| Propuesta de otro horario | `#A3404F` sobre `#FBE7EC` | Su rosa-700 (`#BC4D63`) da 4,05 : 1 sobre el tinte y no llega a AA; uso un rosa algo más oscuro de la misma familia: 5,21 : 1 ✅ |
| Cancelación solicitada | grafito-500 tachado | |

## Tipografías

Las dos son de Google Fonts y libres (licencia SIL Open Font License), así que se usan tal cual. En la app se cargan desde el paquete `@fontsource`, sin depender de Google.

| Uso | Familia | Pesos | Fuente |
|---|---|---|---|
| Titulares, botones, menús, cifras | **Montserrat** | 600, 700, 800 | `--font-titular` |
| Texto, formularios, etiquetas | **Karla** | 400, 500, 600, 700 | `--font-cuerpo` |

### Escala (valores de su CSS)

| Token | Su valor | En la app |
|---|---|---|
| `display-hero` | `clamp(40px, 5.4vw, 84px)`, interlineado 0,96, tracking −0,035em, peso 800 | Titular de la cabecera de cada perfil (algo más pequeño, `clamp(32px, 4.4vw, 60px)`, porque es una app, no una portada) |
| `display-m` | `clamp(25px, 2.9vw, 39px)` | Títulos de sección |
| `titular-l` / `m` / `s` | 26 / 20 / 18 px, interlineado 1,05 | Títulos de tarjeta |
| `destacado` | 19 px | Botones grandes |
| `boton` | 16 px | Botones |
| `base` | 15 px, interlineado 1,5 | Texto |
| `rotulo` | 13 px, tracking 0,08em, MAYÚSCULAS | Etiquetas pequeñas ("DEPORTE", "PASO 1") |
| `micro` | 12 px | Metadatos |
| `hora-grande` | `clamp(56px, 10vw, 140px)` | Horas de "Mi día" (reducido a `clamp(36px, 5vw, 64px)`) |

Los titulares de su web son Montserrat 800 con tracking negativo (`--tracking-display: -.035em`) y, a veces, una palabra en coral ("That model **didn't exist** in **Spain**"). La app repite ese recurso en las cabeceras ("Tu semana, **en un solo sitio**").

## Forma

| Token | Valor | Uso |
|---|---|---|
| `radius-boton` | 8 px | Botones y menús |
| `radius-panel` | 12 px | Tarjetas y paneles |
| `radius-foto` | 16 px | Fotos y cabeceras con imagen |
| `radius-campo` | 4 px | Campos de formulario |
| `radius-pastilla` | 999 px | Chips, filtros, avatares |

**Sombras:** su web casi no usa sombras: separa con bordes finos (`linea`, 16 % de grafito) y cambios de fondo. La app sigue esa regla: bordes finos y una única sombra suave para paneles flotantes (diálogos y menús), `0 12px 40px rgba(43,54,68,.16)`.

**Espaciado:** unidad de 4 px; secciones de 56–72 px en escritorio (`--spacing-seccion-apretada`), elementos a 32 px. En la app, más compacto: 24–40 px entre bloques.

**Cabecera:** alta 88 px y compacta 68 px (`--header-alto`). La app usa 64 px por la barra "Ver como".

**Movimiento:** `cubic-bezier(.16, 1, .3, 1)` (`--ease-salida`) en 200–220 ms. Se respeta `prefers-reduced-motion`.

## Componentes

- **Botón principal:** fondo coral-600, texto marfil, Montserrat 700, 16 px, radio 8 px, borde 2 px del mismo color, relleno 15 × 28 px. Hover: coral-700. Sin mayúsculas. (Su "Request information").
- **Botón oscuro:** fondo grafito-900, texto marfil, hover `#1E2733`.
- **Botón contorno:** transparente con borde 2 px; sobre oscuro, borde marfil al 50 %.
- **Enlace con flecha:** "See prices →", subrayado, Montserrat 700.
- **Pasos numerados:** número grande en Montserrat 800 + título + texto corto ("1 Your sport", "2 Your academic route"…). Se reutiliza en "Pedir cita".
- **Horario "A day at ESS":** hora enorme a la izquierda, actividad a la derecha, etiqueta del área (Residence / Training / Academic) en una pastilla. El fondo pasa de marfil a grafito-900 al bajar (día → noche). Se reutiliza en "Mi día".
- **Tarjetas:** fondo marfil o grafito-900, borde fino `linea`, radio 12 px, sin sombra.
- **Pastillas/chips:** radio 999 px, `rotulo` en mayúsculas.
- **Foco de teclado:** contorno 2 px coral-600 con separación de 3 px (lo usa su web).

## Fotografía

Su web: deporte al aire libre con luz cálida (atardecer, amanecer, tierra batida), tomas cenitales y retratos de estudio de los entrenadores, con un velo oscuro (`--color-velo-hero: #141a229e`) para que el texto blanco se lea.

En la app: fotos libres de Unsplash (licencia Unsplash, uso gratuito sin atribución obligatoria), descargadas a `public/img/` y con el mismo velo oscuro. No se usa ninguna foto de su web.

| Archivo | Uso | Foto en Unsplash |
|---|---|---|
| `tennis.jpg` | Tenis | images.unsplash.com/photo-1554068865-24cecd4e34b8 |
| `padel.jpg` | Pádel | images.unsplash.com/photo-1612534847738-b3af9bc31f0c |
| `golf.jpg` | Golf | images.unsplash.com/photo-1535131749006-b7f58c99034b |
| `football.jpg` | Fútbol | images.unsplash.com/photo-1517466787929-bc90951d0974 |
| `basketball.jpg` | Baloncesto | images.unsplash.com/photo-1546519638-68e109498ffc |
| `study.jpg` | Educación | images.unsplash.com/photo-1434030216411-0b793f4b4173 |
| `together.jpg` | Tutor | images.unsplash.com/photo-1522202176988-66273c2fd55f |
| `clay.jpg` | Coordinación | images.unsplash.com/photo-1599586120429-48281b6f0ece |

El alumno y su familia ven la foto de su deporte. `study.jpg` queda disponible para futuras pantallas de Educación.

## Tono de voz

Su web: seguro, directo, aspiracional, frases cortas, segunda persona. "Who says you have to choose?", "No one should have to choose. Or leave.", "It fails for lack of structure."

Reglas para la app:

1. Frases cortas. Una idea por frase.
2. Tú, no usted. "Tu semana", "Pide tu cita".
3. En positivo: decir lo que pasa, no lo que falla. "Tu tutor lo revisa hoy" mejor que "Solicitud no procesada".
4. Verbos de acción en los botones: "Pedir cita", "Aprobar", "Proponer otra hora".
5. Nada de jerga técnica ("evento", "registro", "sincronizar") en lo que ve el alumno o la familia.

Ejemplos usados: "Tu semana, en un solo sitio." · "Pide tu cita. Tu tutor se encarga del resto." · "Nada pendiente. Buen trabajo." · "Todo tu equipo, en una vista."
