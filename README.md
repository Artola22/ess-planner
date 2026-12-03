# ESS Planner · Demo

Demo del calendario integral para alumnos de European School of Sports: cada alumno ve en un solo calendario sus tres áreas (**Deporte**, **Educación** y **Residencia**), pide citas con el psicólogo, el nutricionista, el fisio, clases de refuerzo o tutorías, y su tutor las gestiona.

Es una **demo**: no hay servidor ni login, y los datos son inventados. Lo que hagas se guarda solo en el navegador donde lo hagas. El botón **Restablecer demo** (arriba a la derecha) devuelve todo al estado inicial.

---

## Elegir perfil

Al abrir la app aparece **¿Desde qué perfil quieres verla?**: eliges Alumno, Tutor, Familia o Coordinación, y después la persona (por ejemplo, Lucía Fernández o la Familia de Noah). No hay cuentas ni contraseñas: es una demo, y la pantalla lo indica en pequeño. Para cambiar de perfil durante la presentación, pulsa tu nombre (arriba a la derecha) → **Cambiar de perfil**.

## Guion de 5 minutos para enseñarla

1. **Elige Alumno · Lucía Fernández (tenis).** Se abre con su semana: foto de cabecera, horas por área y, a la derecha, **Mi día** con el estilo del horario "A day at ESS" de su web. Pulsa en cualquier bloque del calendario para ver lugar, profesional y notas. Prueba los filtros de **Áreas**.
2. **Pedir cita.** Botón rojo **Pedir cita** → 4 pasos numerados: servicio, motivo, horas (solo aparecen horas en las que Lucía está libre **y** el profesional disponible; hasta 3) y enviar. La solicitud aparece en el calendario con rayas, como "Solicitada".
3. **Propuesta de otro horario.** En **Mis solicitudes**, Lucía tiene una propuesta de su tutora para Física: **Aceptar** la mete en el calendario.
4. **Cambia de perfil a Tutor · Laura Méndez.** Bandeja con las solicitudes: aprobar una de las franjas (se marca si alguna ya no está libre), **Proponer otra hora** o **Rechazar** con motivo. Abajo, la cancelación que ha pedido Mateo. Pestañas **Alumnos** (tarjetas por deporte) y **Calendario** (agendar cita directa o crear un horario fijo semanal).
5. **Cambia a Familia de Lucía.** Vista de solo lectura: lo importante de la semana, citas, su tutor y el día de su hija. Las notas del psicólogo no se muestran.
6. **Cambia a Coordinación.** Equilibrio de horas por área de cada alumno, carga de cada profesional y solicitudes abiertas por tutor.
7. **Cambios y sugerencias.** Como alumno, pulsa cualquier evento del calendario: **Pedir cambio o cancelación** (para ese día) o **Dejar sugerencia** (positiva o a mejorar, con opción anónima). Como tutor, aparecen en **Bandeja → Cambios y cancelaciones** y en la pestaña **Sugerencias**.
8. **Cita coordinada (nutricionista).** Como tutora Laura, en la solicitud de nutricionista de Lucía: **Buscar horas con Javier**. Verás cada día el horario de Lucía y, debajo, cuándo está disponible Javier; elige horas libres para los dos y ofrécelas. Entra como Lucía y elige una. Vuelve a Laura: **Confirmar con Javier**. (Noah ya está listo para confirmar y Lucía tiene otra cita esperando su elección.)
9. **Mes.** En el calendario, **Mes**: cada día con su carga por áreas y lo importante. Pulsa un día para abrirlo.
10. **Extras (añadidos por nosotros, no estaban en el encargo):**
    - Alumno: tarjeta diaria **¿Cómo estás hoy?**, **Escribir a mi tutor**, **Pedir permiso**, secciones Mensajes y Documentos.
    - Familia: aceptar **permisos**, chat de grupo, **documentos**, **pagos** (importes de ejemplo) e **informe trimestral**.
    - Tutor: en la bandeja, permisos, **choques examen–competición**, alertas de bienestar y **tutoría del mes**; pestaña Mensajes; **ficha de cada alumno** (calendario, bienestar, informe, documentos, mensajes, permisos).
    - Coordinación: **alumnos a vigilar**, satisfacción, pestañas **Pagos** y **Encuestas**.
    - Calendario: **Añadir a mi calendario** (archivo .ics).
