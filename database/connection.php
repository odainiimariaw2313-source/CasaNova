<?php
declare(strict_types=1);

function connectDatabase(): mysqli
{
    mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

    $local = is_file(__DIR__ . '/config.local.php') ? require __DIR__ . '/config.local.php' : [];
    $setting = static fn(string $name, ?string $default = null): string|false|null =>
        getenv($name) !== false ? getenv($name) : ($local[$name] ?? $default);

    $host = $setting('DB_HOST') ?: '127.0.0.1';
    $port = $setting('DB_PORT') ?: '3306';
    $database = $setting('DB_NAME') ?: 'casanova';
    $user = $setting('DB_USER');
    $password = $setting('DB_PASSWORD');

    if ($user === false || $user === '' || $password === false) {
        throw new RuntimeException('DB_USER și DB_PASSWORD trebuie configurate (variabile de mediu sau database/config.local.php).');
    }
    if (!ctype_digit($port) || (int) $port < 1 || (int) $port > 65535) {
        throw new RuntimeException('DB_PORT este invalid.');
    }

    $connection = new mysqli($host, $user, $password, $database, (int) $port);
    $connection->set_charset('utf8mb4');
    return $connection;
}
