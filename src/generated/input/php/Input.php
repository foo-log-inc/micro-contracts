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

    // 1〜15 桁の ASCII の数字（先頭の - は 1 つまで）は i64 にも安全な整数にも必ず入る。標準の変換 1 回で整数にする。
    // それ以外は null を返して従来の変換に渡す。
    private static function fastInteger(string $text): ?int
    {
        $length = strlen($text);
        if ($length > 0 && $length <= 15 && ctype_digit($text)) {
            return (int) $text;
        }
        if ($length > 1 && $length <= 16 && $text[0] === '-' && ctype_digit(substr($text, 1))) {
            return (int) $text;
        }
        return null;
    }

    public static function coerceNumber(string $text): mixed
    {
        $fast = self::fastInteger($text);
        if ($fast !== null) {
            return $fast;
        }
        $result = self::textModule()::parseNumber($text);
        return $result->integer ?? ($result->decimal !== '' ? (float) $result->decimal : $text);
    }

    public static function coerceBoolean(string $text): mixed
    {
        return self::textModule()::parseBoolean($text) ?? $text;
    }

    public static function coerce(string $kind, string $itemKind, bool $present, mixed $value, bool $hasDefault, mixed $defaultValue): mixed
    {
        if ($present && ($kind === 'integer' || $kind === 'number') && is_string($value)) {
            $fast = self::fastInteger($value);
            if ($fast !== null) {
                return $fast;
            }
        }
        static $module;
        $module ??= require __DIR__ . '/gen.php';
        $result = $module::coerce((object) compact('kind', 'itemKind', 'present', 'value', 'hasDefault', 'defaultValue'));
        $values = array_map(static fn($x) => $x->decimal !== '' ? (float) $x->decimal : $x->value, $result->items);
        return $result->array ? $values : $values[0];
    }
}