11. Cambia el idioma arriba: español, inglés, francés, alemán o italiano. La campana muestra los avisos de cada perfil.

En el móvil se ve igual de bien: pestañas **Mi día / Calendario / Solicitudes**, vista de día y agenda en lista.

---

## Cómo abrirla en tu ordenador

Solo hace falta hacerlo una vez. Necesitas **Node.js** (el programa que ejecuta la herramienta). Si no lo tienes, descárgalo de <https://nodejs.org> (versión "LTS") e instálalo como cualquier programa.

1. Abre la app **Terminal** (en el Mac: Cmd + espacio, escribe "Terminal").
2. Entra en la carpeta del proyecto. Copia y pega esta línea y pulsa Enter:
   ```
   cd ruta/de/la/carpeta/ess-planner
   ```
3. Instala las piezas que usa la app (solo la primera vez, tarda un minuto):
   ```
   npm install
   ```
4. Arranca la demo:
   ```
   npm run dev
   ```
5. La Terminal mostrará una dirección como `http://localhost:5173/`. Ábrela en el navegador. Para pararla, vuelve a la Terminal y pulsa **Ctrl + C**.

Para verla en el móvil dentro de la misma wifi: `npm run dev -- --host` y abre en el móvil la dirección "Network" que aparece.

---

## Cómo publicarla en internet (gratis)

La app es una **web estática**: un puñado de archivos que cualquier servicio de alojamiento puede servir, sin servidor propio.

### Opción principal · GitHub Pages (ya configurada)

El proyecto incluye `.github/workflows/publicar.yml`: cada vez que se sube un cambio a la rama `main` de GitHub, GitHub comprueba los datos, construye la web y la publica en GitHub Pages. No hay que hacer nada más.

La primera vez hay que activarlo una sola vez: en el repositorio de GitHub → **Settings** → **Pages** → en **Source** elegir **GitHub Actions**.

### Opción A · Netlify, arrastrando una carpeta

1. En la Terminal, dentro de la carpeta del proyecto:
   ```
   npm run build
   ```
   Esto crea la carpeta **`dist`** con la web lista para publicar.
2. Entra en <https://app.netlify.com/drop> (crea una cuenta gratuita si no tienes).
3. Arrastra la carpeta `dist` a la página. En unos segundos te da un enlace público (algo como `https://nombre-raro.netlify.app`). Puedes cambiar el nombre en *Site settings*.

Para **actualizar** la web sin cambiar el enlace: `npm run build`, entra en tu sitio en Netlify → pestaña **Deploys** y arrastra `dist` al recuadro de esa página (no a la página "Drop", que crearía un sitio nuevo).

Si al abrir el enlace aparece una pantalla de **contraseña**: en Netlify, tu sitio → **Site configuration** → **Access & security** → **Password protection** → desactívalo.

### Opción B · Vercel o Netlify conectados a GitHub (se actualiza sola)

1. Sube esta carpeta a un repositorio de GitHub (sin la carpeta `node_modules`; el archivo `.gitignore` ya la excluye).
2. En <https://vercel.com> o <https://app.netlify.com>: *Add new project* → elige el repositorio.
3. No hay que tocar nada: los archivos `vercel.json` y `netlify.toml` ya les dicen que ejecuten `npm run build` y publiquen `dist`. Pulsa *Deploy*.

A partir de ahí, cada cambio que subas a GitHub se publica solo.

> La página lleva la etiqueta `noindex`, para que Google no la indexe mientras sea una demo.

---

---

## Versión real (con cuentas y servidor)

La app tiene dos modos:

- **Demo** (sin servidor): cada visitante elige perfil y los datos se guardan solo en su navegador.
- **Real** (con Supabase): solo entra quien tiene usuario y contraseña. Los crea el administrador después de dar de alta a la persona y preparar su horario. Los datos se comparten en tiempo real entre todos.

La app usa el modo real en cuanto encuentra las dos claves de Supabase en el archivo `.env`.

### Puesta en marcha (una sola vez)

