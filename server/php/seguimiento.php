<?php
declare(strict_types=1);

function cursosDocente(int $idDocente): array
{
    $consulta = conectarAplicacion()->prepare('SELECT id_curso, codigo, nombre, anio
        FROM cursos WHERE id_docente = ? ORDER BY anio DESC, nombre, id_curso');
    $consulta->execute([$idDocente]);
    return $consulta->fetchAll();
}

function cursoDelDocente(int $idDocente, int $idCurso): array
{
    $consulta = conectarAplicacion()->prepare('SELECT id_curso, codigo, nombre, anio
        FROM cursos WHERE id_curso = ? AND id_docente = ?');
    $consulta->execute([$idCurso, $idDocente]);
    return $consulta->fetch() ?: fallo('El curso no está disponible para tu cuenta.', 404);
}

function estudiantesDocente(int $idDocente, int $idCurso): array
{
    $curso = cursoDelDocente($idDocente, $idCurso);
    $consulta = conectarAplicacion()->prepare("SELECT u.id_usuario, u.nombre_usuario, u.nombre_visible,
        COUNT(p.id_progreso) AS misiones_completadas, COALESCE(SUM(p.xp_otorgado), 0) AS xp_total
        FROM cursos c
        JOIN curso_estudiante ce ON ce.id_curso = c.id_curso
        JOIN usuarios u ON u.id_usuario = ce.id_estudiante AND u.rol = 'estudiante' AND u.activo = 1
        LEFT JOIN progreso_misiones p ON p.id_usuario = u.id_usuario AND p.completada = 1
        WHERE c.id_curso = ? AND c.id_docente = ?
        GROUP BY u.id_usuario, u.nombre_usuario, u.nombre_visible
        ORDER BY u.nombre_visible, u.id_usuario");
    $consulta->execute([$idCurso, $idDocente]);
    $estudiantes = $consulta->fetchAll();
    foreach ($estudiantes as $indice => $estudiante) {
        $estudiantes[$indice]['xp_total'] = (int) $estudiante['xp_total'];
    }
    return ['curso' => $curso, 'estudiantes' => $estudiantes];
}

function estudianteDelCurso(int $idDocente, int $idCurso, int $idEstudiante): array
{
    $consulta = conectarAplicacion()->prepare("SELECT u.id_usuario, u.nombre_usuario, u.nombre_visible
        FROM cursos c
        JOIN curso_estudiante ce ON ce.id_curso = c.id_curso
        JOIN usuarios u ON u.id_usuario = ce.id_estudiante AND u.rol = 'estudiante' AND u.activo = 1
        WHERE c.id_curso = ? AND c.id_docente = ? AND u.id_usuario = ?");
    $consulta->execute([$idCurso, $idDocente, $idEstudiante]);
    return $consulta->fetch() ?: fallo('El estudiante no está disponible en este curso.', 404);
}

function resumenHistorialDocente(int $idDocente, int $idCurso, int $idEstudiante): array
{
    $consulta = conectarAplicacion()->prepare("SELECT r.id_region, r.nombre, r.nivel,
        m.id_mision, m.numero_orden, m.titulo, COALESCE(p.completada, 0) AS completada,
        COALESCE(a.total_intentos, 0) AS total_intentos, ultimo.estado AS ultimo_estado,
        CASE WHEN a.id_ultimo = MAX(a.id_ultimo) OVER () THEN 1 ELSE 0 END AS es_mas_reciente
        FROM cursos c
        JOIN curso_estudiante ce ON ce.id_curso = c.id_curso
        JOIN usuarios u ON u.id_usuario = ce.id_estudiante AND u.rol = 'estudiante' AND u.activo = 1
        CROSS JOIN regiones r
        LEFT JOIN misiones m ON m.id_region = r.id_region
        LEFT JOIN progreso_misiones p ON p.id_mision = m.id_mision AND p.id_usuario = u.id_usuario
        LEFT JOIN (
            SELECT v.id_mision, COUNT(*) AS total_intentos, MAX(i.id_intento) AS id_ultimo
            FROM intentos i
            JOIN versiones_mision v ON v.id_version = i.id_version
            WHERE i.id_usuario = ?
            GROUP BY v.id_mision
        ) a ON a.id_mision = m.id_mision
        LEFT JOIN intentos ultimo ON ultimo.id_intento = a.id_ultimo
        WHERE c.id_curso = ? AND c.id_docente = ? AND u.id_usuario = ?
        ORDER BY r.orden, m.numero_orden DESC");
    $consulta->execute([$idEstudiante, $idCurso, $idDocente, $idEstudiante]);
    $regiones = [];
    $regionReciente = null;
    foreach ($consulta->fetchAll() as $fila) {
        $region = (int) $fila['id_region'];
        $regiones[$region] ??= [
            'id_region' => $region, 'nombre' => $fila['nombre'], 'nivel' => $fila['nivel'],
            'completadas' => 0, 'misiones' => [],
        ];
        $regiones[$region]['completadas'] += (int) $fila['completada'];
        if ((int) $fila['total_intentos'] > 0) {
            $regiones[$region]['misiones'][] = [
                'id_mision' => (int) $fila['id_mision'], 'numero_orden' => (int) $fila['numero_orden'],
                'titulo' => $fila['titulo'], 'total_intentos' => (int) $fila['total_intentos'],
                'ultimo_estado' => $fila['ultimo_estado'],
            ];
        }
        if ($fila['es_mas_reciente']) {
            $regionReciente = $region;
        }
    }
    return ['regiones' => array_values($regiones), 'region_reciente' => $regionReciente];
}

function consultarHistorial(
    int $idEstudiante,
    ?string $antes,
    ?array $cursoDocente = null,
    ?int $idMision = null
): array
{
    $sql = 'SELECT i.id_intento, i.fecha, i.consulta_sql, i.estado, i.retroalimentacion,
            m.numero_orden, m.titulo, v.numero_version
        FROM intentos i
        JOIN versiones_mision v ON v.id_version = i.id_version
        JOIN misiones m ON m.id_mision = v.id_mision
        WHERE i.id_usuario = ?';
    $parametros = [$idEstudiante];
    if ($idMision !== null) {
        $sql .= ' AND m.id_mision = ?';
        $parametros[] = $idMision;
    }
    if ($antes !== null) {
        $sql .= ' AND i.id_intento < ?';
        $parametros[] = $antes;
    }
    if ($cursoDocente !== null) {
        // Se comprueba la matrícula también en la consulta que devuelve el historial.
        $sql .= ' AND EXISTS (SELECT 1 FROM cursos c
            JOIN curso_estudiante ce ON ce.id_curso = c.id_curso
            WHERE c.id_curso = ? AND c.id_docente = ? AND ce.id_estudiante = i.id_usuario)';
        array_push($parametros, $cursoDocente['id_curso'], $cursoDocente['id_docente']);
    }
    $tamano = $idMision === null ? 25 : 10;
    $consulta = conectarAplicacion()->prepare($sql . ' ORDER BY i.id_intento DESC LIMIT ' . ($tamano + 1));
    $consulta->execute($parametros);
    $intentos = $consulta->fetchAll();
    $siguiente = null;
    if (count($intentos) > $tamano) {
        array_pop($intentos);
        $siguiente = (string) end($intentos)['id_intento'];
    }
    return ['intentos' => $intentos, 'siguiente' => $siguiente];
}

function cursorHistorial(): ?string
{
    $antes = $_GET['antes'] ?? null;
    if ($antes !== null && (!is_string($antes) || !preg_match('/\A[1-9][0-9]{0,19}\z/', $antes))) {
        fallo('La página del historial no es válida.', 422);
    }
    return $antes;
}
