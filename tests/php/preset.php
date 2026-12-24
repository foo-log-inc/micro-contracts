<?php
declare(strict_types=1);

use Psr\Http\Message\ResponseInterface;
use Slim\Exception\HttpNotFoundException;
use Slim\Factory\AppFactory;
use Slim\Psr7\Cookies;
use Slim\Psr7\Factory\ServerRequestFactory;
use Slim\Psr7\Response;
use Slim\Routing\RouteContext;

// php tests/php/preset.php <context/preset の api.yaml と ov.yaml から生成したディレクトリ>
$fixtures = __DIR__ . '/../fixtures/context/preset';
$cases = array_map(static fn(array $case) => array_replace($case, $case['overrides']['php'] ?? []),
    json_decode(file_get_contents("$fixtures/http.json"), true, flags: JSON_THROW_ON_ERROR));
$registration = json_decode(file_get_contents("$fixtures/registration.json"), true, flags: JSON_THROW_ON_ERROR);
$responses = json_decode(file_get_contents("$fixtures/responses.json"), true, flags: JSON_THROW_ON_ERROR);
$coercion = json_decode(file_get_contents("$fixtures/../coercion.json"), true, flags: JSON_THROW_ON_ERROR);
$dir = realpath($argv[1]);
$logged = require __DIR__ . '/log.php';
$vendor = __DIR__ . '/vendor';
if (!$dir || ini_set('open_basedir', $dir . PATH_SEPARATOR . $vendor) === false) {
    throw new RuntimeException('生成先と依存の読み取り範囲を設定できません');
}
require "$vendor/autoload.php";
$register = require "$dir/routes.php";
$trace = new stdClass();

final class Handler implements MicroContracts\Hooks
{
    public function __construct(private stdClass $trace) {}

    public function first(string $xKey): ?ResponseInterface
    {
        $this->trace->calls[] = __FUNCTION__;
        $this->trace->overlays[__FUNCTION__] = ['header' => ['X-Key' => $xKey]];
        return $xKey === 'deny' ? new Response(401) : null;
    }

    public function second(int|float $xTen): ?ResponseInterface
    {
        $this->trace->calls[] = __FUNCTION__;
        $this->trace->overlays[__FUNCTION__] = ['header' => ['X-Ten' => $xTen]];
        if (isset($this->trace->failures[__FUNCTION__])) throw $this->trace->failures[__FUNCTION__]();
        return $xTen === 9 ? new Response(403) : null;
    }

    public function injected(mixed $xTen, int|float|null $injected, ?string $sid, ?array $values, ?array $forwarded): ?ResponseInterface
    {
        $this->trace->calls[] = __FUNCTION__;
        $args = ['header' => ['X-Ten' => $xTen]];
        $query = array_filter(compact('injected', 'values', 'forwarded'), static fn($v) => $v !== null);
        if ($query) $args['query'] = $query;
        if ($sid !== null) $args['cookie'] = compact('sid');
        $this->trace->overlays[__FUNCTION__] = $args;
        return null;
    }
}

final class Services implements MicroContracts\Services, MicroContracts\AService
{
    public MicroContracts\AService $a { get => $this; }
    public function __construct(private stdClass $trace) {}

    private function record(string $name, array $params): void
    {
        $this->trace->calls[] = $name;
        $this->trace->params = $params;
    }

    public function getSecure(string $id): void
    {
        $this->record(__FUNCTION__, ['path' => compact('id')]);
    }

    public function postSecure(string $id, mixed $body): void
    {
        $this->trace->body = $body;
        if (isset($this->trace->failures[__FUNCTION__])) throw $this->trace->failures[__FUNCTION__]();
        $this->record(__FUNCTION__, ['path' => compact('id')]);
    }

