-- El almacén del paso · Misiones 11 a 20
-- Ejecutar después de seed.region_inicial.sql. Solo agrega misiones y versiones ausentes.
SET NAMES utf8mb4;
USE queryquest_app;
START TRANSACTION;

INSERT INTO misiones (id_region, numero_orden, titulo, estado, xp_recompensa)
SELECT r.id_region, contenido.numero, contenido.titulo, 'disponible', 50
FROM regiones r
CROSS JOIN (
    SELECT 11 AS numero, 'Recuento del almacén' AS titulo
    UNION ALL SELECT 12, 'Luz para el descenso'
    UNION ALL SELECT 13, 'Dos necesidades'
    UNION ALL SELECT 14, 'Existencias críticas'
    UNION ALL SELECT 15, 'Carga manejable'
    UNION ALL SELECT 16, 'El promedio del inventario'
    UNION ALL SELECT 17, 'Extremos del almacén'
    UNION ALL SELECT 18, 'Cajas por categoría'
    UNION ALL SELECT 19, 'El informe de provisiones'
    UNION ALL SELECT 20, 'Antes de cerrar las mochilas'
) contenido
WHERE r.codigo = 'almacen'
AND NOT EXISTS (SELECT 1 FROM misiones m WHERE m.numero_orden = contenido.numero);

INSERT INTO versiones_mision
    (id_mision, creado_por, numero_version, dataset_codigo, contexto_narrativo, consigna,
     pista, solucion_referencia, estado_version, publicada_en)
SELECT m.id_mision, u.id_usuario, 1, 'tabularia_v1', contenido.historia, contenido.consigna,
       contenido.pista, contenido.referencia, 'publicada', CURRENT_TIMESTAMP
FROM (
    -- Misión 11
    SELECT 11 AS numero,
        'Elia necesita saber cuántos artículos diferentes figuran en el inventario antes de revisar sus existencias.' AS historia,
        'Cuenta las filas de provisiones. Llama tipos_de_provision a la columna del resultado.' AS consigna,
        'COUNT(*) cuenta los artículos registrados. AS permite nombrar la columna.' AS pista,
        'SELECT COUNT(*) AS tipos_de_provision FROM provisiones;' AS referencia
    -- Misión 12
    UNION ALL SELECT 12,
        'Para preparar las lámparas de la expedición, Elia necesita el total de unidades de iluminación.',
        'Muestra en una columna la suma de cantidad de los artículos de la categoría ''Iluminacion''.',
        'Filtra la categoría con WHERE y suma la columna cantidad con SUM.',
        'SELECT SUM(cantidad) FROM provisiones WHERE categoria = ''Iluminacion'';'
    -- Misión 13
    UNION ALL SELECT 13,
        'Antes de subir habrá que preparar tanto la iluminación como las herramientas.',
        'Muestra nombre y categoria, en ese orden, de los artículos de ''Iluminacion'' o ''Herramientas''. No se exige orden de filas.',
        'Usa OR para unir las dos condiciones sobre categoria.',
        'SELECT nombre, categoria FROM provisiones WHERE categoria = ''Iluminacion'' OR categoria = ''Herramientas'';'
    -- Misión 14
    UNION ALL SELECT 14,
        'Elia va a reponer las herramientas que tienen menos unidades que el mínimo anotado.',
        'Muestra nombre, cantidad y minimo de los artículos de la categoría ''Herramientas'' con cantidad menor que minimo. No se exige orden.',
        'Combina el filtro de categoría con una comparación entre cantidad y minimo usando AND.',
        'SELECT nombre, cantidad, minimo FROM provisiones WHERE categoria = ''Herramientas'' AND cantidad < minimo;'
    -- Misión 15
    UNION ALL SELECT 15,
        'La cuadrilla quiere revisar los artículos que puede repartir con facilidad entre sus mochilas.',
        'Muestra nombre y cantidad de los artículos con una cantidad entre 5 y 20 unidades, incluidos ambos extremos. No se exige orden.',
        'BETWEEN incluye tanto el valor inferior como el superior.',
        'SELECT nombre, cantidad FROM provisiones WHERE cantidad BETWEEN 5 AND 20;'
    -- Misión 16
    UNION ALL SELECT 16,
        'Elia quiere una referencia para comparar las existencias de sus artículos.',
        'Calcula en una columna el promedio de cantidad por artículo del almacén.',
        'AVG calcula el promedio de los valores de una columna.',
        'SELECT AVG(cantidad) FROM provisiones;'
    -- Misión 17
    UNION ALL SELECT 17,
        'Antes de salir, Elia quiere saber cuáles son los extremos de stock del inventario.',
        'Muestra la menor cantidad y después la mayor cantidad, en ese orden, en una sola fila.',
        'Puedes combinar MIN y MAX en el mismo SELECT.',
        'SELECT MIN(cantidad), MAX(cantidad) FROM provisiones;'
    -- Misión 18
    UNION ALL SELECT 18,
        'Elia separa el inventario por categoría para repartir el trabajo.',
        'Muestra categoria y cuántos artículos hay en cada categoría, en ese orden. No se exige orden de filas.',
        'Agrupa por categoria y usa COUNT(*) dentro de cada grupo.',
        'SELECT categoria, COUNT(*) FROM provisiones GROUP BY categoria;'
    -- Misión 19
    UNION ALL SELECT 19,
        'La cuadrilla necesita comparar las existencias con los mínimos para saber cuánto puede llevar.',
        'Muestra categoria, suma de cantidad y suma de minimo por categoría, en ese orden. No se exige orden de filas.',
        'Agrupa por categoria y aplica SUM a cada una de las dos columnas numéricas.',
        'SELECT categoria, SUM(cantidad), SUM(minimo) FROM provisiones GROUP BY categoria;'
    -- Misión 20
    UNION ALL SELECT 20,
        'Elia quiere saber qué categorías están preparadas para la expedición.',
        'Muestra solo categoria cuando su suma de cantidad sea mayor o igual a su suma de minimo. No se exige orden de filas.',
        'Usa HAVING después de GROUP BY para comparar las sumas del grupo.',
        'SELECT categoria FROM provisiones GROUP BY categoria HAVING SUM(cantidad) >= SUM(minimo);'
) contenido
JOIN misiones m ON m.numero_orden = contenido.numero
JOIN regiones r ON r.id_region = m.id_region AND r.codigo = 'almacen'
JOIN usuarios u ON u.nombre_usuario = 'catalogo_inicial'
WHERE NOT EXISTS (SELECT 1 FROM versiones_mision v WHERE v.id_mision = m.id_mision);

COMMIT;
