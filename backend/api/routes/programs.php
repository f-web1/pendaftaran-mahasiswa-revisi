<?php

if ($_SERVER['REQUEST_METHOD'] === 'GET' && preg_match('#^/programs/?$#', $path)) {
    $stmt = $pdo->query("SELECT id, code, name, faculty, degree, quota, is_active, created_at, updated_at FROM programs WHERE is_active = 1 ORDER BY name ASC");
    $programs = $stmt->fetchAll();
    
    // Convert is_active to boolean to match Python output if needed
    foreach ($programs as &$p) {
        $p['is_active'] = (bool)$p['is_active'];
    }
    
    jsonResponse($programs);
}
else {
    jsonResponse(['detail' => 'Not Found'], 404);
}
