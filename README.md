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

## Instalación en otro computador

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

   `setup_local.php` prepara los permisos de MariaDB. `iniciar_php.bat` arranca PHP.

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
Las actualizaciones conservan los usuarios y su progreso. Los cambios de escudo,
mapa, pergamino y constancia no requieren importar SQL de nuevo.

## Curso local de demostración

Cada persona crea su cuenta de estudiante desde el formulario. Para crear la cuenta
docente y matricular estudiantes existentes en el curso local, ejecuta desde la raíz:

```powershell
C:\xampp\php\php.exe server/php/preparar_curso_demo.php alumno_uno alumno_dos
```

Para preparar el curso sin matricular estudiantes todavía, ejecuta el comando sin
argumentos. Para matricular, usa los nombres de usuario de las cuentas existentes.
El comando crea
`docente_demo` y `QQ-DEMO` en su primera ejecución. Muestra la contraseña inicial
una sola vez. Guárdala fuera del repositorio. Puedes ejecutar el mismo comando con
otro estudiante después de registrarlo. Las matrículas previas y la contraseña
del docente se conservan.

## Estructura y responsabilidades

```text
public/
  index.html                 Pantallas y elementos utilizados por las vistas
  css/                       Estilos generales, misiones, panel y constancia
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

### Cómo se evalúa una consulta

1. El controlador de misión toma el SQL del editor. MissionService envía la
   consulta y la versión de la misión a la API.
2. En `server/php/`, `api.php` comprueba la sesión y dirige la solicitud.
   `evaluador.php` ejecuta la consulta de práctica y compara el resultado.
3. `intentos.php` registra el intento y actualiza el progreso. La ayuda
   progresiva se calcula en `ayuda_misiones.php`.
4. La interfaz muestra el resultado y, si corresponde, el cierre de región.
   `seguimiento.php` proporciona el historial para ambos perfiles.

## Recorrido implementado

Registro, inicio de sesión con cookie y CSRF, selección de personaje, campamento,
mapa y treinta misiones progresivas en las tres regiones de Tabularia. Las consultas se
ejecutan en la base de práctica con una cuenta de solo lectura. El servidor guarda
intentos y concede 50 XP por misión únicamente en su primera resolución correcta.

El Campamento muestra al personaje junto a la fogata. «Cambiar personaje» permite
elegir otro avatar, guardar o cancelar. «Jugar misión 01» y
«Continuar misión» con su número abren el ejercicio disponible. La bandera del
mapa señala la región y la misión correspondiente. «Logros», junto al botón del
mapa, abre el catálogo, donde se puede volver a plegar con «Ocultar logros».

Cada región entrega un logro y muestra su cierre narrativo al completar sus
diez misiones. El almacén se habilita al terminar el archivo y la sierra al
terminar el almacén. Desde la última misión de cada región completada se puede
volver a ver su logro. Con 30 misiones y tres logros se habilita la constancia
en pergamino, con fecha de emisión y opción de guardar un PDF A4 horizontal.
El último pergamino indica dónde encontrar «Ver constancia» en el Campamento.
El estudiante consulta sus intentos y el docente los de su curso.
La sesión y el progreso se conservan al recargar. Repetir una misión completada
permite practicar sin volver a sumar XP.

El registro admite un nombre visible de 2 a 40 caracteres Unicode, con espacios,
apóstrofos o guiones. El nombre de usuario y el acceso de cuentas existentes
conservan sus reglas.

El reloj de ayuda parte al abrir por primera vez una versión pendiente de la
misión y se conserva al recargar o volver a entrar. A los cuatro minutos o al tercer
intento incorrecto o con error de sintaxis, PHP habilita una pista complementaria.
Los dos fallos siguientes añaden una pista cada uno. Un nuevo fallo sugiere pedir apoyo docente.
El aviso se puede cerrar o volver a abrir y la práctica continúa. El límite de
ejecución SQL y el límite de frecuencia siguen siendo independientes.

El bosque usa un parallax suave y algunas tarjetas aparecen al desplazarse.
Ambos efectos respetan la preferencia de movimiento reducido. No se animan los
personajes. Los mensajes SQL identifican errores de escritura y diferencias
de columnas, cantidad de filas, repetidos y orden.

## Recursos visuales

- Personajes en `public/assets/personajes/`. Las rutas se definen en `public/js/config.js`.
- Fondo de la fogata en `public/assets/escenarios/campamento-bosque-pixel.png`.
- El Campamento usa `public/assets/escenarios/mapa-tabularia-campamento.webp`. El panel docente usa `mapa-tabularia.webp` para su cabecera.
- La cabecera y la bienvenida usan `public/assets/interfaz/escudo-sql.png`. La pestaña usa la versión compacta `favicon-sql.svg`.
- `public/assets/interfaz/pergamino.png`, obra de Felipe, es el fondo de las ventanas de cierre de región y de ayuda.
- Las tres medallas de Felipe se comparten entre el Campamento, los cierres y la constancia. En `public/assets/logros/`, `medalla1.png` es El archivo en orden, `medalla2.png` es Provisiones listas y `medalla3.png` es El cauce recuperado. La constancia horizontal usa `public/css/constancia.css`.

- Los banderines de las regiones están en `public/assets/mapa/`. Las rutas y su orden se definen en `public/js/views/mapa.js`.
- La interfaz usa flecha dorada y guante interactivo en `public/assets/interfaz/`. El editor SQL usa el cursor de texto.

Para reemplazar imágenes, conservar el nombre y formato o actualizar sus
referencias. Los sprites admiten transparencia y se muestran completos con
`object-fit: contain`. Añadir un personaje nuevo también requiere actualizar los
valores admitidos por PHP y la base; reemplazar los dos diseños existentes no.

## Comprobaciones

```powershell
C:\xampp\php\php.exe server/php/check_connections.php
C:\xampp\php\php.exe server/php/tests/ayuda_tests.php
C:\xampp\php\php.exe server/php/tests/retroalimentacion_tests.php
```

La prueba de ayuda funciona sin base de datos. La tercera orden incluye las pruebas del evaluador y de la primera región.
Necesita las estructuras, semillas y configuración local. Los resultados y el
alcance de las pruebas ejecutadas se registran en `server/php/tests/RESULTADOS.txt`.

## Pendientes

Quedan pendientes la recuperación por correo, la edición y publicación de
versiones desde el panel docente y la preparación del despliegue definitivo.

El servidor integrado está limitado a `127.0.0.1` y se utiliza para desarrollo.
Para Apache, la raíz del sitio debe ser `public/` con la reescritura de `.htaccess`
habilitada. El despliegue definitivo necesita su propia revisión.

## Coordinación y entrega local

El reparto de trabajo está en [TRABAJO_EN_EQUIPO.md](TRABAJO_EN_EQUIPO.md).
La documentación académica se mantiene en la carpeta local Codequest. Los
paquetes de entrega se preparan en la carpeta de documentación.
