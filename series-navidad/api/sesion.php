<?php
// Inicio y cierre de sesión del panel.
declare(strict_types=1);
require __DIR__ . '/lib.php';

iniciar_sesion();
$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($metodo === 'POST') {
    $entrada = json_decode((string)file_get_contents('php://input'), true) ?: [];
    if (($entrada['accion'] ?? '') === 'salir') {
        $_SESSION = [];
        session_destroy();
        responder_json(['ok' => true]);
    }
    $hash = require __DIR__ . '/clave.php';
    if (is_string($entrada['clave'] ?? null) && password_verify($entrada['clave'], $hash)) {
        session_regenerate_id(true);
        $_SESSION['ok'] = true;
        responder_json(['ok' => true]);
    }
    sleep(2); // frena intentos repetidos
    responder_json(['ok' => false, 'error' => 'clave_incorrecta'], 403);
}

responder_json(['ok' => !empty($_SESSION['ok'])]);
