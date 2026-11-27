<?php
declare(strict_types=1);

const SEGUNDOS_PARA_PISTA = 600;
const FALLOS_PARA_PISTA = 10;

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
        TIMESTAMPDIFF(SECOND, a.iniciada_en, CURRENT_TIMESTAMP(6)) AS transcurridos
        FROM versiones_mision v
        LEFT JOIN progreso_misiones p ON p.id_mision = v.id_mision AND p.id_usuario = ?
        LEFT JOIN ayuda_misiones a ON a.id_version = v.id_version AND a.id_usuario = ?
        WHERE v.id_version = ?');
    $consulta->execute([$idUsuario, $idUsuario, $mision['id_version']]);
    $fila = $consulta->fetch();
    if (!$fila || $fila['completada'] || ($fila['transcurridos'] === null && (int) $fila['fallos'] === 0)) {
        return ['activa' => false, 'segundos_restantes' => 0, 'fallos' => 0, 'disponible' => false, 'pista' => null];
    }

    $fallos = (int) $fila['fallos'];
    $transcurridos = max(0, (int) $fila['transcurridos']);
    $disponible = $transcurridos >= SEGUNDOS_PARA_PISTA || $fallos >= FALLOS_PARA_PISTA;
    return [
        'activa' => true,
        'segundos_restantes' => $disponible ? 0 : SEGUNDOS_PARA_PISTA - $transcurridos,
        'fallos' => $fallos,
        'disponible' => $disponible,
        'pista' => $disponible ? pistaComplementaria((int) $mision['numero_orden']) : null,
    ];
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
