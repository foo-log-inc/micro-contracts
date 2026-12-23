<?php
declare(strict_types=1);

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\MiddlewareInterface;
use Psr\Http\Server\RequestHandlerInterface;
use Slim\Exception\HttpNotFoundException;
use Slim\Factory\AppFactory;
use Slim\Psr7\Cookies;
use Slim\Psr7\Factory\ServerRequestFactory;
use Slim\Psr7\Response;
use Slim\Routing\RouteContext;

// php tests/php/preset.php <context/preset の api.yaml と ov.yaml から生成したディレクトリ>
$fixtures = __DIR__ . '/../fixtures/context/preset';
$cases = json_decode(file_get_contents("$fixtures/http.json"), true, flags: JSON_THROW_ON_ERROR);
$registration = json_decode(file_get_contents("$fixtures/registration.json"), true, flags: JSON_THROW_ON_ERROR);
$dir = realpath($argv[1]);
$vendor = __DIR__ . '/vendor';
if (!$dir || ini_set('open_basedir', $dir . PATH_SEPARATOR . $vendor) === false) {
    throw new RuntimeException('生成先と依存の読み取り範囲を設定できません');
}
require "$vendor/autoload.php";
$register = require "$dir/routes.php";
$trace = new stdClass();

final class Handler implements MiddlewareInterface
{
    public function __construct(private string $name, private stdClass $trace) {}

    public function process(ServerRequestInterface $request, RequestHandlerInterface $next): ResponseInterface
    {
        $this->trace->calls[] = $this->name;
        $args = $request->getAttribute('micro.overlay');
        $this->trace->overlays[$this->name] = $args;
        if ($this->name === 'first' && $args['header']['X-Key'] === 'deny') return new Response(401);
        if ($this->name === 'second' && $args['header']['X-Ten'] === 9) return new Response(403);
        return $next->handle($request);
    }
}

$services = $handlers = [];
foreach (['first', 'second', 'injected'] as $name) $handlers[$name] = new Handler($name, $trace);
foreach (['q', 'getSecure', 'postSecure', 'openOp', 'extra', 'getExtra', 'sharedValues'] as $method) {
    $services['A'][$method] = static function ($params) use ($trace, $method) {
        $trace->calls[] = $method;
        $trace->params = $params;
        return null;
    };
}
foreach ($registration as ['missing' => $missing]) {
    try {
        $register(AppFactory::create(), $services, array_diff_key($handlers, [$missing => true]));
        throw new RuntimeException("未登録の $missing が起動時に検出されませんでした");
    } catch (InvalidArgumentException $e) {
        if (!str_contains($e->getMessage(), $missing)) throw $e;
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
foreach ($cases as $case) {
    $trace->calls = $trace->overlays = [];
    $trace->params = $trace->operation = null;
    $request = $factory->createServerRequest($case['method'], $case['url']);
    foreach ($case['headers'] ?? [] as $name => $value) $request = $request->withHeader($name, $value);
    if ($request->hasHeader('Cookie')) {
        $request = $request->withCookieParams(Cookies::parseHeader($request->getHeaderLine('Cookie')));
    }
    if (isset($case['body'])) $request->getBody()->write($case['body']);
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
echo 'Slim 共通 HTTP ' . count($cases) . ' 件、登録不備 ' . count($registration) . " 件合格\n";
