<?php
declare(strict_types=1);

use Psr\Http\Message\ResponseInterface;
use Slim\Factory\AppFactory;
use Slim\Psr7\Factory\ServerRequestFactory;
use Slim\Psr7\Response;
use Slim\Routing\RouteContext;

// php http.php <共通の API 例から生成した PHP フォルダ>
$cases = json_decode(file_get_contents(__DIR__ . '/../fixtures/context/http.json'), true, flags: JSON_THROW_ON_ERROR);
$dir = realpath($argv[1]);
if (!$dir || !is_file("$dir/routes.php")) throw new RuntimeException('PHP の生成先を指定してください');
$vendor = __DIR__ . '/vendor';
// 利用者の依存と生成物だけをアプリから読めるようにする。
if (ini_set('open_basedir', $dir . PATH_SEPARATOR . $vendor) === false) throw new RuntimeException('読み取り範囲を設定できません');
require "$vendor/autoload.php";
$register = require "$dir/routes.php";
$app = AppFactory::create();
$trace = new ArrayObject();
final class Overlay implements MicroContracts\Hooks
{
    public function __construct(private ArrayObject $trace) {}

    public function session(string $sid): ?ResponseInterface
    {
        $this->trace[] = 'session';
        if ($sid === 'deny') return new Response(401);
        if ($sid === 'throw') throw new InvalidArgumentException('フック例外');
        if ($sid !== 'ok') throw new RuntimeException('session の引数が異なります');
        return null;
    }

    public function tenant(int|float $xTenant): ?ResponseInterface
    {
        $this->trace[] = 'tenant';
        if ($xTenant !== 2) throw new RuntimeException('tenant の引数が異なります');
        return null;
    }
}

final class Services implements MicroContracts\Services, MicroContracts\UserService, MicroContracts\ItemService
{
    public MicroContracts\UserService $user { get => $this; }
    public MicroContracts\ItemService $item { get => $this; }
    public array $received = [];

    public function __construct(private ArrayObject $trace) {}

    public function posts(string $id, int|float|null $limit): array
    {
        $this->trace[] = __FUNCTION__;
        $this->received = compact('id', 'limit');
        return [];
    }

    public function myTab(string $tab, string $sid): null
    {
        $this->trace[] = __FUNCTION__;
        return null;
    }

    public function activate(string $id, string $sid, mixed $body): null
    {
        $this->trace[] = __FUNCTION__;
        if (($body->title ?? null) !== 'ok') throw new RuntimeException('本文が異なります');
        if ($id === 'throw') throw new JsonException('本体例外');
        return null;
    }

    public function orgSettings(string $org): null
    {
        $this->trace[] = __FUNCTION__;
        return null;
    }

    public function adminPage(string $page, string $sid): null
    {
        $this->trace[] = __FUNCTION__;
        return null;
    }
}

$services = new Services($trace);
$register($app, $services, new Overlay($trace));

$app->add(static function ($request, $next) use (&$selected) {
    $selected = RouteContext::fromRequest($request)->getRoute()->getName();
    return $next->handle($request);
});
$app->addRoutingMiddleware();

// 同じ拒否用 cookie で、交差する経路の片側だけに認証が適用されることを確認する。
foreach (['/users/u1/posts' => 'posts', '/acme/settings' => 'orgSettings', '/admin/settings' => 'adminPage'] as $url => $op) {
    $protected = $op === 'adminPage';
    $cases[] = ['method' => 'GET', 'url' => $url, 'cookie' => ['sid' => 'deny'], 'operationId' => $op,
        'calls' => [$protected ? 'session' : $op], 'status' => $protected ? 401 : ($op === 'posts' ? 200 : 204)];
}
foreach ($cases as $i => $case) {
    $trace->exchangeArray([]);
    $selected = null;
    $request = (new ServerRequestFactory())->createServerRequest($case['method'], $case['url'])
        ->withCookieParams($case['cookie'] ?? []);
    foreach ($case['headers'] ?? [] as $name => $value) $request = $request->withHeader($name, $value);
    if (isset($case['body'])) {
        $request = $request->withHeader('Content-Type', 'application/json');
        $request->getBody()->write($case['body']);
    }
    $response = $app->handle($request);
    $actual = [$selected, $trace->getArrayCopy(), $response->getStatusCode()];
    if ($actual !== [$case['operationId'], $case['calls'], $case['status']]) {
        throw new RuntimeException("HTTP 例 $i が不一致 " . json_encode($actual));
    }
    if (isset($case['params']) && $services->received !== $case['params']) {
        throw new RuntimeException("HTTP 例 $i の引数が異なります");
    }
    if ($case['status'] === 200 && ((string) $response->getBody() !== '[]' || $response->getHeaderLine('Content-Type') !== 'application/json')) {
        throw new RuntimeException("HTTP 例 $i の JSON 応答が異なります");
    }
}
echo '生成先単体の Slim HTTP 試験 ' . count($cases) . " 件合格\n";

// 利用者の例外は入力違反の 400 に変換せず、その時点で処理を終える。
foreach ([
    ['throw', '1', '{', InvalidArgumentException::class, 'フック例外', ['session']],
    ['ok', 'throw', '{"title":"ok"}', JsonException::class, '本体例外', ['session', 'tenant', 'activate']],
] as [$sid, $id, $body, $exception, $message, $calls]) {
    $trace->exchangeArray([]);
    $request = (new ServerRequestFactory())->createServerRequest('POST', "/items/$id:activate")
        ->withCookieParams(['sid' => $sid])
        ->withHeader('x-tenant', '2')
        ->withHeader('Content-Type', 'application/json');
    $request->getBody()->write($body);
    try {
        $app->handle($request);
        throw new RuntimeException("$message が伝播しませんでした");
    } catch (InvalidArgumentException|JsonException $error) {
        if ($error::class !== $exception || $error->getMessage() !== $message || $trace->getArrayCopy() !== $calls) {
            throw new RuntimeException("$message の型、内容または呼び出し順が異なります", 0, $error);
        }
    }
}
echo "例外伝播試験 2 件合格\n";
