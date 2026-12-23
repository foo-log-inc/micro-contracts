<?php
declare(strict_types=1);

namespace MicroContracts;

final class Input
{
    private static function textModule(): object
    {
        static $module;
        return $module ??= require __DIR__ . '/TextInput.php';
    }

    public static function bodyMedia(bool $present, ?string $contentType): array
    {
        if (!$present) {
            return [null, 'none'];
        }
        $media = strtolower(trim(explode(';', $contentType ?? '', 2)[0]));
        return [$media, 'json'];
    }

    public static function coerceNumber(string $text): mixed
    {
        $result = self::textModule()::parseNumber($text);
        return $result->integer ?? ($result->decimal !== '' ? (float) $result->decimal : $text);
    }

    public static function coerceBoolean(string $text): mixed
    {
        return self::textModule()::parseBoolean($text) ?? $text;
    }

    public static function coerce(string $kind, string $itemKind, bool $present, mixed $value, bool $hasDefault, mixed $defaultValue): mixed
    {
        static $module;
        $module ??= require __DIR__ . '/gen.php';
        $result = $module::coerce((object) compact('kind', 'itemKind', 'present', 'value', 'hasDefault', 'defaultValue'));
        $values = array_map(static fn($x) => $x->decimal !== '' ? (float) $x->decimal : $x->value, $result->items);
        return $result->array ? $values : $values[0];
    }
}
