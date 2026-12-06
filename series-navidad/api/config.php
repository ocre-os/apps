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
    if (isset($e['min']))    $c['min']    = acotar((float)$e['min'], 0.0007, 0.30);   // umbral mínimo 0.07 %
    if (isset($e['max']))    $c['max']    = acotar((float)$e['max'], 0.05, 1.0);
    if ($c['min'] > $c['max']) $c['min'] = $c['max'];
    if (isset($e['gamma']))  $c['gamma']  = acotar((float)$e['gamma'], 1.0, 4.0);
    if (isset($e['efecto']))    $c['efecto']    = (int)acotar((float)$e['efecto'], 0, 5);
    if (array_key_exists('irregular', $e)) $c['irregular'] = (bool)$e['irregular'];
    if (isset($e['periodo']))   $c['periodo']   = (int)acotar((float)$e['periodo'], 600, 12000);
    if (isset($e['pruebaDuty'])) {
        $d = (float)$e['pruebaDuty'];
        $seg = (int)acotar((float)($e['pruebaSeg'] ?? 20), 5, 120);
        $c['pruebaDuty']  = $d < 0 ? -1.0 : acotar($d, 0.0, 1.0);
        $c['pruebaHasta'] = $d < 0 ? 0 : time() + $seg;
    }
    // Órdenes a la placa (se ejecutan una sola vez; caducan en 60 s)
    // El micrófono se retiró (diciembre 2026): la sincronía y el medidor quedan apagados.
    $c['sincro'] = false;
    $c['medirHasta'] = 0;
    if (isset($e['tono']))      $c['tono']      = (int)acotar((float)$e['tono'], -12, 12);
    if (isset($e['volumen']))   $c['volumen']   = (int)acotar((float)$e['volumen'], 0, 100);
    if (array_key_exists('secuencia', $e)) $c['secuencia'] = (bool)$e['secuencia'];
    if (isset($e['graves']))    $c['graves']    = (int)acotar((float)$e['graves'], -12, 12);
    if (isset($e['agudos']))    $c['agudos']    = (int)acotar((float)$e['agudos'], -12, 12);
    if (isset($e['lista']) && is_string($e['lista'])) $c['lista'] = substr(preg_replace('/[^01]/', '', $e['lista']), 0, 16);
    $ordenes = array_merge(['reiniciar', 'actualizar', 'parar', 'secuencia'], array_map(fn($i) => "tocar$i", range(0, 14)));
    if (in_array($e['orden'] ?? '', $ordenes, true) || preg_match('/^(mp3|midi)[a-f0-9]{24}$/', (string)($e['orden'] ?? ''))) {
        $c['orden'] = ['id' => (int)($c['orden']['id'] ?? 0) + 1, 'tipo' => $e['orden'], 'cuando' => time()];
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
