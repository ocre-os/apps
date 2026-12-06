<?php
// Catálogo automático de la biblioteca de apps.
//
// Recorre las carpetas de primer nivel y toma las que tienen un archivo
// «app.json» (la ficha de la app: nombre, descripción, sección, icono,
// estado, enlace…). Cualquier carpeta nueva con su app.json aparece sola en
// el portal, sin tocar index.html. El formato está en README.md.

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');

$raiz = __DIR__;
$texto = fn($v, int $max = 300): string => mb_substr(trim(is_string($v) ? $v : ''), 0, $max);
$lista = fn($v, int $n = 4): array => is_array($v)
    ? array_values(array_slice(array_filter(array_map(fn($x) => mb_substr(trim((string)$x), 0, 60), $v), 'strlen'), 0, $n))
    : [];

// Secciones (orden y títulos). Las apps con una sección desconocida van a «otras».
$secciones = json_decode((string)@file_get_contents("$raiz/secciones.json"), true);
if (!is_array($secciones)) $secciones = [];

$apps = [];
foreach (glob("$raiz/*/app.json") ?: [] as $archivo) {
    $carpeta = basename(dirname($archivo));
    if ($carpeta[0] === '.' || !preg_match('/^[a-z0-9][a-z0-9._-]*$/i', $carpeta)) continue;
    $d = json_decode((string)@file_get_contents($archivo), true);
    if (!is_array($d) || !empty($d['oculta']) || $texto($d['nombre'] ?? '') === '') continue;

    // Enlace: relativo a la carpeta de la app; nunca a otro sitio ni con «..».
    $href = $texto($d['accion']['href'] ?? './', 200);
    if (preg_match('#^[a-z][a-z0-9+.-]*:|^//|\.\.#i', $href)) $href = './';
    $href = ltrim($href, '/');
    $estadoTipo = in_array($d['estado']['tipo'] ?? '', ['available', 'review', 'pending'], true) ? $d['estado']['tipo'] : 'available';

    $apps[] = [
        'carpeta'     => $carpeta,
        'nombre'      => $texto($d['nombre'], 80),
        'descripcion' => $texto($d['descripcion'] ?? '', 300),
        'seccion'     => $texto($d['seccion'] ?? 'otras', 40),
        'orden'       => (int)($d['orden'] ?? 100),
        'icono'       => $texto($d['icono'] ?? 'app', 30),
        'version'     => $texto($d['version'] ?? '', 40),
        'etiquetas'   => $lista($d['etiquetas'] ?? []),
        'destacada'   => !empty($d['destacada']),
        'estado'      => ['tipo' => $estadoTipo, 'texto' => $texto($d['estado']['texto'] ?? '', 40)],
        'accion'      => [
            'texto'    => $texto($d['accion']['texto'] ?? 'Abrir', 30),
            'href'     => $estadoTipo === 'pending' ? '' : "$carpeta/" . ($href === './' ? '' : $href),
            'descarga' => !empty($d['accion']['descarga']),
        ],
    ];
}

usort($apps, fn($a, $b) => [$a['orden'], $a['nombre']] <=> [$b['orden'], $b['nombre']]);
echo json_encode(['secciones' => $secciones, 'apps' => $apps], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
