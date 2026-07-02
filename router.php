<?php
$uri = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));

// Route to API
if (strpos($uri, '/api') === 0) {
    // Modify path for backend/api/index.php if it relies on PATH
    require_once __DIR__ . '/backend/api/index.php';
    return true;
}

// Serve static files from frontend
$frontendFile = __DIR__ . '/frontend' . $uri;

if ($uri !== '/' && file_exists($frontendFile) && !is_dir($frontendFile)) {
    // It's a static file in frontend directory, let built-in server serve it
    // Wait, built-in server resolves from the CWD (which is root).
    // So we can just output it manually or return false?
    // Returning false makes the built-in server look at CWD, which doesn't have it (it's in frontend).
    // So we need to serve it manually.
    $mime = mime_content_type($frontendFile);
    if (str_ends_with($frontendFile, '.css')) $mime = 'text/css';
    if (str_ends_with($frontendFile, '.js')) $mime = 'application/javascript';
    if (str_ends_with($frontendFile, '.html')) $mime = 'text/html';
    if (str_ends_with($frontendFile, '.svg')) $mime = 'image/svg+xml';
    
    header("Content-Type: $mime");
    readfile($frontendFile);
    return true;
}

// Default route for frontend index.html
if ($uri === '/' || $uri === '') {
    require_once __DIR__ . '/frontend/index.html';
    return true;
}

// Handle 404 for missing frontend files or backend routes
header("HTTP/1.0 404 Not Found");
echo "Not Found";
return true;
