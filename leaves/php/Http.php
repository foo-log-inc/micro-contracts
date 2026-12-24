<?php
declare(strict_types=1);

namespace MicroContracts;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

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
        return property_exists($value, $name) ? null : throw new \UnexpectedValueException($name);
    }
}
