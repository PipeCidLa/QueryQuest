<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/conexiones.php';
require_once __DIR__ . '/validaciones.php';

try {
    $nombres = array_values(array_unique(array_slice($argv, 1)));
    $db = conectarAplicacion();
    $db->beginTransaction();

    $buscarEstudiante = $db->prepare("SELECT id_usuario FROM usuarios
        WHERE nombre_usuario = ? AND activo = 1 AND rol = 'estudiante'");
    $estudiantes = [];
    foreach ($nombres as $nombre) {
        if (!usuarioValido($nombre, false)) {
            throw new InvalidArgumentException('Usa el nombre de usuario de cada estudiante.');
        }
        $buscarEstudiante->execute([$nombre]);
        $id = $buscarEstudiante->fetchColumn();
        if ($id === false) {
            throw new InvalidArgumentException('Uno de los usuarios indicados no es un estudiante activo.');
        }
        $estudiantes[] = (int) $id;
    }

    $profesor = 'docente_demo';
    $buscarDocente = $db->prepare('SELECT id_usuario, rol, activo FROM usuarios WHERE nombre_usuario = ? FOR UPDATE');
    $buscarDocente->execute([$profesor]);
    $docente = $buscarDocente->fetch();
    $clave = null;
    if (!$docente) {
        $clave = bin2hex(random_bytes(12));
        $consulta = $db->prepare("INSERT INTO usuarios (nombre_usuario, correo, password_hash, nombre_visible, rol)
            VALUES (?, ?, ?, ?, 'docente')");
        $consulta->execute([$profesor, 'docente-demo@queryquest.invalid',
            password_hash($clave, PASSWORD_DEFAULT), 'Docente de demostración']);
        $idDocente = (int) $db->lastInsertId();
    } else {
        if ($docente['rol'] !== 'docente' || !$docente['activo']) {
            throw new RuntimeException('La cuenta docente_demo existe con otro rol o está deshabilitada.');
        }
        $idDocente = (int) $docente['id_usuario'];
    }

    $codigo = 'QQ-DEMO';
    $buscarCurso = $db->prepare('SELECT id_curso, id_docente FROM cursos WHERE codigo = ? FOR UPDATE');
    $buscarCurso->execute([$codigo]);
    $curso = $buscarCurso->fetch();
    if (!$curso) {
        $insertar = $db->prepare('INSERT INTO cursos (id_docente, codigo, nombre, anio) VALUES (?, ?, ?, ?)');
        $insertar->execute([$idDocente, $codigo, 'Informática · Demostración QueryQuest', (int) date('Y')]);
        $idCurso = (int) $db->lastInsertId();
    } else {
        if ((int) $curso['id_docente'] !== $idDocente) {
            throw new RuntimeException('QQ-DEMO pertenece a otra cuenta docente.');
        }
        $idCurso = (int) $curso['id_curso'];
    }

    $matricular = $db->prepare('INSERT INTO curso_estudiante (id_curso, id_estudiante)
        VALUES (?, ?) ON DUPLICATE KEY UPDATE id_estudiante = VALUES(id_estudiante)');
    foreach ($estudiantes as $idEstudiante) {
        $matricular->execute([$idCurso, $idEstudiante]);
    }

    $contar = $db->prepare('SELECT COUNT(*) FROM curso_estudiante WHERE id_curso = ?');
    $contar->execute([$idCurso]);
    $cantidad = (int) $contar->fetchColumn();
    $db->commit();

    echo "Usuario: {$profesor}\nCurso: {$codigo}\nEstudiantes matriculados: {$cantidad}\n";
    if ($clave !== null) {
        echo "Contraseña inicial: {$clave}\n";
    }
} catch (Throwable $error) {
    if (isset($db) && $db->inTransaction()) {
        $db->rollBack();
    }
    $mensaje = $error instanceof PDOException ? 'Error de MariaDB al preparar el curso.' : $error->getMessage();
    fwrite(STDERR, $mensaje . PHP_EOL);
    exit(1);
}
