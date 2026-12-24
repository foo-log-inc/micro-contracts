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
$logged = require __DIR__ . '/log.php';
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
        if ($sid === 'throw') throw new InvalidArgumentException('x');
        if ($sid === 'respond') throw new MicroContracts\Respond(new Response(409));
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

    public function posts(string $id, int|float $limit): array
    {
        $this->trace[] = __FUNCTION__;
        $this->received = compact('id', 'limit');
        return [];
    }

    public function myTab(string $tab, string $sid): MicroContracts\MyTab204
    {
        $this->trace[] = __FUNCTION__;
        return new MicroContracts\MyTab204();
    }

    public function activate(string $id, string $sid, object $body): MicroContracts\Activate204
    {
        $this->trace[] = __FUNCTION__;
        if (($body->title ?? null) !== 'ok') throw new RuntimeException('本文が異なります');
        if ($id === 'throw') throw new JsonException('x');
        if ($id === 'http') throw new Slim\Exception\HttpNotFoundException((new ServerRequestFactory())->createServerRequest('GET', '/'), 'x');
        if ($id === 'respond') throw new MicroContracts\Respond(new Response(409));
        return new MicroContracts\Activate204();
    }

    public function orgSettings(string $org): void
    {
        $this->trace[] = __FUNCTION__;
    }

    public function adminPage(string $page, string $sid): MicroContracts\AdminPage204
    {
        $this->trace[] = __FUNCTION__;
        return new MicroContracts\AdminPage204();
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
    if ($case['status'] === 200 && ((string) $response->getBody() !== '[]' || $response->getHeaderLine('Content-Type') !== 'application/json; charset=utf-8')) {
        throw new RuntimeException("HTTP 例 $i の JSON 応答が異なります");
    }
}
echo '生成先単体の Slim HTTP 試験 ' . count($cases) . " 件合格\n";

// @verifies FR-104
// 失敗の応答を 5 言語で同じにする。
foreach ([
    ['throw', '1', 500, ['session']],
    ['respond', '1', 409, ['session']],
    ['ok', 'throw', 500, ['session', 'tenant', 'activate']],
    ['ok', 'http', 500, ['session', 'tenant', 'activate']],
    ['ok', 'respond', 409, ['session', 'tenant', 'activate']],
] as [$sid, $id, $status, $calls]) {
    $trace->exchangeArray([]);
    $request = (new ServerRequestFactory())->createServerRequest('POST', "/items/$id:activate")
        ->withCookieParams(['sid' => $sid])
        ->withHeader('x-tenant', '2')
        ->withHeader('Content-Type', 'application/json');
    $request->getBody()->write('{"title":"ok"}');
    $response = $app->handle($request);
    $actual = [$response->getStatusCode(), $response->hasHeader('Content-Type'), (string) $response->getBody(), $trace->getArrayCopy()];
    if ($actual !== [$status, false, '', $calls] || count($logged()) !== ($status === 409 ? 0 : 1)) {
        throw new RuntimeException("失敗の応答 $sid $id が一致しません " . json_encode($actual));
    }
}
echo "失敗の応答 5 件合格\n";
