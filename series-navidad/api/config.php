<?php
// Lectura y cambio de la configuración (requiere sesión).
declare(strict_types=1);
require __DIR__ . '/lib.php';

exigir_sesion();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $e = json_decode((string)file_get_contents('php://input'), true) ?: [];
    $c = leer_config();

    if (array_key_exists('encendido', $e)) $c['encendido'] = (bool)$e['encendido'];
    if (isset($e['canales']) && is_array($e['canales'])) {
        $c['canales'] = array_map(fn($x) => (bool)$x, array_slice(array_pad($e['canales'], 3, true), 0, 3));
    }
    if (isset($e['min']))    $c['min']    = acotar((float)$e['min'], 0.0, 0.30);
    if (isset($e['max']))    $c['max']    = acotar((float)$e['max'], 0.05, 1.0);
    if ($c['min'] > $c['max']) $c['min'] = $c['max'];
    if (isset($e['gamma']))  $c['gamma']  = acotar((float)$e['gamma'], 1.0, 4.0);
    if (isset($e['durMin'])) $c['durMin'] = (int)acotar((float)$e['durMin'], 300, 30000);
    if (isset($e['durMax'])) $c['durMax'] = (int)acotar((float)$e['durMax'], 300, 30000);
    if ($c['durMin'] > $c['durMax']) $c['durMin'] = $c['durMax'];
    if (isset($e['pruebaDuty'])) {
        $d = (float)$e['pruebaDuty'];
        $seg = (int)acotar((float)($e['pruebaSeg'] ?? 20), 5, 120);
        $c['pruebaDuty']  = $d < 0 ? -1.0 : acotar($d, 0.0, 1.0);
        $c['pruebaHasta'] = $d < 0 ? 0 : time() + $seg;
    }
    $c['rev'] = (int)$c['rev'] + 1;
    if (!escribir_json('config.json', $c)) responder_json(['error' => 'no_se_pudo_guardar'], 500);
}

$estado = leer_json('estado.json', ['visto' => 0]);
responder_json([
    'config' => leer_config(),
    'estado' => $estado,
    'ahora'  => time(),
]);
