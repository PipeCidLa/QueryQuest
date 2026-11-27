-- La sierra de Vetatabla · Misiones 21 a 30
-- Ejecutar después de seed.region_inicial.sql. Solo agrega misiones y versiones ausentes.
SET NAMES utf8mb4;
USE queryquest_app;
START TRANSACTION;

INSERT INTO misiones (id_region, numero_orden, titulo, estado, xp_recompensa)
SELECT r.id_region, contenido.numero, contenido.titulo, 'disponible', 50
FROM regiones r
CROSS JOIN (
    SELECT 21 AS numero, 'Caminos hacia la veta' AS titulo
    UNION ALL SELECT 22, 'Los pasos abiertos'
    UNION ALL SELECT 23, 'Distancias de la sierra'
    UNION ALL SELECT 24, 'Un nombre para cada destino'
    UNION ALL SELECT 25, 'Lectores de la piedra'
    UNION ALL SELECT 26, 'Los huecos del registro'
    UNION ALL SELECT 27, 'Destinos sin guía'
    UNION ALL SELECT 28, 'Alternativas de acceso'
    UNION ALL SELECT 29, 'El vínculo que falta'
    UNION ALL SELECT 30, 'El códice de la compuerta'
) contenido
WHERE r.codigo = 'sierra'
AND NOT EXISTS (SELECT 1 FROM misiones m WHERE m.numero_orden = contenido.numero);

INSERT INTO versiones_mision
    (id_mision, creado_por, numero_version, dataset_codigo, contexto_narrativo, consigna,
     pista, solucion_referencia, estado_version, publicada_en)
SELECT m.id_mision, u.id_usuario, 1, 'tabularia_v1', contenido.historia, contenido.consigna,
       contenido.pista, contenido.referencia, 'publicada', CURRENT_TIMESTAMP
