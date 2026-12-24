<?php
declare(strict_types=1);

use Slim\Factory\AppFactory;
use Slim\Psr7\Factory\ServerRequestFactory;

// 生成コードが内部で使う名前と同じ名前の component。
// php tests/php/names.php <tests/fixtures/names/api.yaml から php preset で生成したディレクトリ>
require __DIR__ . '/vendor/autoload.php';
$logged = require __DIR__ . '/log.php';
$register = require realpath($argv[1]) . '/routes.php';

$echo = new class implements MicroContracts\Services, MicroContracts\AService {
    public MicroContracts\AService $a { get => $this; }
    public bool $fails = false;
    private function run(string $class, object $body): object
    {
        if ($this->fails) throw new LogicException('x');
        return new $class($body);
    }
    public function sendRoute(object $body): MicroContracts\SendRoute200|MicroContracts\SendRoute404 { return $this->run(MicroContracts\SendRoute200::class, $body); }
    public function sendProtocol(object $body): MicroContracts\SendProtocol200|MicroContracts\SendProtocol404 { return $this->run(MicroContracts\SendProtocol200::class, $body); }
    public function sendException(object $body): MicroContracts\SendException200|MicroContracts\SendException404 { return $this->run(MicroContracts\SendException200::class, $body); }
    public function sendValueError(object $body): MicroContracts\SendValueError200|MicroContracts\SendValueError404 { return $this->run(MicroContracts\SendValueError200::class, $body); }
    public function sendTypeError(object $body): MicroContracts\SendTypeError200|MicroContracts\SendTypeError404 { return $this->run(MicroContracts\SendTypeError200::class, $body); }
    public function sendRecursionError(object $body): MicroContracts\SendRecursionError200|MicroContracts\SendRecursionError404 { return $this->run(MicroContracts\SendRecursionError200::class, $body); }
    public function sendOverflowError(object $body): MicroContracts\SendOverflowError200|MicroContracts\SendOverflowError404 { return $this->run(MicroContracts\SendOverflowError200::class, $body); }
    public function sendJSONResponse(object $body): MicroContracts\SendJSONResponse200|MicroContracts\SendJSONResponse404 { return $this->run(MicroContracts\SendJSONResponse200::class, $body); }
    public function sendApp(object $body): MicroContracts\SendApp200|MicroContracts\SendApp404 { return $this->run(MicroContracts\SendApp200::class, $body); }
    public function sendClosure(object $body): MicroContracts\SendClosure200|MicroContracts\SendClosure404 { return $this->run(MicroContracts\SendClosure200::class, $body); }
};
$app = AppFactory::create();
$register($app, $echo);
$app->addRoutingMiddleware();
$names = ['Route', 'Protocol', 'Exception', 'ValueError', 'TypeError', 'RecursionError', 'OverflowError', 'JSONResponse', 'App', 'Closure'];
$count = 0;
foreach ($names as $name) {
    $ok = '{"id":"a","step":1.5,"self' . $name . '":"b"}';
    foreach ([
        [false, $ok, 200, $ok, 0], [false, '{', 400, '', 0], [false, '{"id":1}', 400, '', 0], [true, $ok, 500, '', 1],
    ] as [$fails, $body, $status, $text, $records]) {
        $echo->fails = $fails;
        $request = (new ServerRequestFactory())->createServerRequest('POST', "/$name")->withHeader('Content-Type', 'application/json');
        $request->getBody()->write($body);
        $response = $app->handle($request);
        $actual = [$response->getStatusCode(), (string) $response->getBody(), count($logged())];
        if ($actual !== [$status, $text, $records]) throw new RuntimeException("$name の応答が一致しません " . json_encode($actual));
        ++$count;
    }
}
echo '名前 ' . count($names) . " 個・応答 $count 件合格\n";
