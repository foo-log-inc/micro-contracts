<?php
declare(strict_types=1);

use MicroContracts\Http;
use Slim\Psr7\Factory\ServerRequestFactory;

// php input.php <共通の Input.php>
require __DIR__ . '/vendor/autoload.php';
require $argv[1];
require __DIR__ . '/../../leaves/php/Http.php';

$cases = json_decode(file_get_contents(__DIR__ . '/../fixtures/context/coercion.json'), true, flags: JSON_THROW_ON_ERROR);
$request = (new ServerRequestFactory())->createServerRequest('GET', '/');
$count = 0;
foreach ($cases as $i => $case) {
    if ($case['referenceOnly'] ?? false) continue;
    $schema = $case['schema'];
    $params = [];
    $query = array_key_exists('in', $case) ? ['value' => $case['in']] : [];
    Http::bind($params, $request->withQueryParams($query), 'query', 'value',
        $schema['type'], $schema['items']['type'] ?? '', array_key_exists('default', $schema), $schema['default'] ?? null);
    $actual = $params['query']['value'];
    // 不正な値は変換で受理せず、後段の静的検査へ元の値を渡す。
    $expected = ($case['error'] ?? false) ? $case['in'] : $case['out'];
    if ($actual !== $expected && !(is_int($expected) && $schema['type'] === 'number' && is_float($actual) && $actual === (float) $expected)) {
        throw new RuntimeException("変換例 $i が不一致 " . var_export($actual, true));
    }
    ++$count;
}
echo "入力変換 $count 件合格、TS 参照のみ " . (count($cases) - $count) . " 件\n";
