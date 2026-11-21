# QueryQuest — coordinación del siguiente avance

Actualización del 21 de noviembre de 2026. Equipo: Carla Rosso y Felipe Cid.

## Diseño incorporado

El avance conserva PHP y la evaluación SQL real. Se aplicaron los marcos morados
y dorados de la propuesta, un mapa ilustrado de Tabularia, la banderita de la
región y misión disponibles, y un botón para comenzar o continuar directamente.
El mapa aparece al entrar al campamento y se puede ocultar: no es una vista fija.
Se conservan los dos personajes y la tipografía de la aplicación.

La primera apertura de la misión 01 de una cuenta sin misiones completadas muestra
un pergamino con el encargo de Mara y la ayuda sobre editor, pistas y tablas.
Al cerrarlo se recuerda esa preferencia en ese navegador y cuenta. No aparece
automáticamente en las otras misiones. En la misión 01 se puede volver a abrir
con «Volver a ver la ayuda». Esta preferencia no guarda ni sustituye el progreso.
Si el navegador impide el almacenamiento local, se recuerda mientras la página
permanezca abierta. En otro dispositivo puede aparecer de nuevo.

El cierre de región mantiene su condición real: solo se abre cuando PHP confirma
un logro nuevo. No se incorporaron pantallas de prueba ni resultados simulados
de la maqueta al producto. Los logros se despliegan con desplazamiento suave,
respetando la preferencia de movimiento reducido.

## Trabajo de Felipe

- Crear los diseños definitivos de Aventurero y Aventurera en PNG con transparencia.
  Rutas actuales: `public/assets/personajes/aventurero.png` y `aventurera.png`.
  Mantener el personaje dentro del lienzo y revisar su posición junto al fuego.
- Revisar el escenario de la fogata: `public/assets/escenarios/campamento.svg`.
- Diseñar o adaptar el mapa definitivo con tres lugares: archivo abajo a la
  izquierda, almacén en el centro y sierra arriba a la derecha. El recurso actual
  es una imagen generada para la maqueta, incorporada como referencia provisional:
  `public/assets/escenarios/mapa-tabularia.webp` (proporción 3:2).
- Diseñar las tres insignias regionales. La primera está en
  `public/assets/logros/archivo.svg`; las otras dos usan símbolos provisionales.
  No añadir estrellas ni puntuaciones diferentes sin acordar su significado.
- Preparar, si corresponde, el retrato propio de Mara para la guía. El recurso
  mostrado actualmente en las misiones sigue siendo el personaje seleccionado.
- Mantener una misma escala y estilo de pixel art. No introducir animaciones.
- Revisar contraste, lectura de etiquetas y tamaño de controles en teléfono.

Las etiquetas del mapa son HTML, no parte del dibujo. Si cambia la ubicación de
los lugares, ajustar las posiciones en `public/css/medieval.css`, sección Mapa.
Para otras rutas de personajes, actualizar `public/js/config.js`. La imagen del
mapa está referenciada en `public/index.html`. Conservar los IDs utilizados por
las vistas y controladores. La hoja `styles.css` mantiene estructura y tipografía;
`medieval.css` agrupa la presentación nueva para facilitar el trabajo visual.

## Trabajo de Carla

- Revisar con el equipo la regla de intentos de consulta por misión: cantidad,
  qué resultados cuentan y qué ocurre al alcanzar el límite. No está decidido
  ni implementado un máximo de intentos por misión.
- Definir si habrá una o varias pistas por versión. Actualmente existe una pista
  en `versiones_mision.pista`; PHP compara los resultados con la referencia
  guardada en `versiones_mision.solucion_referencia`.
- Revisar los valores permitidos de `rutas.estado`. Los estados de misiones,
  versiones e intentos ya utilizan ENUM; el estado de rutas sigue siendo texto.
- Revisar límites de entrada sin modificar tamaños de campos por intuición.
  La contraseña se guarda como hash en VARCHAR(255), con password_hash y
  password_verify, no con MD5. El texto de las tablas utiliza utf8mb4.
- Mantener por ahora las dos bases y sus permisos. Cualquier decisión de unificar
  requiere revisar el acceso de solo lectura y repetir pruebas de aislamiento.
- Preparar la evolución de consignas mediante nuevas versiones. Se propuso
  simplificar la redacción de la misión 02, pero no se cambió su contenido SQL.
- Continuar con las veinte misiones restantes y el módulo docente según el plan.

## Acuerdos pendientes de ambos

- Intentos por misión y ayuda al equivocarse: aún no hay un número aprobado.
- Una o varias pistas; cantidad y momento de ofrecerlas.
- Validar que el mapa abierto al entrar sea cómodo; sigue disponible Ocultar mapa.
- Decidir si se amplían las treinta misiones. No se agregaron ejercicios nuevos.
- Justificar provisiones como catálogo independiente del almacén; no relacionarlo
  artificialmente con habitantes si no existe una asignación real.

## Instalación de Felipe después del pull

Consultar README.md para la primera instalación. Para esta actualización visual
no se importa ningún SQL nuevo ni se ejecuta setup_local.php otra vez. Conservar
la base y las credenciales locales, iniciar MySQL/MariaDB en XAMPP y ejecutar
iniciar_php.bat. Abrir http://127.0.0.1:8080 y recargar con Ctrl+F5.

Incluir en el commit `public/css/medieval.css`, `public/js/views/bienvenida_mision.js`
y `public/assets/escenarios/mapa-tabularia.webp`, además de los archivos modificados.
No incluir .env.php-local. No se cambió la configuración de Git.

## Documentación ya enviada al profesor

El dossier y los diagramas enviados permanecen sin modificaciones durante esta
actualización de código. Las observaciones y decisiones nuevas se registran
para la siguiente revisión, sin sustituir las versiones ya entregadas.
