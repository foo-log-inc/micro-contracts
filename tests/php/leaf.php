<?php
declare(strict_types=1);

use MicroContracts\Http;
use Slim\Factory\AppFactory;
use Slim\Psr7\Factory\ServerRequestFactory;

require __DIR__ . '/vendor/autoload.php';
require __DIR__ . '/../../leaves/php/Http.php';

$app = AppFactory::create();
$app->post('/items/{id}:activate', static function ($request, $response) {
    [$present, $body] = Http::jsonBody($request);
    return Http::jsonResponse($response, [
        Http::parameter($request, 'path', 'id'),
        Http::parameter($request, 'query', 'id'),
        Http::parameter($request, 'header', 'x-tenant'),
        Http::parameter($request, 'cookie', 'sid'),
        Http::parameter($request, 'query', 'absent'),
        $present, $body,
    ]);
})->add(static function ($request, $next) use ($app) {
    return $request->getCookieParams()['sid'] === 'deny'
        ? $app->getResponseFactory()->createResponse(401) : $next->handle($request);
});

foreach (['deny' => '{', 'ok' => '{"title":"例"}', 'empty' => '', 'null' => 'null'] as $sid => $raw) {
    $request = (new ServerRequestFactory())->createServerRequest('POST', '/items/1:activate?id=2')
        ->withCookieParams(['sid' => $sid])->withHeader('X-Tenant', '3');
    $request->getBody()->write($raw);
    $response = $app->handle($request);
    if ($sid === 'deny') {
        if ($response->getStatusCode() !== 401) throw new RuntimeException('拒否時の応答が異なる');
        continue;
    }
    $expected = [[true, '1'], [true, '2'], [true, '3'], [true, $sid], [false, null],
        $raw !== '', $sid === 'ok' ? ['title' => '例'] : null];
    if ($response->getStatusCode() !== 200 || $response->getHeaderLine('Content-Type') !== 'application/json'
        || json_decode((string) $response->getBody(), true) !== $expected) {
        throw new RuntimeException("要求と応答の変換が異なる $sid " . $response->getBody());
    }
}
echo "Slim の要求と応答 4 件合格\n";
