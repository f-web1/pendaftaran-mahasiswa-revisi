<?php
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/jwt.php';
require_once __DIR__ . '/utils.php';

// Handle CORS
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$requestUri = $_SERVER['REQUEST_URI'];
$basePath = '/api'; // This corresponds to the directory name
$path = parse_url($requestUri, PHP_URL_PATH);

// Remove base path from the request path if it exists
if (strpos($path, $basePath) === 0) {
    $path = substr($path, strlen($basePath));
}
if ($path === '' || $path === '/') {
    jsonResponse(['status' => 'ok', 'message' => 'API is running']);
}

// Router
if (preg_match('#^/health/?$#', $path)) {
    jsonResponse(['status' => 'ok']);
}
elseif (preg_match('#^/auth/#', $path) || preg_match('#^/me/?$#', $path)) {
    require_once __DIR__ . '/routes/auth.php';
}
elseif (preg_match('#^/programs#', $path)) {
    require_once __DIR__ . '/routes/programs.php';
}
elseif (preg_match('#^/applications#', $path)) {
    require_once __DIR__ . '/routes/applications.php';
}
elseif (preg_match('#^/admin/#', $path)) {
    require_once __DIR__ . '/routes/admin.php';
}
elseif (preg_match('#^/student/#', $path)) {
    require_once __DIR__ . '/routes/student.php';
}
else {
    jsonResponse(['detail' => 'Not Found'], 404);
}
