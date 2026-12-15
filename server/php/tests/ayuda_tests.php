<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
require_once dirname(__DIR__) . '/ayuda_misiones.php';

// Fallos totales, segundos desde la apertura, fallos posteriores al plazo y nivel esperado.
$casos = [
    [2, 239, 0, 0],
    [3, 239, 0, 1],
    [0, 240, 0, 1],
    [3, 240, 0, 1],
    [1, 260, 1, 2],
    [4, 260, 1, 2],
    [5, 300, 2, 3],
    [6, 320, 3, 4],
    [9, 400, 5, 4],
];

foreach ($casos as [$fallos, $segundos, $posteriores, $esperado]) {
    if (nivelDeAyuda($fallos, $segundos, $posteriores) !== $esperado) {
        throw new RuntimeException("Nivel inesperado con $fallos fallos a los $segundos segundos.");
    }
}

for ($numero = 1; $numero <= 30; $numero++) {
    $primera = pistaPorNivel($numero, 1);
    $segunda = pistaPorNivel($numero, 2);
    $tercera = pistaPorNivel($numero, 3);
    if ($primera === '' || $primera === $segunda || $segunda === $tercera
        || !str_starts_with($segunda, $primera) || !str_starts_with($tercera, $segunda)
        || pistaPorNivel($numero, 4) !== $tercera) {
        throw new RuntimeException("Revisar las pistas de la misión $numero.");
    }
}

echo "Ayuda verificada en nueve escenarios y treinta misiones.\n";
