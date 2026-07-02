<?php

function jsonResponse($data, $statusCode = 200) {
    header('Content-Type: application/json');
    http_response_code($statusCode);
    echo json_encode($data);
    exit;
}

function getJsonBody() {
    $body = file_get_contents('php://input');
    return json_decode($body, true) ?? [];
}

function getBearerToken() {
    $headers = getallheaders();
    if (isset($headers['Authorization'])) {
        if (preg_match('/Bearer\s(\S+)/', $headers['Authorization'], $matches)) {
            return $matches[1];
        }
    }
    return null;
}

function getCurrentUser($pdo) {
    $token = getBearerToken();
    if (!$token) {
        jsonResponse(['detail' => 'Not authenticated'], 401);
    }
    $decoded = JWT::decode($token, SECRET_KEY);
    if (!$decoded || !isset($decoded['sub'])) {
        jsonResponse(['detail' => 'Invalid token'], 401);
    }
    
    $stmt = $pdo->prepare("SELECT id, email, full_name, role, is_active FROM users WHERE id = ?");
    $stmt->execute([$decoded['sub']]);
    $user = $stmt->fetch();
    
    if (!$user) {
        jsonResponse(['detail' => 'User not found'], 401);
    }
    return $user;
}

function requireAdmin($user) {
    if ($user['role'] !== 'admin') {
        jsonResponse(['detail' => 'Not enough permissions'], 403);
    }
}
