<?php
// Biblioteca de MP3 del panel (requiere sesión).
//   GET            → lista de MP3 y límites de subida del hosting
//   POST archivo   → sube un MP3 (multipart/form-data, campo «archivo»)
//   POST melodia   → sube una melodía MIDI ya convertida en el panel (formato MEL1)
//   POST {borrar}  → borra un MP3 o una melodía por id
// Los archivos viven fuera de la web pública (DIR_DATOS/mp3); la placa los lee
// con api/audio.php usando un id aleatorio que no se puede adivinar.

declare(strict_types=1);
require __DIR__ . '/lib.php';

exigir_sesion();

const MAX_MP3 = 25 * 1024 * 1024;   // 25 MB por archivo
const MAX_TOTAL = 400 * 1024 * 1024; // 400 MB en total

function dir_mp3(): string { $d = DIR_DATOS . '/mp3'; if (!is_dir($d)) @mkdir($d, 0700, true); return $d; }
function bytes_ini(string $v): int {
    $v = trim($v); $n = (int)$v; $u = strtolower(substr($v, -1));
    return $u === 'g' ? $n << 30 : ($u === 'm' ? $n << 20 : ($u === 'k' ? $n << 10 : $n));
}
function lista(): array { return leer_json('mp3.json', ['archivos' => []])['archivos']; }
function guardar_lista(array $a): bool { return escribir_json('mp3.json', ['archivos' => array_values($a)]); }

$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// Melodía MIDI convertida: "MEL1" + cuántas (uint16 LE) + [nota uint8, ms uint16 LE]…
if ($metodo === 'POST' && isset($_FILES['melodia'])) {
    $f = $_FILES['melodia'];
    if (($f['error'] ?? 1) !== UPLOAD_ERR_OK || $f['size'] > 24000 || $f['size'] < 9) responder_json(['error' => 'melodia_invalida'], 400);
    $b = (string)file_get_contents($f['tmp_name']);
    $n = strlen($b) >= 6 ? unpack('v', substr($b, 4, 2))[1] : 0;
    if (substr($b, 0, 4) !== 'MEL1' || $n < 1 || strlen($b) !== 6 + $n * 3) responder_json(['error' => 'melodia_invalida'], 400);
    $ms = 0;
    for ($i = 0; $i < $n; $i++) $ms += unpack('v', substr($b, 7 + $i * 3, 2))[1];
    $id = bin2hex(random_bytes(12));
    if (file_put_contents(dir_mp3() . "/$id.mel", $b) === false) responder_json(['error' => 'no_se_pudo_guardar'], 500);
    $nombre = trim(preg_replace('/[\x00-\x1F]/u', '', mb_substr((string)($_POST['nombre'] ?? 'MIDI'), 0, 120))) ?: 'MIDI';
    $archivos = lista();
    $archivos[] = ['id' => $id, 'tipo' => 'midi', 'nombre' => $nombre, 'bytes' => strlen($b), 'notas' => $n, 'segundos' => (int)round($ms / 1000), 'fecha' => time()];
    guardar_lista($archivos);
    responder_json(['ok' => true, 'id' => $id, 'archivos' => lista()]);
}

if ($metodo === 'POST' && isset($_FILES['archivo'])) {
    $f = $_FILES['archivo'];
    if (($f['error'] ?? 1) !== UPLOAD_ERR_OK) responder_json(['error' => 'subida_fallida', 'codigo' => $f['error'] ?? -1], 400);
    if ($f['size'] > MAX_MP3) responder_json(['error' => 'muy_grande'], 413);
    $cabeza = (string)file_get_contents($f['tmp_name'], false, null, 0, 4);
    $esMp3 = substr($cabeza, 0, 3) === 'ID3' || (strlen($cabeza) >= 2 && ord($cabeza[0]) === 0xFF && (ord($cabeza[1]) & 0xE0) === 0xE0);
    if (!$esMp3) responder_json(['error' => 'no_es_mp3'], 415);
    $archivos = lista();
    if (array_sum(array_column($archivos, 'bytes')) + $f['size'] > MAX_TOTAL) responder_json(['error' => 'sin_espacio'], 507);
    $id = bin2hex(random_bytes(12));
    if (!move_uploaded_file($f['tmp_name'], dir_mp3() . "/$id.mp3")) responder_json(['error' => 'no_se_pudo_guardar'], 500);
    $nombre = preg_replace('/\.mp3$/i', '', mb_substr(basename((string)$f['name']), 0, 120));
    $nombre = trim(preg_replace('/[\x00-\x1F]/u', '', $nombre)) ?: 'Sin nombre';
    $archivos[] = ['id' => $id, 'tipo' => 'mp3', 'nombre' => $nombre, 'bytes' => (int)$f['size'], 'fecha' => time()];
    guardar_lista($archivos);
    responder_json(['ok' => true, 'id' => $id, 'archivos' => lista()]);
}

if ($metodo === 'POST') {
    $e = json_decode((string)file_get_contents('php://input'), true) ?: [];
    $id = (string)($e['borrar'] ?? '');
    if (!preg_match('/^[a-f0-9]{24}$/', $id)) responder_json(['error' => 'id_invalido'], 400);
    @unlink(dir_mp3() . "/$id.mp3");
    @unlink(dir_mp3() . "/$id.mel");
    guardar_lista(array_filter(lista(), fn($a) => $a['id'] !== $id));
    responder_json(['ok' => true, 'archivos' => lista()]);
}

responder_json([
    'archivos' => lista(),
    'limite'   => min(MAX_MP3, bytes_ini((string)ini_get('upload_max_filesize')), bytes_ini((string)ini_get('post_max_size'))),
]);
