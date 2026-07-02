<?php
$user = getCurrentUser($pdo);
requireAdmin($user);

if (!isset($path)) {
    $requestUri = $_SERVER['REQUEST_URI'];
    $basePath = '/api';
    $path = parse_url($requestUri, PHP_URL_PATH);
    if (strpos($path, $basePath) === 0) {
        $path = substr($path, strlen($basePath));
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'GET' && preg_match('#^/admin/stats/?$#', $path)) {
    $stmt = $pdo->query("SELECT COUNT(id) FROM applications");
    $total = $stmt->fetchColumn() ?: 0;
    
    $stmt = $pdo->query("SELECT COUNT(id) FROM applications WHERE status = 'accepted'");
    $accepted = $stmt->fetchColumn() ?: 0;
    
    $stmt = $pdo->query("SELECT COUNT(id) FROM applications WHERE status = 'rejected'");
    $rejected = $stmt->fetchColumn() ?: 0;
    
    $stmt = $pdo->query("SELECT COUNT(id) FROM applications WHERE status IN ('submitted', 'review')");
    $review = $stmt->fetchColumn() ?: 0;
    
    $stmt = $pdo->query("SELECT a.id, a.full_name, a.status, a.created_at, u.email, p.name as program 
                         FROM applications a 
                         LEFT JOIN users u ON a.user_id = u.id 
                         LEFT JOIN programs p ON a.program_id = p.id 
                         ORDER BY a.id DESC LIMIT 6");
    $apps = $stmt->fetchAll();
    
    jsonResponse([
        'total_applications' => $total,
        'accepted' => $accepted,
        'rejected' => $rejected,
        'review' => $review,
        'recent_applications' => $apps
    ]);
}
elseif ($_SERVER['REQUEST_METHOD'] === 'GET' && preg_match('#^/admin/applications/?$#', $path)) {
    $status = $_GET['status'] ?? null;
    $programId = $_GET['program_id'] ?? null;
    
    $sql = "SELECT a.*, u.email as user_email, p.name as program_name FROM applications a 
            LEFT JOIN users u ON a.user_id = u.id 
            LEFT JOIN programs p ON a.program_id = p.id WHERE 1=1";
    $params = [];
    
    if ($status) {
        $sql .= " AND a.status = ?";
        $params[] = $status;
    }
    
    if ($programId) {
        $sql .= " AND a.program_id = ?";
        $params[] = $programId;
    }
    
    $sql .= " ORDER BY a.id DESC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $apps = $stmt->fetchAll();
    
    $formatted = array_map(function($app) use ($pdo) {
        // Fetch documents
        $docStmt = $pdo->prepare("SELECT * FROM documents WHERE application_id = ?");
        $docStmt->execute([$app['id']]);
        $app['documents'] = $docStmt->fetchAll();
        
        $app['user'] = ['email' => $app['user_email']];
        $app['program'] = ['name' => $app['program_name']];
        return $app;
    }, $apps);
    
    jsonResponse($formatted);
}
elseif ($_SERVER['REQUEST_METHOD'] === 'GET' && preg_match('#^/admin/applications/(\d+)/?$#', $path, $matches)) {
    $appId = $matches[1];
    
    $stmt = $pdo->prepare("SELECT a.*, u.email as user_email, p.name as program_name FROM applications a 
                           LEFT JOIN users u ON a.user_id = u.id 
                           LEFT JOIN programs p ON a.program_id = p.id WHERE a.id = ?");
    $stmt->execute([$appId]);
    $app = $stmt->fetch();
    
    if (!$app) {
        jsonResponse(['detail' => 'Application not found'], 404);
    }
    
    $docStmt = $pdo->prepare("SELECT * FROM documents WHERE application_id = ?");
    $docStmt->execute([$app['id']]);
    $app['documents'] = $docStmt->fetchAll();
    
    $app['user'] = ['email' => $app['user_email']];
    $app['program'] = ['name' => $app['program_name']];
    
    jsonResponse($app);
}
elseif ($_SERVER['REQUEST_METHOD'] === 'PATCH' && preg_match('#^/admin/applications/(\d+)/status/?$#', $path, $matches)) {
    $appId = $matches[1];
    $data = getJsonBody();
    
    if (empty($data['status'])) {
        jsonResponse(['detail' => 'Status is required'], 422);
    }
    if ($data['status'] === 'draft') {
        jsonResponse(['detail' => 'Admin cannot move application back to draft'], 400);
    }
    
    $stmt = $pdo->prepare("SELECT status FROM applications WHERE id = ?");
    $stmt->execute([$appId]);
    $app = $stmt->fetch();
    if (!$app) {
        jsonResponse(['detail' => 'Application not found'], 404);
    }
    
    $prevStatus = $app['status'];
    $note = $data['note'] ?? null;
    
    $stmt = $pdo->prepare("UPDATE applications SET status = ?, updated_at = NOW() WHERE id = ?");
    $stmt->execute([$data['status'], $appId]);
    
    $stmt = $pdo->prepare("INSERT INTO application_status_logs (application_id, changed_by_user_id, from_status, to_status, note, created_at) VALUES (?, ?, ?, ?, ?, NOW())");
    $stmt->execute([$appId, $user['id'], $prevStatus, $data['status'], $note]);
    
    $stmt = $pdo->prepare("SELECT a.*, u.email as user_email, p.name as program_name FROM applications a 
                           LEFT JOIN users u ON a.user_id = u.id 
                           LEFT JOIN programs p ON a.program_id = p.id WHERE a.id = ?");
    $stmt->execute([$appId]);
    $updated = $stmt->fetch();
    
    $docStmt = $pdo->prepare("SELECT * FROM documents WHERE application_id = ?");
    $docStmt->execute([$updated['id']]);
    $updated['documents'] = $docStmt->fetchAll();
    
    $updated['user'] = ['email' => $updated['user_email']];
    $updated['program'] = ['name' => $updated['program_name']];
    
    jsonResponse($updated);
}
else {
    jsonResponse(['detail' => 'Not Found'], 404);
}
