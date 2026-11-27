<?php
declare(strict_types=1);

// Punto de entrada de las rutas PHP. Los archivos de servicio quedan fuera de public/.
ini_set('display_errors', '0');
require_once __DIR__ . '/http.php';
require_once __DIR__ . '/sesion.php';
require_once __DIR__ . '/catalogo.php';
require_once __DIR__ . '/evaluador.php';
require_once __DIR__ . '/intentos.php';
require_once __DIR__ . '/seguimiento.php';
require_once __DIR__ . '/constancias.php';

try {
    iniciarSesionWeb();
    $ruta = rtrim(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/', '/');
    $metodo = $_SERVER['REQUEST_METHOD'];

    if ($metodo === 'GET' && $ruta === '/api/auth/sesion') {
        responder(['usuario' => usuarioActual(), 'csrf_token' => $_SESSION['csrf']]);
    }
    if (!in_array($metodo, ['GET', 'HEAD'], true)) {
        comprobarCsrf();
    }
    if ($metodo === 'POST' && in_array($ruta, ['/api/auth/login', '/api/auth/registro'], true)) {
        autenticar(leerJson(), $ruta === '/api/auth/registro');
    }
    if ($metodo === 'POST' && $ruta === '/api/auth/logout') {
        $_SESSION = [];
        session_regenerate_id(true);
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        responder(['ok' => true, 'csrf_token' => $_SESSION['csrf']]);
    }

    if ($metodo === 'GET' && $ruta === '/api/docente/cursos') {
        $docente = requerirRol('docente');
        responder(['cursos' => cursosDocente((int) $docente['id_usuario'])]);
    }
    if ($metodo === 'GET' && preg_match(
        '~\A/api/docente/cursos/([1-9][0-9]*)/estudiantes(?:/([1-9][0-9]*)/(historial|resumen))?\z~',
        $ruta,
        $seguimiento
    )) {
        $docente = requerirRol('docente');
        $idDocente = (int) $docente['id_usuario'];
        $idCurso = filter_var($seguimiento[1], FILTER_VALIDATE_INT);
        if (!$idCurso) {
            fallo('El curso no está disponible para tu cuenta.', 404);
        }
        if (!isset($seguimiento[2])) {
            responder(estudiantesDocente($idDocente, $idCurso));
        }
        $idEstudiante = filter_var($seguimiento[2], FILTER_VALIDATE_INT);
        if (!$idEstudiante) {
            fallo('El estudiante no está disponible en este curso.', 404);
        }
        $estudiante = estudianteDelCurso($idDocente, $idCurso, $idEstudiante);
        if ($seguimiento[3] === 'resumen') {
            responder(['estudiante' => $estudiante] + resumenHistorialDocente($idDocente, $idCurso, $idEstudiante));
        }
        $idMision = null;
        if (isset($_GET['mision'])) {
            $idMision = filter_var($_GET['mision'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
            if (!$idMision) {
                fallo('La misión del historial no es válida.', 422);
            }
        }
        $historial = consultarHistorial($idEstudiante, cursorHistorial(), [
            'id_curso' => $idCurso, 'id_docente' => $idDocente,
        ], $idMision);
        responder(['estudiante' => $estudiante] + $historial);
    }

    $usuario = requerirRol('estudiante');
    $idUsuario = (int) $usuario['id_usuario'];
    if ($metodo === 'GET' && $ruta === '/api/historial') {
        responder(consultarHistorial($idUsuario, cursorHistorial()));
    }
    if ($metodo === 'GET' && $ruta === '/api/regiones') {
        responder(regionesConMisiones($idUsuario));
    }
    if ($metodo === 'POST' && $ruta === '/api/constancia') {
        responder(emitirConstancia($usuario));
    }
    if ($metodo === 'GET' && $ruta === '/api/progreso') {
        responder(progresoUsuario($usuario));
    }
    if ($metodo === 'PATCH' && $ruta === '/api/usuarios/me') {
        $datos = leerJson();
        $personaje = $datos['personaje'] ?? '';
        if (!in_array($personaje, ['aventurero', 'aventurera'], true)) {
            fallo('Elige uno de los personajes disponibles.');
        }
        $consulta = conectarAplicacion()->prepare('UPDATE usuarios SET personaje=? WHERE id_usuario=?');
        $consulta->execute([$personaje, $idUsuario]);
        responder(['usuario' => usuarioActual()]);
    }
    if (preg_match('~\A/api/misiones/([1-9][0-9]*)(?:/(ejecutar|ayuda))?\z~', $ruta, $coincidencia)) {
        $idMision = filter_var($coincidencia[1], FILTER_VALIDATE_INT);
        if (!$idMision) {
            fallo('Identificador de misión no válido.', 404);
        }
        $accion = $coincidencia[2] ?? '';
        $mision = obtenerMision($idUsuario, $idMision);
        if ($metodo === 'GET' && $accion === 'ayuda') {
            responder(['ayuda' => estadoAyudaMision(conectarAplicacion(), $idUsuario, $mision)]);
        }
        if ($metodo === 'GET' && $accion === '') {
            unset($mision['solucion_referencia']);
            $mision['tablas'] = esquemaDeMision((int) $mision['numero_orden']);
            $mision['ayuda'] = iniciarAyudaMision(conectarAplicacion(), $idUsuario, $mision);
            responder($mision);
        }
        if ($metodo === 'POST' && $accion === 'ejecutar') {
            limitarPeticiones('ejecucion:' . $idUsuario, 30, 60);
            $datos = leerJson();
            $sql = $datos['consulta'] ?? null;
            if (!is_string($sql) || !trim($sql) || strlen($sql) > 5000) {
                fallo('Escribe una consulta de hasta 5.000 bytes.', 422);
            }
            if (($datos['id_version'] ?? null) !== $mision['id_version']) {
                fallo('La misión cambió. Vuelve a abrirla antes de ejecutar.', 409);
            }
            $resultado = evaluarConsulta($mision, $sql);
            try {
                $respuesta = guardarIntento($idUsuario, $mision, $sql, $resultado);
            } catch (Throwable $error) {
                error_log('QueryQuest: no se confirmó el intento; código ' . $error->getCode());
                fallo('No se pudo guardar el intento. Tus puntos no cambiaron; vuelve a abrir la misión e intenta nuevamente.', 503);
            }
            responder($respuesta, 201);
        }
    }
    fallo('No se encontró esta operación.', 404);
} catch (Throwable $error) {
    error_log('QueryQuest: fallo de servicio; código ' . $error->getCode());
    fallo('El servicio no está disponible. Comprueba que el servidor de base de datos esté iniciado.', 503);
}