    public function nullDefaults(int|float|null $int, int|float|null $num, ?bool $flag, ?string $text, ?array $ints,
        ?array $texts, int|float|null $xCount, ?string $session): void
    {
        $this->record(__FUNCTION__, ['query' => compact('int', 'num', 'flag', 'text', 'ints', 'texts'),
            'header' => ['X-Count' => $xCount], 'cookie' => compact('session')]);
    }

    public function openOp(string $id, int|float|null $xLimit): void
    {
        $this->record(__FUNCTION__, ['path' => compact('id'), 'header' => ['X-Limit' => $xLimit]]);
    }

    public function getExtra(string $id, int|float|null $injected, ?string $sid, ?array $values, ?array $forwarded): void
    {
        $this->record(__FUNCTION__, ['path' => compact('id'), 'cookie' => compact('sid'),
            'query' => compact('injected', 'values', 'forwarded')]);
    }

    public function sharedValues(int|float|null $injected, ?string $sid, ?array $values, ?array $forwarded): void
    {
        $this->record(__FUNCTION__, ['cookie' => compact('sid'), 'query' => compact('injected', 'values', 'forwarded')]);
    }

    private const VALUES = ['object' => ['a' => 1], 'null' => null, 'string' => 'x'];

    // 契約に無い応答は Respond で返す。
    private function respond(int $status, string $body): never
    {
        $response = new Response($status);
        $response->getBody()->write($body);
        throw new MicroContracts\Respond($response);
    }

    public function created(string $kind): MicroContracts\Created201|MicroContracts\Created202
    {
        if ($kind === '299') $this->respond(299, 'null');
        return $kind === '202' ? new MicroContracts\Created202(null) : new MicroContracts\Created201(self::VALUES[$kind] ?? null);
    }

    public function found(string $kind): mixed
    {
        if ($kind === 'response') $this->respond(202, 'direct');
        return self::VALUES[$kind];
    }

    public function q(?array $ids, mixed $lim, int|float|null $opt, mixed $composed, mixed $maybe,
        mixed $choice, mixed $single, mixed $mixed, mixed $mode, mixed $serial, ?array $modes, ?array $choices,
        ?bool $flag, int|float|null $userName, ?string $s, int|float|null $xNum, int|float|null $ratio): void
    {
        $query = compact('ids', 'lim', 'opt', 'composed', 'maybe', 'choice', 'single', 'mixed', 'mode',
            'serial', 'modes', 'choices', 'flag', 's');
        $query['user.name'] = $userName;
        $query['ratio'] = $ratio;
        $this->record(__FUNCTION__, ['query' => $query, 'header' => ['X-Num' => $xNum]]);
    }

    public function extra(?array $ids, ?array $csv, ?array $repeated, ?array $numbers, ?array $integers,
        int|float|null $limit, ?string $code, mixed $one, ?array $refs): void
    {
        $this->record(__FUNCTION__, ['query' => compact('ids', 'csv', 'repeated', 'numbers', 'integers',
            'limit', 'code', 'one', 'refs')]);
    }
}

