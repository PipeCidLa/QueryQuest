<?php
declare(strict_types=1);

function criterioDeEvaluacion(array $mision): ?array
{
    // Un cambio de versión debe revisar también el criterio; no se hereda a ciegas.
    $version = $mision['numero_version'] ?? 1;
    $validada = $version === 1 || ($version === 2 && in_array($mision['numero_orden'], [6,7,10], true));
    if ($mision['dataset_codigo'] !== 'tabularia_v1' || !$validada) {
        return null;
    }
    $numero = $mision['numero_orden'];
    if ($numero < 1 || $numero > 30) {
        return null;
    }
    return [
        'orden_estricto' => in_array($numero, [6, 7, 10, 23], true),
        'alias_requerido' => $numero === 11 ? 'tipos_de_provision' : null,
    ];
}

function tablasDeMision(int $numero): array
{
    if ($numero >= 1 && $numero <= 10) {
        return ['habitantes'];
    }
    if ($numero >= 11 && $numero <= 20) {
        return ['provisiones'];
    }
    return match ($numero) {
        21, 22, 23, 26, 28 => ['minas', 'rutas'],
        24 => ['habitantes', 'asignaciones', 'minas'],
        25 => ['habitantes', 'asignaciones', 'minas', 'piedras'],
        27 => ['minas', 'asignaciones'],
        29 => ['compuertas', 'canales'],
        30 => ['compuertas', 'piedras', 'canales', 'habitantes'],
        default => [],
    };
}

function esquemaDeMision(int $numero): array
{
    $tablas = [];
    foreach (tablasDeMision($numero) as $tabla) {
        // Los nombres salen del catálogo anterior, nunca del editor ni de la URL.
        $consulta = conectarPractica()->query('SHOW COLUMNS FROM ' . $tabla);
        $columnas = $consulta->fetchAll();
        $consulta->closeCursor();
        $tablas[] = ['nombre' => $tabla, 'columnas' => array_map(
            fn(array $c): array => [$c['Field'], $c['Type'], $c['Null'] === 'YES' ? 'Sí' : 'No'],
            $columnas
        )];
    }
    return $tablas;
}
