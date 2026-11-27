# QueryQuest — coordinación del avance

Actualización del 25 de noviembre de 2026. Equipo: Carla Rosso y Felipe Cid.

## Campamento y misiones

- «Jugar misión 01» abre el primer ejercicio. «Continuar misión» indica el
  número disponible. La bandera marca la región y el ejercicio en el mapa.
- «Logros», junto al botón del mapa, abre el catálogo. El panel indica cuándo
  se puede ocultar. En móvil las tres tarjetas se recorren con la página.
- El pergamino de bienvenida sigue siendo propio de la misión 01.
- La ayuda complementaria aparece tras diez minutos desde la primera apertura
  o diez intentos incorrectos o con error de sintaxis. El reloj y los fallos se
  guardan por estudiante y versión. Cada estudiante puede cerrar el aviso,
  consultar la pista normal, reabrir la ayuda y seguir practicando.

## Recursos visuales de Felipe

- [ ] Entregar Aventurero y Aventurera en PNG con transparencia. Ajustar el
  encuadre de ambos junto a la fogata en escritorio y móvil.
- [ ] Terminar el mapa de Tabularia. Mantener el archivo abajo a la izquierda,
  el almacén al centro y la sierra arriba a la derecha.
- [ ] Entregar las insignias de «Provisiones listas» y «El cauce recuperado».
  Usar «El archivo en orden» como referencia de escala y estilo.

Los personajes se leen de `public/assets/personajes/` y la fogata de
`public/assets/escenarios/campamento.svg`. El mapa provisional está en
`public/assets/escenarios/mapa-tabularia.webp` (3:2). Sus marcadores se ubican
en `public/css/medieval.css`. La insignia del archivo está en
`public/assets/logros/archivo.svg`. Mantener la tipografía y el arte estático.

## Instalación y datos

Seguir el README para la instalación. Si ya están cargadas las treinta misiones
y la constancia, importar `server/db/actualizacion_ayuda_misiones.sql` en
phpMyAdmin. Iniciar MariaDB en XAMPP y ejecutar `iniciar_php.bat`.

El registro valida un nombre visible de 2 a 40 caracteres. Las cuentas ya
creadas mantienen sus datos. MariaDB sigue alojando los esquemas separados
`queryquest_app` y `queryquest_sandbox`. La actualización agrega la tabla de
ayuda solo en el primero. Las credenciales locales se conservan en cada equipo.
