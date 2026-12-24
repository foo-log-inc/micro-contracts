<?php
declare(strict_types=1);

namespace MicroContracts;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\Logger;

final class Http
{
    /** PSR-7 の URI ごとに一度だけ分解する。PHP の parse_str は点と同名の値を保持しない。 */
    public static function query(Request $request): array
    {
        $values = [];
        foreach (explode('&', $request->getUri()->getQuery()) as $pair) {
            if ($pair === '') continue;
            $parts = explode('=', $pair, 2);
            $name = urldecode($parts[0]);
            $value = urldecode($parts[1] ?? '');
            if (!isset($values[$name])) {
                $values[$name] = $value;
            } else {
                if (is_string($values[$name])) $values[$name] = [$values[$name]];
                $values[$name][] = $value;
            }
        }
        return $values;
    }

    // @implements FR-124
    public static function json(Response $response, string $mediaType, mixed $value): Response
    {
        $response->getBody()->write(json_encode($value,
            JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_LINE_TERMINATORS | JSON_THROW_ON_ERROR));
        return $response->withHeader('Content-Type', $mediaType);
    }

    /** サービスの Response を、宣言の status と media type で送る。 */
    public static function raw(Response $response, int $status, ?string $mediaType = null): Response
    {
        $response = $response->withStatus($status);
        return $mediaType === null ? $response : $response->withHeader('Content-Type', $mediaType);
    }

    /** 必須の欄の値が null か、欄が無いかを分ける。 */
    public static function required(object $value, string $name): null
    {
        return property_exists($value, $name) ? null : throw new \UnexpectedValueException("The field '$name' is missing.");
    }

    // @implements FR-104
    /** 失敗の応答を 5 言語で同じにし、想定外の失敗を記録する。 */
    public static function failed(Response $response, string $operation, \Throwable $error): Response
    {
        if ($error instanceof Respond) return $error->response;
        $text = $operation . ' failed';
        for ($cause = $error; $cause !== null; $cause = $cause->getPrevious()) {
            $text .= "\n" . $cause::class . ': ' . $cause->getMessage() . ' in ' . $cause->getFile() . ':' . $cause->getLine();
            // 引数の値を書かないため、stack は getTrace の位置と名前だけで組む。
            foreach ($cause->getTrace() as $i => $frame) {
                $text .= "\n#$i " . (isset($frame['file']) ? $frame['file'] . ':' . $frame['line'] : '[internal function]')
                    . ' ' . (isset($frame['class']) ? $frame['class'] . '::' : '') . $frame['function'] . '()';
            }
        }
        // 無名クラスの名前は NUL を含み、error_log はそこで切る。
        (new Logger())->error(str_replace("\0", ' ', $text));
        return $response->withStatus(500);
    }
}
