<?php
declare(strict_types=1);

use MicroContracts\{AService, GetUser200, GetUser404, Range200, Range2XX, RangeDefault, Raw200, Raw406, Respond};
use Psr\Http\Message\ResponseInterface;
use Slim\Factory\AppFactory;
use Slim\Psr7\Factory\ServerRequestFactory;
use Slim\Psr7\Response;

// Service の返り値への応答。
// php tests/php/responses.php <tests/fixtures/responses/api.yaml と ov.yaml から php preset で生成したディレクトリ>
// 要求と期待は同じフォルダの cases.json で、TypeScript・Go・Rust・Python の試験と同じ物を使う。
require __DIR__ . '/vendor/autoload.php';
$register = require realpath($argv[1]) . '/routes.php';
$logged = require __DIR__ . '/log.php';
$diagnostics = [];
set_error_handler(static function (int $level, string $message) use (&$diagnostics): bool {
    $diagnostics[] = $message;
    return true;
});

// 操作ごとの処理を $run から差し替える。
final class Operations implements MicroContracts\Services, MicroContracts\Hooks, AService
{
    public AService $a { get => $this; }
    /** @param array<string, Closure> $run */
    public function __construct(private array $run) {}
    public function user(object $body): object { return $this->run['user']($body); }
    public function getUser(int|float $id): GetUser200|GetUser404 { return $this->run['getUser']($id); }
    public function users(array $body): array { return $this->run['users']($body); }
    public function empty_(): void {}
    public function none(): void {}
    public function nullable(): object|null { return $this->run['nullable'](); }
    public function text(): string { return $this->run['text'](); }
    public function nan(): object { return $this->run['nan'](); }
    public function raw(): Raw200|Raw406 { return $this->run['raw'](); }
    public function respond(): object { return $this->run['respond'](); }
    public function error(): object { return $this->run['error'](); }
    public function range(int|float $s): Range200|Range2XX|RangeDefault { return $this->run['range']($s); }
    public function shapes(object $body): object { return $this->run['shapes']($body); }
    public function nulls(object $body): object { return $this->run['nulls']($body); }
    public function input(int|float $n): void {}
    public function hooked(): object { return (object) ['code' => 'h']; }
    public function names(object $body): object { return $this->run['names']($body); }
    public function extras(object $body): object { return $this->run['extras']($body); }
    public function internalNames(object $body): object { return $this->run['internalNames']($body); }
    public function arrays(object $body): object { return $this->run['arrays']($body); }
    public function fail(): ?ResponseInterface { throw new RuntimeException('hook'); }
}

function response(int $status, string $body, array $headers = []): Response
{
    $response = new Response($status);
    foreach ($headers as $name => $value) $response = $response->withHeader($name, $value);
    $response->getBody()->write($body);
    return $response;
}

$echo = static fn(mixed $body) => $body;
$user = (object) ['id' => 1, 'name' => 'a', 'nickname' => null, 'createdAt' => '2026-01-01T00:00:00Z'];
$code = static fn(string $value) => (object) ['code' => $value];
$run = [
    'user' => $echo, 'users' => $echo, 'shapes' => $echo, 'nulls' => $echo, 'names' => $echo, 'extras' => $echo,
    'internalNames' => $echo, 'arrays' => $echo,
    'getUser' => static fn($id) => $id === 1 ? new GetUser200($user) : new GetUser404($code('not_found')),
    'nullable' => static fn() => null,
    'text' => static fn() => 's',
    'nan' => static fn() => (object) ['x' => NAN],
    'raw' => static fn() => new Raw406(response(299, '<p>x</p>', ['Content-Type' => 'text/plain'])),
    'respond' => static fn() => throw new Respond(response(201, '', ['Location' => '/x'])),
    'error' => static fn() => throw new RuntimeException('x'),
    'range' => static fn($s) => match (true) {
        $s === 200 => new Range200(),
        $s >= 200 && $s < 300 => new Range2XX($s, $code('r')),
        default => new RangeDefault($s, $code('d')),
    },
];
$send = static function (array $run, string $method, string $url, ?string $body = null) use ($register) {
    $app = AppFactory::create();
    $operations = new Operations($run);
    $register($app, $operations, $operations);
    $app->addRoutingMiddleware();
    $request = (new ServerRequestFactory())->createServerRequest($method, $url)->withHeader('X-Mark', 'MARK-header');
    if ($body !== null) {
        $request = $request->withHeader('Content-Type', 'application/json');
        $request->getBody()->write($body);
    }
    return $app->handle($request);
};
$type = static fn($response) => $response->hasHeader('Content-Type') ? $response->getHeaderLine('Content-Type') : null;
$expect = static function (string $name, mixed $actual, mixed $expected): void {
    if ($actual !== $expected) {
        throw new RuntimeException("$name が一致しません " . var_export($actual, true) . ' / ' . var_export($expected, true));
    }
};

