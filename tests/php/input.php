<?php
declare(strict_types=1);

use MicroContracts\Http;
use Slim\Psr7\Factory\ServerRequestFactory;

// php input.php <共通の Input.php>
require __DIR__ . '/vendor/autoload.php';
require $argv[1];
require __DIR__ . '/../../leaves/php/Http.php';

$cases = [];
foreach (['coercion.json', 'integer-boundary.json'] as $file) {
    $cases = array_merge($cases, json_decode(file_get_contents(__DIR__ . '/../fixtures/context/' . $file), true, flags: JSON_THROW_ON_ERROR));
}
$request = (new ServerRequestFactory())->createServerRequest('GET', '/');
$count = 0;
foreach ($cases as $i => $case) {
    if ($case['referenceOnly'] ?? false) continue;
    $schema = $case['schema'];
    $params = [];
    $cookies = array_key_exists('in', $case) ? ['value' => $case['in']] : [];
    Http::bind($params, $request->withCookieParams($cookies), 'cookie', 'value',
        $schema['type'], $schema['items']['type'] ?? '', array_key_exists('default', $schema), $schema['default'] ?? null, false, true);
    // 拒否対象も変換は行われる。型の合否は共通試験が検証し、ここでは後段に渡す値を照合する。
    $expected = ($case['error'] ?? false)
        ? MicroContracts\Input::coerce($schema['type'], '', true, $case['in'], false, null)
        : $case['out'];
    if (json_encode($params, JSON_THROW_ON_ERROR) !== json_encode(['cookie' => ['value' => $expected]], JSON_THROW_ON_ERROR)) {
        throw new RuntimeException("変換例 $i が不一致 " . var_export($params, true));
    }
    ++$count;
}
$params = [];
Http::bind($params, $request, "query", "absent", "integer", "", false, null, false, true);
if ($params !== []) throw new RuntimeException("既定値のない省略引数が追加されました");
echo "入力変換 $count 件合格、TS 参照のみ " . (count($cases) - $count) . " 件\n";
