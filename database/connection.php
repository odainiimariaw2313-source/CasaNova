<?php
function connectDatabase()
{
    $host = "127.0.0.1";
    $user = "root";
    $password = "";
    $database = "casanova";

    $connection = new mysqli($host, $user, $password, $database);

    if ($connection->connect_error) {
        die("Conexiunea a esuat: " . $connection->connect_error);
    }

    $connection->set_charset("utf8mb4");

    return $connection;
}

?>