FROM (
    -- Misión 21
    SELECT 21 AS numero,
        'Darío consulta el registro de la sierra para identificar a qué mina lleva cada ruta.' AS historia,
        'Muestra el nombre de la mina y el nombre de la ruta, en ese orden, para cada ruta registrada. No se exige orden de filas.' AS consigna,
        'Une minas.id con rutas.mina_id y califica cada columna nombre con su tabla.' AS pista,
        'SELECT m.nombre, r.nombre FROM minas m INNER JOIN rutas r ON r.mina_id = m.id;' AS referencia
    -- Misión 22
    UNION ALL SELECT 22,
        'Darío quiere evitar los caminos cerrados y las minas fuera de servicio.',
        'Muestra el nombre de la mina y el nombre de la ruta, en ese orden, para rutas ''Abierta'' que lleven a minas operativas (operativa = 1). No se exige orden.',
        'Después del JOIN, combina el estado de la ruta con el indicador de la mina por medio de AND.',
        'SELECT m.nombre, r.nombre FROM minas m INNER JOIN rutas r ON r.mina_id = m.id WHERE r.estado = ''Abierta'' AND m.operativa = 1;'
    -- Misión 23
    UNION ALL SELECT 23,
        'La cuadrilla compara los pasos disponibles antes de elegir por dónde subir.',
        'Muestra el id de la ruta, su nombre y distancia_km, en ese orden, para rutas abiertas hacia minas operativas. Ordena por distancia ascendente y desempata por id de la ruta ascendente.',
        'Mantén ambos filtros y agrega los dos criterios de orden con ORDER BY.',
        'SELECT r.id, r.nombre, r.distancia_km FROM rutas r INNER JOIN minas m ON m.id = r.mina_id WHERE r.estado = ''Abierta'' AND m.operativa = 1 ORDER BY r.distancia_km ASC, r.id ASC;'
    -- Misión 24
    UNION ALL SELECT 24,
        'Darío revisa quién conoce cada yacimiento antes de repartir las tareas.',
        'Muestra el nombre del habitante y el de la mina para cada asignación registrada, en ese orden. No se exige orden de filas.',
        'Usa asignaciones como enlace entre habitantes y minas mediante sus identificadores.',
        'SELECT h.nombre, m.nombre FROM asignaciones a INNER JOIN habitantes h ON h.id = a.habitante_id INNER JOIN minas m ON m.id = a.mina_id;'
    -- Misión 25
    UNION ALL SELECT 25,
        'Para leer la marca del códice hacen falta mineros con experiencia en una mina que tenga piedras registradas.',
        'Muestra id, nombre y experiencia de los habitantes con profesión ''Minero'' y al menos 3 años de experiencia, asignados a minas con piedras registradas. Muestra cada habitante una sola vez. No se exige orden.',
        'Cruza el padrón, las asignaciones, las minas y las piedras. DISTINCT evita repetir al mismo habitante.',
        'SELECT DISTINCT h.id, h.nombre, h.experiencia FROM habitantes h INNER JOIN asignaciones a ON a.habitante_id = h.id INNER JOIN minas m ON m.id = a.mina_id INNER JOIN piedras p ON p.mina_id = m.id WHERE h.profesion = ''Minero'' AND h.experiencia >= 3;'
    -- Misión 26
    UNION ALL SELECT 26,
        'En el archivo de la sierra faltan caminos para algunos yacimientos.',
        'Muestra id y nombre de las minas operativas que no tienen ninguna ruta registrada. No se exige orden.',
        'Conserva las minas sin ruta con LEFT JOIN y comprueba con IS NULL si falta el registro asociado.',
        'SELECT m.id, m.nombre FROM minas m LEFT JOIN rutas r ON r.mina_id = m.id WHERE m.operativa = 1 AND r.id IS NULL;'
    -- Misión 27
    UNION ALL SELECT 27,
        'Antes de seguir, Darío quiere saber en qué minas activas falta asignar un especialista.',
        'Muestra id y nombre de las minas operativas que no tienen ningún habitante asignado. No se exige orden.',
        'Relaciona minas con asignaciones mediante LEFT JOIN y filtra las filas que no tienen habitante asociado.',
        'SELECT m.id, m.nombre FROM minas m LEFT JOIN asignaciones a ON a.mina_id = m.id WHERE m.operativa = 1 AND a.habitante_id IS NULL;'
    -- Misión 28
    UNION ALL SELECT 28,
        'La cuadrilla decide en qué minas cuenta con rutas alternativas si se cierra un paso.',
        'Muestra el nombre de la mina y la cantidad de rutas abiertas para cada mina operativa que tenga al menos una ruta abierta. No se exige orden.',
        'Filtra primero las rutas abiertas y las minas operativas. Agrupa por el identificador y el nombre de la mina.',
        'SELECT m.nombre, COUNT(*) FROM minas m INNER JOIN rutas r ON r.mina_id = m.id WHERE m.operativa = 1 AND r.estado = ''Abierta'' GROUP BY m.id, m.nombre;'
    -- Misión 29
    UNION ALL SELECT 29,
        'El grupo llega al códice de las compuertas. Una tiene su marca de inspección anotada, pero quedó sin piedra vinculada.',
        'Muestra el nombre de la compuerta, el del canal y la marca de inspección de cada compuerta con piedra_id en NULL, en ese orden. No se exige orden.',
        'Vincula las compuertas con sus canales. Comprueba el dato ausente con IS NULL.',
        'SELECT c.nombre, ca.nombre, c.marca_inspeccion FROM compuertas c INNER JOIN canales ca ON ca.id = c.canal_id WHERE c.piedra_id IS NULL;'
    -- Misión 30
    UNION ALL SELECT 30,
        'Darío compara la marca del códice con el registro de piedras. Con eso pueden recuperar el vínculo perdido y avisar al guardián del canal.',
        'Para la compuerta con piedra_id en NULL, muestra el nombre de la compuerta, la marca de la piedra instalada, el nombre del canal y el del guardián, en ese orden. No se exige orden.',
        'Vincula compuertas.marca_inspeccion con piedras.marca. El canal indica quién es su guardián.',
        'SELECT c.nombre, p.marca, ca.nombre, h.nombre FROM compuertas c INNER JOIN piedras p ON p.marca = c.marca_inspeccion INNER JOIN canales ca ON ca.id = c.canal_id INNER JOIN habitantes h ON h.id = ca.guardian_id WHERE c.piedra_id IS NULL;'
) contenido
JOIN misiones m ON m.numero_orden = contenido.numero
JOIN regiones r ON r.id_region = m.id_region AND r.codigo = 'sierra'
JOIN usuarios u ON u.nombre_usuario = 'catalogo_inicial'
WHERE NOT EXISTS (SELECT 1 FROM versiones_mision v WHERE v.id_mision = m.id_mision);

COMMIT;
