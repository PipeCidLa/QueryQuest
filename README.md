# QueryQuest

Plataforma de práctica SQL de Carla Rosso y Felipe Cid para PEP801, AIEP Valparaíso.
El recorrido actual utiliza PHP 8.2, MariaDB 10.4 de XAMPP y JavaScript sin framework.
El catálogo contiene treinta misiones distribuidas en Inicial, Intermedio y Aplicación.

## Ejecutar en este computador

1. Iniciar **MySQL** en el panel de XAMPP; en esta instalación el motor es MariaDB.
2. Abrir `iniciar_php.bat` desde la raíz del repositorio.
3. Entrar a [QueryQuest local](http://127.0.0.1:8080) y mantener abierta la terminal.

Para detener el servidor, pulsar Ctrl+C en esa terminal. No hace falta iniciar
Apache para este recorrido. No abrir `index.html` con doble clic ni usar Live Server.

## Preparación en el computador de Felipe

Abrir la carpeta del repositorio en Visual Studio Code. Todos los comandos se
ejecutan en una terminal PowerShell situada en esa carpeta.

1. Tener XAMPP con PHP 8.2 y MariaDB 10.4. PHP necesita `pdo_mysql` y `mbstring`.
2. Iniciar MySQL en XAMPP. En una instalación nueva, importar con phpMyAdmin los
   archivos de `server/db/`, en este orden:
   - `schema.app.sql`
   - `schema.sandbox.sql`
   - `seed.sandbox.sql`
   - `seed.app.sql`
   - `seed.region_inicial.sql`
   - `actualizacion_pistas_inicial.sql`
   - `seed.region_intermedia.sql`
   - `seed.region_aplicacion.sql`
   - `actualizacion_constancias.sql`
   - `actualizacion_ayuda_misiones.sql`
3. Crear las cuentas restringidas y la configuración local una sola vez:

   ```powershell
   C:\xampp\php\php.exe server/php/setup_local.php
   C:\xampp\php\php.exe server/php/check_connections.php
   ```

4. Ejecutar `iniciar_php.bat`. La ruta utilizada es `C:\xampp\php\php.exe`;
   si XAMPP está en otra ubicación, ajustar esa ruta en el lanzador.

La preparación utiliza por defecto el administrador local `root` sin contraseña
en `127.0.0.1:3306`. Si la instalación tiene otra configuración, consultar
`server/php/LEEME.txt`. La aplicación utiliza `qq_app` y `qq_sandbox`, nunca root.

`.env.php-local` se genera con claves diferentes en cada computador. Está fuera
de `public/` y excluido de Git. La plantilla `.env.php-local.example` sí se comparte.
Si el archivo y las cuentas ya existen, conservarlos y pasar a la comprobación:
no repetir la preparación ni borrar las bases.

## Después de un pull

Los archivos SQL se comparten por Git; las bases locales y las credenciales no.
Si ya tienes el nivel Inicial funcionando, importa los SQL que falten en el orden
de instalación. Si ya tienes las treinta misiones y la constancia, importa solo
`actualizacion_ayuda_misiones.sql` en phpMyAdmin con la cuenta de administración local.
Las actualizaciones conservan los usuarios y su progreso.

## Curso local de demostración

Cada persona crea su cuenta de estudiante desde el formulario. Para crear la cuenta
docente y matricular estudiantes existentes en el curso local, ejecuta desde la raíz:

```powershell
C:\xampp\php\php.exe server/php/preparar_curso_demo.php alumno_uno alumno_dos
```

Usa los nombres de usuario de las cuentas que ya existen. El comando crea
`docente_demo` y `QQ-DEMO` en su primera ejecución. Muestra la contraseña inicial
una sola vez. Guárdala fuera del repositorio. Puedes ejecutar el mismo comando con
otro estudiante después de registrarlo. Las matrículas previas y la contraseña
del docente se conservan.

## Estructura y responsabilidades

```text
public/
  index.html                 Pantallas y elementos utilizados por las vistas
  css/styles.css             Estilos, distribución y adaptación a móvil
  assets/                    Personajes, escenario e insignias
  js/
    main.js                  Inicio de la interfaz
    controllers/             Eventos de entrada, campamento y misiones
    views/                   Presentación, navegación y efectos
    services/                Solicitudes a la API PHP
    models/                  Datos de usuario, misión y resultado
    state/                   Estado en memoria de la sesión
    utils/                   Formularios, tablas y utilidades del DOM
  api/index.php              Entrada de API para Apache
server/
  php/                       Backend actual y pruebas
  db/                        Estructuras, semillas y actualización de pistas
```

Carla trabaja en PHP, datos y evaluación SQL. Felipe trabaja en la interfaz y los
recursos visuales. Las rutas PHP y las responsabilidades de cada archivo están
descritas en `server/php/LEEME.txt`. El flujo para presentar el avance está en
`GUIA_DE_USO.txt`.

### Código anterior de Express

`server/app.js`, `server/config/`, `server/controllers/`, `server/middleware/`,
`server/models/`, `server/routes/` y `server/services/` pertenecen a la versión
anterior. Se conservan como referencia de la migración y no participan en el
recorrido PHP. `package.json` y `.env.example` corresponden a esa versión.
No se necesita `npm install`, Node ni `npm start` para ejecutar el avance actual.
La carpeta `public/js/services/` sí forma parte del frontend actual.

## Recorrido implementado

Registro, inicio de sesión con cookie y CSRF, selección de personaje, campamento,
mapa y treinta misiones progresivas en las tres regiones de Tabularia. Las consultas se
ejecutan en la base de práctica con una cuenta de solo lectura. El servidor guarda
intentos y concede 50 XP por misión únicamente en su primera resolución correcta.

El campamento muestra al personaje junto a la fogata. «Jugar misión 01» y
«Continuar misión» con su número abren el ejercicio disponible. La bandera del
mapa señala la región y la misión correspondiente. «Logros», junto al botón del
mapa, abre el catálogo, donde se puede volver a plegar con «Ocultar logros».

Cada región entrega un logro y muestra su cierre narrativo al completar sus
diez misiones. El almacén se habilita al terminar el archivo y la sierra al
terminar el almacén. Después de 30 misiones y tres logros, se habilita la constancia.
La sesión y el progreso se conservan al recargar. Repetir una misión completada
permite practicar sin volver a sumar XP.

El registro admite un nombre visible de 2 a 40 caracteres Unicode, con espacios,
apóstrofos o guiones. El nombre de usuario y el acceso de cuentas existentes
conservan sus reglas.

El reloj de ayuda parte al abrir por primera vez una versión pendiente de la
misión y se conserva al recargar o volver a entrar. A los diez minutos o al décimo
intento incorrecto o con error de sintaxis, PHP habilita una pista complementaria.
El aviso se puede cerrar o volver a abrir y la práctica continúa. El límite de
ejecución SQL y el límite de frecuencia siguen siendo independientes.

El bosque usa un parallax suave y algunas tarjetas aparecen al desplazarse.
Ambos efectos respetan la preferencia de movimiento reducido. No se animan los
personajes. Los mensajes SQL identifican errores de escritura y diferencias
de columnas, cantidad de filas, repetidos y orden.

## Recursos visuales de Felipe

- Personajes: `public/assets/personajes/aventurero.png` y `aventurera.png`.
- Fondo de la fogata: `public/assets/escenarios/campamento.svg`.
- Insignia: `public/assets/logros/archivo.svg`.
- Catálogo de personajes y rutas: `public/js/config.js`.
- Posición y tamaño junto al fuego: `.campamento-portada .campamento-personaje`
  en `public/css/styles.css`.

Para reemplazar imágenes, conservar el nombre y formato o actualizar sus
referencias. Los sprites admiten transparencia y se muestran completos con
`object-fit: contain`. Añadir un personaje nuevo también requiere actualizar los
valores admitidos por PHP y la base; reemplazar los dos diseños existentes no.

## Comprobaciones

```powershell
C:\xampp\php\php.exe server/php/check_connections.php
C:\xampp\php\php.exe server/php/tests/retroalimentacion_tests.php
```

La segunda orden incluye las pruebas del evaluador y de la primera región.
Necesita las estructuras, semillas y configuración local. Los resultados y el
alcance de las pruebas ejecutadas se registran en `server/php/tests/RESULTADOS.txt`.

## Pendientes

El estudiante puede consultar sus intentos y obtener la constancia imprimible
después de completar el recorrido y conseguir los tres logros. El docente puede
ver el progreso y los intentos de los estudiantes matriculados en su curso.

Quedan pendientes la recuperación por correo, la edición y publicación de
versiones desde el panel docente y la preparación del despliegue definitivo.

El servidor integrado está limitado a `127.0.0.1` y se utiliza para desarrollo.
Para Apache, la raíz del sitio debe ser `public/` con la reescritura de `.htaccess`
habilitada. El despliegue definitivo necesita su propia revisión.

## Actualización visual del 21 de noviembre de 2026

La presentación medieval se organiza en `public/css/medieval.css`, conservando
la tipografía de `styles.css`. El mapa ilustrado abre al entrar al campamento
y puede ocultarse. La banderita marca el destino disponible y el botón principal
abre directamente la primera misión pendiente, o permite volver a practicar.

La misión 01 muestra una introducción en pergamino para cuentas sin misiones
completadas. `public/js/views/bienvenida_mision.js` recuerda su cierre por cuenta
en el almacenamiento local del navegador; no almacena puntos ni consultas.
Las otras misiones no muestran esa introducción. La ayuda se puede volver a abrir
desde la misión 01. El cierre de región conserva su condición de logro nuevo
confirmado por PHP y ahora utiliza una banderola y la insignia.

El reparto de tareas, rutas de recursos y observaciones pendientes del profesor
está en [TRABAJO_EN_EQUIPO.md](TRABAJO_EN_EQUIPO.md). El mapa es una imagen generada
para la propuesta visual, pendiente de revisión o sustitución por Felipe.
Esta actualización no requiere cambios SQL ni nuevas dependencias.
