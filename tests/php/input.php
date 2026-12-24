<?php
declare(strict_types=1);

use MicroContracts\Input;

// php input.php <共通の Input.php>
require $argv[1];

$cases = [];
foreach (['coercion.json', 'integer-boundary.json'] as $file) {
    $cases = array_merge($cases, json_decode(file_get_contents(__DIR__ . '/../fixtures/context/' . $file), true, flags: JSON_THROW_ON_ERROR));
}
$count = 0;
foreach ($cases as $i => $case) {
    if ($case['referenceOnly'] ?? false) continue;
    $schema = $case['schema'];
    $actual = Input::coerce($schema['type'], $schema['items']['type'] ?? '', array_key_exists('in', $case), $case['in'] ?? null,
        array_key_exists('default', $schema), $schema['default'] ?? null);
    // 拒否対象も変換は行われる。型の合否は共通試験が検証し、ここでは後段に渡す値を照合する。
    $expected = ($case['error'] ?? false)
        ? Input::coerce($schema['type'], '', true, $case['in'], false, null)
        : $case['out'];
    if (json_encode($actual, JSON_THROW_ON_ERROR) !== json_encode($expected, JSON_THROW_ON_ERROR)) {
        throw new RuntimeException("変換例 $i が不一致 " . var_export($actual, true));
    }
    ++$count;
}
// 変換の失敗の扱い。PCRE の上限と i64 の範囲だけを「変換できない」（値は元のまま）として扱い、ほかの失敗は外へ出す。
$unconvertible = new ReflectionMethod(Input::class, 'unconvertible');
foreach (['REGEX_LIMIT' => true, 'INT_OVERFLOW' => true, 'TYPE_MISMATCH' => false] as $code => $expected) {
    if ($unconvertible->invoke(null, new BehaviorContractsNative\BehaviorError($code, 'x')) !== $expected) {
        throw new RuntimeException("失敗の扱いが不一致 $code");
    }
}
$limit = ini_get('pcre.backtrack_limit');
ini_set('pcre.backtrack_limit', '1');
try {
    $kept = [Input::coerceNumber('12345x'), Input::coerce('integer', '', true, '12345x', false, null)];
} finally {
    ini_set('pcre.backtrack_limit', $limit);
}
if ($kept !== ['12345x', '12345x']) throw new RuntimeException("PCRE の上限で値が元のまま返りません");
echo "入力変換 $count 件合格、TS 参照のみ " . (count($cases) - $count) . " 件\n";
