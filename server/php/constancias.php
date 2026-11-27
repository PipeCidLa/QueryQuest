<?php
declare(strict_types=1);

function emitirConstancia(array $estudiante): array
{
    $db = conectarAplicacion();
    $progreso = progresoUsuario($estudiante);
    if ($progreso['misiones_completadas'] !== 30 || count($progreso['logros']) !== 3) {
        fallo('Completa las 30 misiones y consigue los tres logros para obtener tu constancia.', 409);
    }

    $consulta = $db->prepare('INSERT INTO constancias (id_usuario) VALUES (?)
        ON DUPLICATE KEY UPDATE id_usuario = VALUES(id_usuario)');
    $consulta->execute([$estudiante['id_usuario']]);

    $consulta = $db->prepare('SELECT emitida_en FROM constancias WHERE id_usuario = ?');
    $consulta->execute([$estudiante['id_usuario']]);
    return [
        'nombre' => $estudiante['nombre_visible'],
        'emitida_en' => $consulta->fetchColumn(),
        'misiones_completadas' => $progreso['misiones_completadas'],
        'logros' => array_column($progreso['logros'], 'nombre'),
    ];
}
