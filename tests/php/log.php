<?php
declare(strict_types=1);

// error_log をファイルへ向け、前に呼んだ後の記録を 1 件ずつの一覧で返す関数を作る。
// 例外の stack が引数の値を持つ設定にし、記録に値が入らない事を確かめられるようにする。
ini_set('zend.exception_ignore_args', '0');
$file = tmpfile();
ini_set('error_log', stream_get_meta_data($file)['uri']);
return static function () use ($file): array {
    fseek($file, 0, SEEK_CUR);
    return preg_split('/^\[[^\]\n]+\] /m', stream_get_contents($file), -1, PREG_SPLIT_NO_EMPTY);
};
