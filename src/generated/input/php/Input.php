<?php
declare(strict_types=1);

namespace MicroContracts;

final class Input
{
    public static function coerce(string $kind, string $itemKind, bool $present, mixed $value, bool $hasDefault, mixed $defaultValue): mixed
    {
        static $module;
        $module ??= require __DIR__ . '/gen.php';
        $result = $module::coerce((object) compact('kind', 'itemKind', 'present', 'value', 'hasDefault', 'defaultValue'));
        $values = array_map(static fn($x) => $x->decimal !== '' ? (float) $x->decimal : $x->value, $result->items);
        return $result->array ? $values : $values[0];
    }
}