1. Crea una cuenta en <https://supabase.com> y un proyecto nuevo. Región: **Europe (Frankfurt)**.
2. **SQL Editor → New query**: pega el contenido de `supabase/setup.sql` y pulsa **Run**.
3. En otra consulta, da permisos de administrador a tu correo:
   `insert into public.admins (email) values ('TU-CORREO') on conflict do nothing;`
4. **Authentication → Users → Add user → Create new user**: tu correo y una contraseña, con *Auto Confirm User* marcado. Con ese correo y contraseña entras como administrador.
5. **Authentication → Sign In / Providers**: desactiva *Allow new users to sign up* (nadie puede registrarse por su cuenta).
6. **Project Settings → API**: copia *Project URL* y la clave *anon public*, y crea el archivo `.env` en la carpeta del proyecto:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
   Esas dos claves son públicas por diseño: la seguridad la ponen las reglas del servidor (`setup.sql`).
7. Publica (`git push`). La primera vez que el administrador entre, se cargan los datos de ejemplo.

### Cómo se usa (administrador)

Menú de tu nombre → **Administración**:

1. **Personas:** da de alta al alumno (nombre, edad, país, deporte, estudios, residencia, tutor). Puedes **copiar el horario de otro alumno** para no empezar de cero. También puedes dar de alta tutores.
2. **Horario:** ajústalo desde Coordinación → Calendario (menú de tu nombre → Cambiar de perfil → Coordinación): *Nuevo horario fijo*, *Agendar cita*…
3. **Accesos:** crea su usuario y contraseña (alumno, familia de ese alumno, tutor o coordinación). La app propone un usuario y una contraseña fácil de dictar y te da **el mensaje listo para enviar**. Si alguien olvida la contraseña, desde Accesos le generas otra. También puedes quitar un acceso.

Cada persona entra con su usuario y contraseña y ve directamente su perfil.

### Límites de esta versión de prueba

- Cualquier cuenta con acceso puede llegar técnicamente a todos los datos. Antes de usarla con datos reales de alumnos hay que limitar en el servidor qué ve cada perfil y contar con la autorización de ESS como responsable de los datos (RGPD).
- Las cuentas se crean con una función del servidor que escribe directamente en las tablas de usuarios de Supabase. Es lo habitual en proyectos pequeños, pero si Supabase cambia esas tablas podría haber que ajustarla.

## Personalizar

| Quiero… | Dónde |
|---|---|
| Poner el logo de ESS | Copia el archivo en `public/` (p. ej. `public/logo-ess.svg`) y en `src/config/brand.ts` cambia `logoUrl: null` por `logoUrl: 'logo-ess.svg'` |
| Cambiar un texto | `src/i18n/es.json` (español) y `src/i18n/en.json` (inglés). Mismas claves en los dos |
| Cambiar colores, tipografías, radios | `src/theme/theme.ts` (único archivo de tema) |
| Cambiar alumnos, profesionales u horarios | `src/data/catalog.ts` (personas y disponibilidad) y `src/data/seed.ts` (horario semanal, citas y solicitudes de ejemplo) |
| Cambiar fotos | `public/img/` (mismo nombre de archivo) |

Después de tocar los datos de ejemplo, `npm run check` comprueba que ninguna cita choque con el horario del alumno o del profesional y que los dos idiomas tengan los mismos textos.

---

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Abre la demo en modo desarrollo (se recarga sola al cambiar archivos) |
| `npm run build` | Comprueba el código y genera la web publicable en `dist/` |
| `npm run preview` | Sirve la carpeta `dist/` para verla tal cual quedará publicada |
| `npm run check` | Revisa la coherencia de los datos de ejemplo y las traducciones |

## Tecnología

React 18 + Vite + TypeScript + Tailwind CSS. Calendario: FullCalendar 6 (vistas día, semana, mes y agenda). Idiomas: i18next (es, en, fr, de, it). Estado y guardado en el navegador: Zustand con `localStorage`. Fuentes Montserrat y Karla servidas desde el propio proyecto (`@fontsource`). Iconos: Lucide.

## Documentos

- `GUIA_DE_ESTILO.md`: paleta, tipografías y componentes extraídos de ess.school, con su origen.
- `DECISIONES.md`: decisiones tomadas durante el desarrollo.
- `docs/referencias/`: capturas de la web de ESS usadas como referencia (solo en local, no se suben a GitHub).
