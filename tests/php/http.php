<?php
declare(strict_types=1);

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\MiddlewareInterface;
use Psr\Http\Server\RequestHandlerInterface;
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

final class Overlay implements MiddlewareInterface
{
    public function __construct(private string $name, private ArrayObject $trace) {}

    public function process(ServerRequestInterface $request, RequestHandlerInterface $handler): ResponseInterface
    {
        $this->trace[] = $this->name;
        $args = $request->getAttribute('micro.overlay');
        if ($this->name === 'session') {
            if ($args === ['cookie' => ['sid' => 'deny']]) return new Response(401);
            if ($args !== ['cookie' => ['sid' => 'ok']]) throw new RuntimeException('session の引数が異なります');
        } elseif ($args !== ['header' => ['x-tenant' => 2]]) {
            throw new RuntimeException('tenant の引数が異なります');
        }
        return $handler->handle($request);
    }
}

$services = [];
foreach (['User' => ['posts', 'myTab', 'adminPage', 'orgSettings'], 'Item' => ['activate']] as $service => $methods) {
    foreach ($methods as $method) {
        $services[$service][$method] = static function ($params, $body) use ($trace, $method, &$received) {
            $trace[] = $method;
            $received = $params;
            if ($method === 'activate' && ($body->title ?? null) !== 'ok') throw new RuntimeException('本文が異なります');
            return $method === 'posts' ? [] : null;
        };
    }
}
$register($app, $services, ['session' => new Overlay('session', $trace), 'tenant' => new Overlay('tenant', $trace)]);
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
    $received = $selected = null;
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
    if (isset($case['params']) && array_merge(...array_values($received)) !== $case['params']) {
        throw new RuntimeException("HTTP 例 $i の引数が異なります");
    }
    if ($case['status'] === 200 && ((string) $response->getBody() !== '[]' || $response->getHeaderLine('Content-Type') !== 'application/json')) {
        throw new RuntimeException("HTTP 例 $i の JSON 応答が異なります");
    }
}
echo '生成先単体の Slim HTTP 試験 ' . count($cases) . " 件合格\n";
