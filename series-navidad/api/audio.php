<?php
// Entrega un MP3 a la placa para reproducirlo por streaming.
// Público (la placa no tiene sesión), pero solo con el id aleatorio de 24
// caracteres que genera mp3.php; sin listado y fuera de buscadores.

declare(strict_types=1);
require __DIR__ . '/lib.php';

$id = (string)($_GET['id'] ?? '');
$ruta = DIR_DATOS . "/mp3/$id.mp3";
$tipo = 'audio/mpeg';
if (preg_match('/^[a-f0-9]{24}$/', $id) && !is_file($ruta) && is_file(DIR_DATOS . "/mp3/$id.mel")) {
    $ruta = DIR_DATOS . "/mp3/$id.mel"; $tipo = 'application/octet-stream';   // melodía MIDI convertida
}
if (!preg_match('/^[a-f0-9]{24}$/', $id) || !is_file($ruta)) {
    http_response_code(404);
    exit;
}

@set_time_limit(0);
header('Content-Type: ' . $tipo);
header('Content-Length: ' . filesize($ruta));
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
while (ob_get_level()) ob_end_clean();
readfile($ruta);
