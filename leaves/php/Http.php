<?php
declare(strict_types=1);

namespace MicroContracts;

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\Routing\RouteContext;

final class Http
{
    /** 欠落と明示値を区別し、宣言された場所からだけ取得する。 */
    public static function parameter(Request $request, string $in, string $name): array
    {
        if ($in === 'header') {
            return [$request->hasHeader($name), $request->getHeaderLine($name)];
        }
        $source = match ($in) {
            'path' => RouteContext::fromRequest($request)->getRoute()->getArguments(),
            'query' => $request->getQueryParams(),
            'cookie' => $request->getCookieParams(),
        };
        return [array_key_exists($name, $source), $source[$name] ?? null];
    }

    /** 全 middleware を通過した操作だけが本文を読む。 */
    public static function jsonBody(Request $request): array
    {
        $raw = (string) $request->getBody();
        return $raw === '' ? [false, null] : [true, json_decode($raw, flags: JSON_THROW_ON_ERROR)];
    }

    public static function jsonResponse(Response $response, mixed $value): Response
    {
        $response->getBody()->write(json_encode($value, JSON_THROW_ON_ERROR));
        return $response->withHeader('Content-Type', 'application/json');
    }

    public static function bind(array &$params, Request $request, string $in, string $name,
        string $kind, string $itemKind, bool $hasDefault, mixed $default): void
    {
        [$present, $value] = self::parameter($request, $in, $name);
        if ($present || $hasDefault) {
            $params[$in][$name] = Input::coerce($kind, $itemKind, $present, $value, $hasDefault, $default);
        }
    }
}
