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

    // 入力の長さや値が原因で起こる失敗（PCRE の上限、i64 の範囲）だけを「変換できない」として扱う。
    // 値は元のまま返り、型の検査で拒否される。ほかの失敗は外へ出す。
    private static function unconvertible(\Throwable $e): bool
    {
        return $e instanceof \BehaviorContractsNative\BehaviorError
            && in_array($e->failureCode, ['REGEX_LIMIT', 'INT_OVERFLOW'], true);
    }

    private static function parse(string $text): ?object
    {
        try {
            return self::textModule()::parseNumber($text);
        } catch (\Throwable $e) {
            return self::unconvertible($e) ? null : throw $e;
        }
    }

    public static function coerceNumber(string $text): mixed
    {
        $fast = self::fastInteger($text);
        if ($fast !== null) {
            return $fast;
        }
        $result = self::parse($text);
        if ($result === null) {
            return $text;
        }
        return $result->integer ?? self::decimal($text, $result);
    }

    private static function decimal(string $text, object $result): mixed
    {
        if ($result->decimal === '') {
            return $text;
        }
        // 有限でない数は変換せず、型の検査で拒否させる。
        $number = (float) $result->decimal;
        return is_finite($number) ? $number : $text;
    }

    public static function coerceInteger(string $text): mixed
    {
        $fast = self::fastInteger($text);
        if ($fast !== null) {
            return $fast;
        }
        $result = self::parse($text);
        if ($result === null) {
            return $text;
        }
        // 小数点・指数を持つ整数は ±(2^53−1) 以内なら整数で渡す。整数値でも範囲の外なら変換せず、型の検査で拒否させる。
        if ($result->integer !== null) {
            return $result->dotted && abs($result->integer) > 9007199254740991 ? $text : $result->integer;
        }
        $value = self::decimal($text, $result);
        // 小数・指数の形の整数は ±(2^53−1) 以内なら整数で渡す。整数値でも範囲の外なら変換せず、型の検査で拒否させる。
        if (is_float($value) && floor($value) === $value) {
            return abs($value) <= 9007199254740991 ? (int) $value : $text;
        }
        return $value;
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
        try {
            $result = $module::coerce((object) compact('kind', 'itemKind', 'present', 'value', 'hasDefault', 'defaultValue'));
        } catch (\Throwable $e) {
            return self::unconvertible($e) ? $value : throw $e;
        }
        $values = array_map(static fn($x) => $x->decimal !== '' ? (float) $x->decimal : $x->value, $result->items);
        return $result->array ? $values : $values[0];
    }
}
