<?php
// Punto de consulta del ESP32 (público, sin datos sensibles).
// La placa reporta su estado por parámetros GET y recibe la configuración vigente
// en formato "clave=valor" por línea, fácil de leer sin bibliotecas JSON.

declare(strict_types=1);
require __DIR__ . '/lib.php';

$estado = [
    'visto'  => time(),
    'version'=> (int)($_GET['v'] ?? 0),
    'rev'    => (int)($_GET['rev'] ?? 0),
    'rssi'   => (int)($_GET['rssi'] ?? 0),
    'uptime' => (int)($_GET['up'] ?? 0),
    'ip'     => preg_replace('/[^0-9.]/', '', (string)($_GET['ip'] ?? '')),
];
// Solo se guarda si los valores tienen sentido (evita basura en el archivo).
if ($estado['version'] > 0 && $estado['version'] < 10000) {
    escribir_json('estado.json', $estado);
}

$c = leer_config();
$pruebaSeg = ($c['pruebaDuty'] >= 0 && $c['pruebaHasta'] > time()) ? ($c['pruebaHasta'] - time()) : 0;

header('Content-Type: text/plain; charset=utf-8');
header('Cache-Control: no-store');
echo 'rev=' . (int)$c['rev'] . "\n";
echo 'encendido=' . ($c['encendido'] ? 1 : 0) . "\n";
echo 'canales=' . implode('', array_map(fn($x) => $x ? '1' : '0', array_slice($c['canales'], 0, 3))) . "\n";
echo 'min=' . sprintf('%.4f', $c['min']) . "\n";
echo 'max=' . sprintf('%.4f', $c['max']) . "\n";
echo 'gamma=' . sprintf('%.2f', $c['gamma']) . "\n";
echo 'durMin=' . (int)$c['durMin'] . "\n";
echo 'durMax=' . (int)$c['durMax'] . "\n";
echo 'pruebaDuty=' . sprintf('%.4f', $pruebaSeg > 0 ? $c['pruebaDuty'] : -1) . "\n";
echo 'pruebaSeg=' . (int)$pruebaSeg . "\n";
echo "fin=1\n";