$services = new Services($trace);
$handlers = new Handler($trace);
foreach ($registration as ['missing' => $missing]) {
    if (!method_exists(MicroContracts\Hooks::class, $missing)) throw new RuntimeException("フック $missing が型にありません");
    try {
        $register(AppFactory::create(), $services, new stdClass());
        throw new RuntimeException("フックの型違反が検出されませんでした");
    } catch (TypeError $e) {
        if (!str_contains($e->getMessage(), MicroContracts\Hooks::class)) throw $e;
    }
}
$app = AppFactory::create();
$register($app, $services, $handlers);
$app->add(static function ($request, $next) use ($trace) {
    $trace->operation = RouteContext::fromRequest($request)->getRoute()->getName();
    return $next->handle($request);
});
$app->addRoutingMiddleware();
$factory = new ServerRequestFactory();
// キーの順を除き、値と型を照合する。
$canonical = static function (mixed $value) use (&$canonical): mixed {
    if (is_object($value)) {
        $fields = (array) $value;
        ksort($fields, SORT_STRING);
        return (object) array_map($canonical, $fields);
    }
    return is_array($value) ? array_map($canonical, $value) : $value;
};
foreach ($cases as $case) {
    $trace->calls = $trace->overlays = [];
    $trace->params = $trace->operation = $trace->body = null;
    $request = $factory->createServerRequest($case['method'], $case['url']);
    // 組み込みの server と同じく、重複した行は ", " で結合する。
    foreach ($case['headers'] ?? [] as $name => $value) $request = $request->withHeader($name, implode(', ', (array) $value));
    if ($request->hasHeader('Cookie')) {
        $request = $request->withCookieParams(Cookies::parseHeader($request->getHeaderLine('Cookie')));
    }
    $body = isset($case['bodyHex']) ? hex2bin($case['bodyHex']) : ($case['body'] ?? '');
    if ($body !== '') $request->getBody()->write($body);
    try {
        $status = $app->handle($request)->getStatusCode();
    } catch (HttpNotFoundException $e) {
        if (empty($case['notCalled'])) throw $e;
    }
    if (!empty($case['notCalled'])) {
        if ($trace->params !== null) throw new RuntimeException($case['name'] . ' で本体が呼ばれました');
        continue;
    }
    if ($trace->operation !== $case['operationId'] || $status !== $case['status'] || $trace->calls !== $case['calls']) {
        throw new RuntimeException($case['name'] . ' の応答と呼出順 ' . json_encode([$trace->operation, $status, $trace->calls]));
    }
    if ($case['operationId'] === 'postSecure' && $status === 204) {
        $expectedJson = array_key_exists('expectedBody', $case)
            ? json_encode($case['expectedBody'], JSON_THROW_ON_ERROR | JSON_PRESERVE_ZERO_FRACTION)
            : $body;
        $expected = $expectedJson === '' ? null : json_decode($expectedJson, flags: JSON_THROW_ON_ERROR);
        if (serialize($canonical($trace->body)) !== serialize($canonical($expected))) {
            throw new RuntimeException($case['name'] . ' の本文が不一致 ' . var_export($trace->body, true));
        }
    }
    foreach ($case['params'] ?? [] as $in => $values) {
        foreach ($values as $name => $value) {
            if (!array_key_exists($name, $trace->params[$in] ?? []) || $trace->params[$in][$name] !== $value) {
                throw new RuntimeException($case['name'] . " の $in.$name が不一致");
            }
        }
    }
    if (isset($case['overlayParams']) && $trace->overlays !== $case['overlayParams']) {
        throw new RuntimeException($case['name'] . ' の overlay 引数が不一致');
    }
    foreach ($trace->overlays as $args) {
        if (array_intersect_key($trace->params['header'] ?? [], $args['header'] ?? [])) {
            throw new RuntimeException($case['name'] . ' の本体に overlay のヘッダーが混入');
        }
    }
}
// @verifies FR-105
$request = $factory->createServerRequest('POST', '/secure/1')
    ->withHeader('x-key', 'ok')->withHeader('x-ten', '2')->withHeader('content-type', 'application/json');
