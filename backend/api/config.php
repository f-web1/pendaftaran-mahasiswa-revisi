<?php

// Load .env variables
$envPath = __DIR__ . '/../.env';
if (file_exists($envPath)) {
    $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (strpos(trim($line), '#') === 0) continue;
        list($name, $value) = explode('=', $line, 2);
        $_ENV[trim($name)] = trim($value);
    }
}

// Secret Key for JWT
define('SECRET_KEY', $_ENV['SECRET_KEY'] ?? 'change-this-secret-key');

// Database Configuration
// The DATABASE_URL is in the format: mysql+pymysql://root:@127.0.0.1:3306/pendaftaran_mahasiswa
// We will extract host, user, password, dbname from it
$dbUrl = $_ENV['DATABASE_URL'] ?? 'mysql+pymysql://root:@127.0.0.1:3306/pendaftaran_mahasiswa';
$dbUrl = str_replace('mysql+pymysql://', 'mysql://', $dbUrl); // make it parseable
$dbParts = parse_url($dbUrl);

$host = $dbParts['host'] ?? '127.0.0.1';
$port = $dbParts['port'] ?? 3306;
$user = $dbParts['user'] ?? 'root';
$pass = $dbParts['pass'] ?? '';
$dbname = ltrim($dbParts['path'] ?? '/pendaftaran_mahasiswa', '/');

try {
    $pdo = new PDO("mysql:host=$host;port=$port;dbname=$dbname;charset=utf8mb4", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    header('Content-Type: application/json');
    http_response_code(500);
    echo json_encode(['detail' => 'Database connection failed']);
    exit;
}
