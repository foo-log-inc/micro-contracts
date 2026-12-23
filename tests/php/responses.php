<?php
declare(strict_types=1);

use Slim\Factory\AppFactory;
use Slim\Psr7\Factory\ServerRequestFactory;
use Slim\Psr7\Response;

// php tests/php/responses.php <tests/fixtures/responses/api.yaml から php preset で生成したディレクトリ>
require __DIR__ . '/vendor/autoload.php';
$register = require realpath($argv[1]) . '/routes.php';

$services = new class implements MicroContracts\Services {
    public MicroContracts\AService $a;

    public function __construct()
    {
        $this->a = new class implements MicroContracts\AService {
            public function empty_(): mixed { return null; }
            public function none(): mixed { return null; }
            public function text(): mixed { return 's'; }
            public function nan(): mixed { return ['x' => NAN]; }
            public function direct(): mixed
            {
                $response = (new Response())->withStatus(201);
                $response->getBody()->write('direct');
                return $response;
            }
            public function input(int|float $n): mixed { return null; }
        };
    }
};

$app = AppFactory::create();
$register($app, $services);
$app->addRoutingMiddleware();
$app->addErrorMiddleware(false, false, false);
$get = static function (string $url) use ($app): array {
    $request = (new ServerRequestFactory())->createServerRequest('GET', $url);
    parse_str($request->getUri()->getQuery(), $query);
    $response = $app->handle($request->withQueryParams($query));
    return [$response->getStatusCode(), $response->getHeaderLine('Content-Type'), (string) $response->getBody()];
};
$expect = static function (string $url, array $actual, array $expected): void {
    if ($actual !== $expected) {
        throw new RuntimeException("$url の応答が異なります " . json_encode($actual));
    }
};

// @verifies FR-107, CR-002
$expect('/empty', [$get('/empty')[0], $get('/empty')[2]], [204, '']);
$expect('/none', $get('/none'), [200, 'application/json', 'null']);
$expect('/direct', [$get('/direct')[0], $get('/direct')[2]], [201, 'direct']);
$expect('/text', $get('/text'), [200, 'application/json', '"s"']);
$expect('/nan', [$get('/nan')[0]], [500]);
$expect('/input', [$get('/input')[0]], [400]);
$expect('/input?n=a', [$get('/input?n=a')[0]], [400]);
echo "応答 7 件合格\n";