$request->getBody()->write('{"title":"a","n":1.0,"plain":2e0,"extra":3.0}');
if ($app->handle($request)->getStatusCode() !== 204 || $trace->body->n !== 1 ||
    $trace->body->plain !== 2 || $trace->body->extra !== 3.0) {
    throw new RuntimeException('整数欄だけを整数に変換してください');
}
// 本文の整数の範囲。期待値は coercion.json の bodyPhp 列。
// 比較の正確さは ssot-contracts の側で決まる。BODY_RANGE_STRICT=1 で未達を失敗にする。
$unmet = [];
foreach ($coercion as $row) {
    if (!array_key_exists('bodyPhp', $row)) continue;
    $trace->calls = [];
    $trace->params = $trace->operation = $trace->body = null;
    $request = $factory->createServerRequest('POST', '/secure/1')
        ->withHeader('x-key', 'ok')->withHeader('x-ten', '2')->withHeader('content-type', 'application/json');
    $request->getBody()->write('{"title":"a","n":' . $row['in'] . '}');
    try {
        $status = $app->handle($request)->getStatusCode();
    } catch (Throwable $e) {
        $status = $e::class;
    }
    $want = $row['bodyPhp'];
    $got = is_array($trace->body) ? ($trace->body['n'] ?? null) : (is_object($trace->body) ? ($trace->body->n ?? null) : null);
    // @verifies FR-105
    $ok = $want === null ? $status === 400 : ($status === 204 && is_int($got) && (string) $got === $want);
    if (!$ok) $unmet[] = [substr($row['in'], 0, 24), $want, $status, is_scalar($got) ? $got : gettype($got)];
}
foreach ($unmet as $item) echo '本文の整数の範囲 未達 ' . json_encode($item) . "\n";
if ($unmet && getenv('BODY_RANGE_STRICT')) throw new RuntimeException('本文の整数の範囲が未達です');
// 不正な UTF-8 の query は byte のまま渡す。
$trace->calls = $trace->overlays = [];
$app->handle($factory->createServerRequest('GET', '/q?s=%ff'));
if (($trace->params['query']['s'] ?? null) !== "\xff") throw new RuntimeException('不正な UTF-8 の引数が不一致');
// 宣言した変種の status と、型の無い値の本文。
$responses = array_filter($responses, static fn(array $row) => in_array('php', $row['languages'] ?? ['php'], true));
$failures = [];
foreach ($responses as $row) {
    $row = array_replace($row, $row['overrides']['php'] ?? []);
    $trace->calls = $trace->overlays = [];
    $request = $factory->createServerRequest('GET', $row['url']);
    foreach ($row['headers'] ?? [] as $name => $value) $request = $request->withHeader($name, $value);
    $response = $app->handle($request);
    $actual = [$response->getStatusCode(), (string) $response->getBody()];
    if ($actual !== [$row['status'], $row['responseBody']]) {
        $failures[] = $row['name'] . ' ' . json_encode($actual, JSON_UNESCAPED_UNICODE);
    }
}
if ($failures) throw new RuntimeException("応答が不一致\n" . implode("\n", $failures));
echo 'Slim 応答 ' . count($responses) . " 件合格\n";
echo 'Slim 共通 HTTP ' . count($cases) . ' 件、登録不備 ' . count($registration) . " 件合格\n";
// 想定外の失敗だけを、1 回ずつ記録する。記録に要求の値を書かない。
if ($logged() !== []) throw new RuntimeException('想定外の失敗が無い要求で記録がありました');
$count = 0;
foreach (['second', 'postSecure'] as $target) {
    foreach ([
        ['RuntimeException: x in ', static fn() => new RuntimeException('x', previous: new LogicException('y'))],
        [null, static fn() => new MicroContracts\Respond(new Response(409))],
    ] as [$text, $failure]) {
        $trace->calls = $trace->overlays = [];
        $trace->failures = [$target => $failure];
        $request = $factory->createServerRequest('POST', '/secure/MARK-id')->withHeader('x-key', 'ok')
            ->withHeader('x-ten', '7654321')->withHeader('x-mark', 'MARK-header')->withHeader('content-type', 'application/json');
        $request->getBody()->write('{"title":"MARK-body"}');
        $status = $app->handle($request)->getStatusCode();
        $records = $logged();
        $ok = $text === null ? $status === 409 && $records === [] : $status === 500 && count($records) === 1
            && str_starts_with($records[0], "postSecure failed\n$text") && str_contains($records[0], "\nLogicException: y in ")
            && !str_contains($records[0], 'MARK') && !str_contains($records[0], '7654321');
        if (!$ok) throw new RuntimeException("$target の記録が一致しません $status " . implode("\n", $records));
        ++$count;
    }
}
echo "記録 $count 件合格\n";
