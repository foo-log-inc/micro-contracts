<?php
declare(strict_types=1);

use MicroContracts\Http;
use Slim\Factory\AppFactory;
use Slim\Psr7\Factory\ServerRequestFactory;
use Slim\Psr7\Response;

require __DIR__ . '/vendor/autoload.php';
require __DIR__ . '/../../leaves/php/Http.php';

$app = AppFactory::create();
$app->get('/items/{id}', static fn($request, $response) => Http::json($response, 'application/json', Http::query($request)));
$app->get('/raw/{status}', static function ($request, $response, array $args) {
    $response = new Response(299, null);
    $response->getBody()->write('例');
    return Http::raw($response->withHeader('Content-Type', 'text/plain'), (int) $args['status'],
        $args['status'] === '200' ? 'text/html' : null);
});

foreach ([
    ['/items/1?id=2&a.b=%E4%BE%8B&id=3&empty', 200, 'application/json', '{"id":["2","3"],"a.b":"例","empty":""}'],
    ['/items/1?u=a/b', 200, 'application/json', '{"u":"a/b"}'],
    ['/raw/200', 200, 'text/html', '例'],
    ['/raw/404', 404, 'text/plain', '例'],
] as $i => [$url, $status, $type, $body]) {
    $response = $app->handle((new ServerRequestFactory())->createServerRequest('GET', $url));
    $actual = [$response->getStatusCode(), $response->getHeaderLine('Content-Type'), (string) $response->getBody()];
    if ($actual !== [$status, $type, $body]) {
        throw new RuntimeException("要求と応答の変換が異なる $i " . json_encode($actual, JSON_UNESCAPED_UNICODE));
    }
}
echo "Slim の要求と応答 4 件合格\n";

// 必須の欄は、null の値と無い欄を分ける。
if (Http::required((object) ['a' => null], 'a') !== null) throw new RuntimeException('null の欄が一致しません');
try {
    Http::required(new stdClass(), 'a');
    throw new RuntimeException('無い欄が検出されません');
} catch (UnexpectedValueException) {
    echo "必須の欄 2 件合格\n";
}
