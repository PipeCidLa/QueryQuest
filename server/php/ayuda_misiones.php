<?php
declare(strict_types=1);

const SEGUNDOS_PARA_PISTA = 240;
const FALLOS_PARA_PISTA = 3;

function bloquearProgresoEstudiante(PDO $db, int $idUsuario): void
{
    // La apertura y el guardado del intento se coordinan por estudiante.
    $bloqueo = $db->prepare('SELECT id_usuario FROM usuarios WHERE id_usuario = ? FOR UPDATE');
    $bloqueo->execute([$idUsuario]);
    $bloqueo->closeCursor();
}

function iniciarAyudaMision(PDO $db, int $idUsuario, array $mision): array
{
    $db->beginTransaction();
    try {
        bloquearProgresoEstudiante($db, $idUsuario);
        $consulta = $db->prepare('INSERT INTO ayuda_misiones (id_usuario, id_version, iniciada_en)
            SELECT ?, ?, CURRENT_TIMESTAMP(6) FROM DUAL
            WHERE NOT EXISTS (
                SELECT 1 FROM progreso_misiones WHERE id_usuario = ? AND id_mision = ? AND completada = 1
            )
            ON DUPLICATE KEY UPDATE iniciada_en = COALESCE(iniciada_en, VALUES(iniciada_en))');
        $consulta->execute([$idUsuario, $mision['id_version'], $idUsuario, $mision['id_mision']]);
        $ayuda = estadoAyudaMision($db, $idUsuario, $mision);
        $db->commit();
        return $ayuda;
    } catch (Throwable $error) {
        $db->rollBack();
        throw $error;
    }
}

function registrarFalloAyudaMision(PDO $db, int $idUsuario, array $mision): void
{
    // Se llama dentro de la misma transacción que guarda el intento.
    $consulta = $db->prepare('INSERT INTO ayuda_misiones (id_usuario, id_version, fallos)
        SELECT ?, ?, 1 FROM DUAL
        WHERE NOT EXISTS (
            SELECT 1 FROM progreso_misiones WHERE id_usuario = ? AND id_mision = ? AND completada = 1
        )
        ON DUPLICATE KEY UPDATE fallos = fallos + 1');
    $consulta->execute([$idUsuario, $mision['id_version'], $idUsuario, $mision['id_mision']]);
}

function estadoAyudaMision(PDO $db, int $idUsuario, array $mision): array
{
    $consulta = $db->prepare('SELECT COALESCE(p.completada, 0) AS completada, COALESCE(a.fallos, 0) AS fallos,
        TIMESTAMPDIFF(SECOND, a.iniciada_en, CURRENT_TIMESTAMP(6)) AS transcurridos,
        (SELECT COUNT(*) FROM intentos i
         WHERE i.id_usuario = a.id_usuario AND i.id_version = a.id_version
           AND i.estado IN (\'incorrecto\', \'error_sintaxis\')
           AND i.fecha >= TIMESTAMPADD(SECOND, ?, a.iniciada_en)) AS fallos_por_tiempo
        FROM versiones_mision v
        LEFT JOIN progreso_misiones p ON p.id_mision = v.id_mision AND p.id_usuario = ?
        LEFT JOIN ayuda_misiones a ON a.id_version = v.id_version AND a.id_usuario = ?
        WHERE v.id_version = ?');
    $consulta->execute([SEGUNDOS_PARA_PISTA, $idUsuario, $idUsuario, $mision['id_version']]);
    $fila = $consulta->fetch();
    if (!$fila || $fila['completada'] || ($fila['transcurridos'] === null && (int) $fila['fallos'] === 0)) {
        return ['activa' => false, 'segundos_restantes' => 0, 'fallos' => 0, 'disponible' => false, 'pista' => null];
    }

    $fallos = (int) $fila['fallos'];
    $transcurridos = max(0, (int) $fila['transcurridos']);
    $nivel = nivelDeAyuda($fallos, $transcurridos, (int) $fila['fallos_por_tiempo']);
    $disponible = $nivel > 0;

    return [
        'nivel' => $nivel,
        'activa' => true,
        'segundos_restantes' => $disponible ? 0 : SEGUNDOS_PARA_PISTA - $transcurridos,
        'fallos' => $fallos,
        'disponible' => $disponible,
        'pista' => $disponible ? pistaPorNivel((int) $mision['numero_orden'], $nivel) : null,
    ];
}

function nivelDeAyuda(int $fallos, int $segundos, int $fallosTrasEspera): int
{
    if ($segundos < SEGUNDOS_PARA_PISTA && $fallos < FALLOS_PARA_PISTA) {
        return 0;
    }

    // Un fallo puede contar en ambos umbrales. Tomamos el mayor para evitar duplicarlo.
    $posteriores = max(0, $fallos - FALLOS_PARA_PISTA, $fallosTrasEspera);
    return min(4, 1 + $posteriores);
}

function pistaPorNivel(int $numero, int $nivel): string
{
    $texto = pistaComplementaria($numero);
    if ($nivel < 2) return $texto;

    $extras = match ($numero) {
        1 => ['El asterisco indica todas las columnas.', 'Comprueba que aparezcan id, nombre, profesion y experiencia.'],
        2 => ['Proyecta un único campo en SELECT.', 'Conserva una fila por habitante, incluso cuando se repita el nombre.'],
        3 => ['Revisa los tres campos entre SELECT y FROM.', 'Deja fuera id y coloca profesion entre nombre y experiencia.'],
        4 => ['Usa WHERE para filtrar el oficio.', 'Compara profesion con el texto Minero y devuelve id y nombre.'],
        5 => ['El límite incluye el valor tres.', 'Combina los signos mayor e igual en ese orden.'],
        6 => ['ORDER BY admite dos criterios separados por coma.', 'Coloca nombre primero e id después, ambos ascendentes.'],
        7 => ['Ordena de mayor a menor experiencia con DESC.', 'El segundo criterio debe ordenar el id de menor a mayor.'],
        8 => ['Utiliza una desigualdad estricta.', 'Comprueba que entren los valores 0, 1 y 2 y quede fuera el 3.'],
        9 => ['DISTINCT actúa sobre todas las columnas seleccionadas.', 'Si incluyes el id, cada registro seguirá siendo distinto.'],
        10 => ['LIMIT se escribe después de ORDER BY.', 'Ordena por experiencia e id y conserva las primeras tres filas.'],
        11 => ['COUNT permite contar registros completos.', 'Usa AS para dar al resultado el nombre tipos_de_provision.'],
        12 => ['SUM acumula unidades de una columna.', 'Filtra la categoría Iluminacion antes de sumar cantidad.'],
        13 => ['Con AND exigirías que cada fila tuviera dos categorías a la vez.', 'Prueba OR o una lista IN con las dos categorías.'],
        14 => ['Combina las dos condiciones con AND.', 'Compara cantidad con minimo sin comillas alrededor de los campos.'],
        15 => ['BETWEEN incluye ambos extremos.', 'Si usas dos comparaciones, exige simultáneamente el mínimo y el máximo.'],
        16 => ['Busca la función de media aritmética.', 'Aplica AVG a cantidad sobre todo el inventario.'],
        17 => ['MIN y MAX pueden compartir un SELECT.', 'Devuelve primero el mínimo y luego el máximo de cantidad.'],
        18 => ['GROUP BY separa el inventario en conjuntos.', 'Cuenta las filas de cada categoría con COUNT.'],
        19 => ['Aplica SUM por separado a dos columnas.', 'Cada categoría debe aparecer una sola vez con ambas sumas.'],
        20 => ['Las condiciones sobre grupos se escriben con HAVING.', 'Compara ambas sumas e incluye la igualdad.'],
        21 => ['Utiliza alias para distinguir los dos campos nombre.', 'Relaciona mina_id de rutas con el id de minas.'],
        22 => ['Filtra después de unir las dos tablas.', 'Exige estado Abierta y operativa igual a 1 a la vez.'],
        23 => ['Ordena el resultado después de filtrar las rutas abiertas y sus destinos.', 'Usa el id de la ruta, no el de la mina, para resolver empates.'],
        24 => ['Parte de asignaciones y enlaza sus dos claves externas.', 'Devuelve el nombre del habitante antes del nombre de la mina.'],
        25 => ['Varias piedras pueden hacer que un minero aparezca más de una vez.', 'Usa DISTINCT sobre id, nombre y experiencia tras filtrar por oficio y experiencia.'],
        26 => ['Un LEFT JOIN desde minas conserva las filas sin ruta.', 'En las filas sin coincidencia, el id de la ruta cumple IS NULL.'],
        27 => ['Conserva las minas con LEFT JOIN hacia asignaciones.', 'Comprueba IS NULL en habitante_id de la asignación.'],
        28 => ['Cuenta las filas resultantes después de filtrar las rutas abiertas.', 'Agrupa por id y nombre de mina para distinguir destinos homónimos.'],
        29 => ['Para comprobar un campo ausente utiliza IS NULL.', 'Filtra piedra_id y toma la marca de inspección de la compuerta.'],
        30 => ['El identificador ausente obliga a vincular la piedra por su marca.', 'Sigue canal_id hasta canales y luego guardian_id hasta habitantes.'],
        default => [],
    };
    return implode(' ', array_merge([$texto], array_slice($extras, 0, $nivel - 1)));
}

function pistaComplementaria(int $numero): string
{
    return match ($numero) {
        1 => 'Para traer la ficha completa de cada habitante, revisa qué símbolo representa todas las columnas. Deja el padrón sin filtros.',
        2 => 'Escribe solo el encabezado que identifica a cada persona por su nombre. Dos personas con el mismo nombre siguen siendo dos registros.',
        3 => 'Arma la lista de encabezados en el orden de la consigna. Usa una coma para separar cada columna.',
        4 => 'Separa lo que vas a mostrar de la condición que decide quién aparece. El valor del oficio va entre comillas simples.',
        5 => 'Prueba mentalmente con alguien que tenga exactamente tres años de experiencia. También debe quedar en la lista.',
        6 => 'El primer criterio decide el orden general. Recién cuando dos nombres son iguales importa el número de identificación.',
        7 => 'Comprueba que la primera fila corresponda a la mayor experiencia. Si hay un empate, entre esas filas debe ir primero el número menor.',
        8 => 'El límite responde a «menos de tres». Una fila con experiencia igual a tres queda fuera del resultado.',
        9 => 'Conserva solo la columna del oficio antes de quitar repeticiones. Si incluyes el nombre de cada persona, las filas pueden seguir siendo distintas.',
        10 => 'Ordena primero todo el padrón y después toma las primeras tres filas. Un filtro por años de experiencia podría dejar una cantidad diferente.',
        11 => 'El inventario tiene una fila por artículo. Cuenta filas y comprueba que el encabezado coincida con el nombre pedido.',
        12 => 'Elia necesita el total de unidades, no la cantidad de renglones. Primero restringe la categoría y luego trabaja con la columna de existencias.',
        13 => 'Alcanza con que un artículo pertenezca a cualquiera de las dos categorías. Piensa qué operador permite cumplir una u otra condición.',
        14 => 'Hay dos decisiones distintas: pertenecer a herramientas y estar bajo el mínimo de esa misma fila. El mínimo no es un número fijo.',
        15 => 'Comprueba ambos extremos del intervalo. Un artículo con exactamente 5 o 20 unidades cuenta dentro del rango.',
        16 => 'El promedio se obtiene con las unidades de cada artículo. La categoría o el mínimo representan otros datos del registro.',
        17 => 'Elia espera dos cifras en una misma fila. Usa la columna de existencias como entrada para ambos cálculos.',
        18 => 'La categoría identifica cada grupo. Dentro de cada uno se cuentan artículos, aunque sus existencias sean muy distintas.',
        19 => 'Dentro de cada categoría se necesitan dos totales independientes. Uno viene de las existencias y el otro de los mínimos.',
        20 => 'La condición se aplica a los totales de cada categoría después de agrupar. Filtrar filas antes de sumar resolvería otra pregunta.',
        21 => 'El identificador de una mina aparece en sus rutas. Usa ese vínculo y toma de cada tabla el nombre que pide el informe.',
        22 => 'Los dos requisitos vienen de lugares distintos: el estado del sendero está en rutas y el funcionamiento del destino está en minas.',
        23 => 'Compara primero la distancia de las rutas. Si dos distancias son iguales, desempata con el identificador de la ruta.',
        24 => 'Habitantes y minas se conectan a través de asignaciones. Cada vínculo de esa tabla apunta a una persona y a una mina.',
        25 => 'Sigue el camino del especialista a su asignación, de ahí a la mina y luego al registro de piedras. El oficio y la experiencia están en habitantes.',
        26 => 'Conserva las minas operativas aunque no haya ruta asociada. En esas filas, un campo propio de rutas aparecerá sin valor.',
        27 => 'Empieza por las minas operativas y conserva las que no tengan coincidencia en asignaciones. Revisa en qué tabla debe aparecer el dato ausente.',
        28 => 'Considera senderos abiertos de minas operativas. Agrupa por el identificador de la mina para que el conteo corresponda a cada destino.',
        29 => 'Busca el vínculo de piedra ausente en compuertas. Usa el identificador de canal para buscar su nombre en la tabla de canales.',
        30 => 'La pista de la piedra es su marca de inspección. El canal aporta su propio nombre y el identificador de la persona que actúa como guardián.',
        default => 'Relee la consigna y comprueba las tablas, columnas y condiciones que requiere cada parte del resultado.',
    };
}