// @verifies FR-104, FR-106, FR-107, FR-124
$cases = json_decode(file_get_contents(__DIR__ . '/../fixtures/responses/cases.json'), true, flags: JSON_THROW_ON_ERROR);
$cases = array_filter($cases, static fn(array $case) => !in_array('php', $case['except'] ?? [], true));
foreach ($cases as $case) {
    $response = $send($run, $case['method'], $case['url'], $case['body'] ?? null);
    $body = (string) $response->getBody();
    $expect($case['id'] . ' の status', $response->getStatusCode(), $case['status']);
    $records = $logged();
    $expect($case['id'] . ' の記録', count($records), $case['status'] === 500 ? 1 : 0);
    if ($case['id'] === 'error') $expect('記録の頭', str_starts_with($records[0], "error failed\nRuntimeException: x in "), true);
    if (!isset($case['response'])) continue;
    if ($case['decimal'] ?? false) {
        $expect($case['id'] . ' の本文', json_decode($body, true, flags: JSON_THROW_ON_ERROR), json_decode($case['response'], true));
    } else {
        $expect($case['id'] . ' の本文', $body, $case['response']);
    }
    $expect($case['id'] . ' の Content-Type', $type($response), $case['type']);
    if (isset($case['location'])) $expect($case['id'] . ' の Location', $response->getHeaderLine('Location'), $case['location']);
}
echo '応答 ' . count($cases) . " 件合格\n";

// JSON の字のまま書く文字。
$response = $send([...$run, 'text' => static fn() => "\u{2028}\u{2029}/<é"], 'GET', '/text');
$expect('text の本文', (string) $response->getBody(), "\"\u{2028}\u{2029}/<é\"");

// 宣言に無い型の値を返す実装。
$undeclared = [
    'getUser' => ['/user/1', [$user, null, static fn() => new Raw200($code('x')), response(200, 'x'),
        static fn() => new GetUser200((object) ['id' => 1]), static fn() => new GetUser404($user), static fn() => new GetUser200([])]],
    'nullable' => ['/nullable', ['x', 1, [], new stdClass(), (object) ['other' => 1]]],
    'nan' => ['/nan', [null, [], new stdClass(), (object) ['x' => INF]]],
    'text' => ['/text', [1, null, ['x'], response(200, 'x')]],
    'raw' => ['/raw', [static fn() => new Raw406('x'), static fn() => new Raw200(response(200, 'x')), response(200, 'x')]],
    'respond' => ['/respond', [null, 'x', [], (object) ['other' => 'x']]],
    'range' => ['/range?s=1', [static fn() => new Range2XX('250', $code('x')), static fn() => new RangeDefault(404, new stdClass())]],
];
$count = 0;
foreach ($undeclared as $name => [$url, $values]) {
    foreach ($values as $i => $value) {
        $returns = $value instanceof Closure ? $value : static fn() => $value;
        $response = $send([...$run, $name => $returns], 'GET', $url);
        $expect("$name の $i 件目", [$response->getStatusCode(), $type($response), (string) $response->getBody()], [500, null, '']);
        $records = $logged();
        $expect("$name の $i 件目の記録", [count($records), str_starts_with($records[0] ?? '', "$name failed\n")], [1, true]);
        ++$count;
    }
}
echo "宣言に無い型の値 $count 件合格\n";

// 記録に、要求の値を書かない。
$fails = static fn(mixed $value) => throw new RuntimeException('x', previous: new LogicException('y'));
$count = 0;
foreach ([
    ['POST', '/user', json_encode(['name' => 'MARK-body'] + (array) $user), 'user', $fails, "\nLogicException: y in "],
    ['GET', '/user/7654321', null, 'getUser', $fails, "\nLogicException: y in "],
    ['POST', '/user', json_encode(['name' => 'MARK-body'] + (array) $user), 'user', static fn($body) => $body->name, "\nTypeError: "],
    ['GET', '/user/7654321', null, 'getUser', static fn($id) => $id, "\nTypeError: "],
] as [$method, $url, $body, $name, $returns, $text]) {
    $status = $send([...$run, $name => $returns], $method, $url, $body)->getStatusCode();
    $records = $logged();
    $expect("$name の記録", [$status, count($records)], [500, 1]);
    $expect("$name の記録の字", [str_starts_with($records[0], "$name failed\n"), str_contains($records[0], $text),
        str_contains($records[0], 'MARK'), str_contains($records[0], '7654321')], [true, true, false, false]);
    ++$count;
}
echo "記録 $count 件合格\n";
$expect('PHP の警告', $diagnostics, []);
