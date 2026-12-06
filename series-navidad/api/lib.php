<?php
// Biblioteca común del panel de las series navideñas.
// Los datos viven FUERA de public_html para que nunca se sirvan ni los borre el despliegue.

declare(strict_types=1);

// Preferido: fuera de public_html. Si el hosting no lo permite (open_basedir), se usa
// una carpeta junto a la app protegida con "Require all denied".
define('DIR_DATOS', (function (): string {
    $prueba = getenv('SERIES_DATOS');           // solo para pruebas locales
    if ($prueba) { @mkdir($prueba, 0700, true); return $prueba; }
    $fuera = '/home/ocre/datos/series-navidad';
    if (@is_dir($fuera) || @mkdir($fuera, 0700, true)) return $fuera;
    $dentro = dirname(__DIR__) . '/datos';
    if (!is_dir($dentro)) {
        @mkdir($dentro, 0700, true);
        @file_put_contents($dentro . '/.htaccess', "Require all denied\n");
    }
    return $dentro;
})());

const CONFIG_INICIAL = [
    'rev'       => 1,
    'encendido' => true,
    'canales'   => [true, true, true],
    'min'       => 0.02,   // piso (fracción del ciclo de trabajo)
    'max'       => 0.60,   // tope
    'gamma'     => 2.4,
    'efecto'    => 0,      // 0 respiración, 1 ola, 2 vela, 3 destellos, 4 latido, 5 fijo
    'irregular' => true,   // tiempos irregulares de la tabla
    'periodo'   => 3500,   // ms de cada subida o bajada (velocidad)
    'volumen'   => 60,     // 0..100, bocina
    'graves'    => 0,      // dB -12..+12 (MP3)
    'agudos'    => 0,      // dB -12..+12 (MP3)
    'secuencia' => false,  // panel: modo «En secuencia»
    'lista'     => '111111111111111', // canciones elegidas para la secuencia (1 = sí)
    'tono'      => 0,      // semitonos -12..+12 para las canciones
    'sincro'    => false,  // el efecto sigue la música del micrófono
    'sens'      => 60,     // sensibilidad del micrófono 0..100
    'medirHasta'=> 0,      // epoch: hasta cuándo la placa reporta el nivel seguido
    'pruebaDuty'  => -1.0, // < 0 = sin prueba
    'pruebaHasta' => 0,    // epoch
    'orden'     => null,   // ['id', 'tipo' => reiniciar|actualizar, 'cuando']
];

function asegurar_dir(): void {
    if (!is_dir(DIR_DATOS)) {
        @mkdir(DIR_DATOS, 0700, true);
    }
}

function leer_json(string $archivo, array $porDefecto): array {
    $ruta = DIR_DATOS . '/' . $archivo;
    if (!is_file($ruta)) return $porDefecto;
    $txt = @file_get_contents($ruta);
    $dato = json_decode((string)$txt, true);
    return is_array($dato) ? array_merge($porDefecto, $dato) : $porDefecto;
}

function escribir_json(string $archivo, array $dato): bool {
    asegurar_dir();
    $ruta = DIR_DATOS . '/' . $archivo;
    $tmp  = $ruta . '.tmp' . getmypid();
    if (@file_put_contents($tmp, json_encode($dato, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX) === false) return false;
    return @rename($tmp, $ruta);
}

function leer_config(): array { return leer_json('config.json', CONFIG_INICIAL); }

function acotar(float $v, float $min, float $max): float { return max($min, min($max, $v)); }

function responder_json(array $dato, int $codigo = 200): void {
    http_response_code($codigo);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($dato, JSON_UNESCAPED_UNICODE);
    exit;
}

function iniciar_sesion(): void {
    session_name('seriesnav');
    session_set_cookie_params([
        'lifetime' => 30 * 24 * 3600,
        'path'     => '/series-navidad/',
        'secure'   => true,
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
    ini_set('session.gc_maxlifetime', (string)(30 * 24 * 3600));
    session_start();
}

function exigir_sesion(): void {
    iniciar_sesion();
    if (empty($_SESSION['ok'])) responder_json(['error' => 'sin_sesion'], 401);
}
