<?php
// Punto de consulta del ESP32 (público, sin datos sensibles).
//
// Espera abierta: la placa envía la revisión que ya tiene (rev) y espera=1.
// Si la configuración no ha cambiado, el servidor retiene la respuesta hasta
// ESPERA_MAX segundos y contesta en cuanto haya un cambio (≈0.2 s de retraso).
// Sin espera=1 contesta de inmediato (compatibilidad con firmware v9/v10).
//
// Respuesta en formato "clave=valor" por línea, terminada en "fin=1".

declare(strict_types=1);
require __DIR__ . '/lib.php';

const ESPERA_MAX = 20;      // s
const SONDEO_US  = 200000;  // revisar el archivo cada 0.2 s

$revPlaca = (int)($_GET['rev'] ?? -1);
$version  = (int)($_GET['v'] ?? 0);

if ($version > 0 && $version < 10000) {
    escribir_json('estado.json', [
        'visto'   => time(),
        'version' => $version,
        'rev'     => $revPlaca,
        'rssi'    => (int)($_GET['rssi'] ?? 0),
        'uptime'  => (int)($_GET['up'] ?? 0),
        'ip'      => preg_replace('/[^0-9.]/', '', (string)($_GET['ip'] ?? '')),
        'espera'  => !empty($_GET['espera']),
        'cancion' => (int)($_GET['cancion'] ?? -1),
        'nivel'   => (int)($_GET['nivel'] ?? -1),
        'pico'    => (int)($_GET['pico'] ?? 0),
        'golpes'  => (int)($_GET['golpes'] ?? 0),
        'umbral'  => (int)($_GET['umbral'] ?? 0),
        'piso'    => (int)($_GET['piso'] ?? -1),
        'resta'   => (int)($_GET['resta'] ?? 0),
        'sec'     => !empty($_GET['sec']),
        'mp3'     => preg_replace('/[^a-f0-9]/', '', (string)($_GET['mp3'] ?? '')),
        'avance'  => (int)($_GET['avance'] ?? 0),
        'midi'    => preg_replace('/[^a-f0-9]/', '', (string)($_GET['midi'] ?? '')),
    ]);
}

$c = leer_config();
if (!empty($_GET['espera'])) {
    @set_time_limit(ESPERA_MAX + 15);
    session_write_close();
    $limite = microtime(true) + ESPERA_MAX;
    while ((int)$c['rev'] === $revPlaca && microtime(true) < $limite) {
        usleep(SONDEO_US);
        if (connection_aborted()) exit;
        clearstatcache();
        $c = leer_config();
    }
}

$pruebaSeg = ($c['pruebaDuty'] >= 0 && $c['pruebaHasta'] > time()) ? ($c['pruebaHasta'] - time()) : 0;

header('Content-Type: text/plain; charset=utf-8');
header('Cache-Control: no-store');
echo 'rev=' . (int)$c['rev'] . "\n";
echo 'encendido=' . ($c['encendido'] ? 1 : 0) . "\n";
echo 'canales=' . implode('', array_map(fn($x) => $x ? '1' : '0', array_slice($c['canales'], 0, 3))) . "\n";
echo 'efecto=' . (int)$c['efecto'] . "\n";
echo 'irregular=' . ($c['irregular'] ? 1 : 0) . "\n";
echo 'periodo=' . (int)$c['periodo'] . "\n";
echo 'volumen=' . (int)$c['volumen'] . "\n";
echo 'graves=' . (int)$c['graves'] . "\n";
echo 'agudos=' . (int)$c['agudos'] . "\n";
echo 'lista=' . preg_replace('/[^01]/', '', (string)$c['lista']) . "\n";
echo 'tono=' . (int)$c['tono'] . "\n";
echo 'sincro=' . ($c['sincro'] ? 1 : 0) . "\n";
echo 'sens=' . (int)$c['sens'] . "\n";
echo 'medir=' . max(0, (int)$c['medirHasta'] - time()) . "\n";
echo 'min=' . sprintf('%.5f', $c['min']) . "\n";
echo 'max=' . sprintf('%.4f', $c['max']) . "\n";
echo 'gamma=' . sprintf('%.2f', $c['gamma']) . "\n";
echo 'pruebaDuty=' . sprintf('%.5f', $pruebaSeg > 0 ? $c['pruebaDuty'] : -1) . "\n";
echo 'pruebaSeg=' . (int)$pruebaSeg . "\n";
$orden = $c['orden'] ?? null;
if (is_array($orden) && ($orden['cuando'] ?? 0) > time() - 60) {
    echo 'orden=' . (int)$orden['id'] . ':' . preg_replace('/[^a-z0-9]/', '', (string)$orden['tipo']) . "\n";
}
echo "fin=1\n";
