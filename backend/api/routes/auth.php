<?php

if ($_SERVER['REQUEST_METHOD'] === 'POST' && preg_match('#^/auth/register/?$#', $path)) {
    $data = getJsonBody();
    if (empty($data['email']) || empty($data['password']) || empty($data['full_name'])) {
        jsonResponse(['detail' => 'Missing fields'], 422);
    }
    
    $email = strtolower($data['email']);
    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        jsonResponse(['detail' => 'Email is already registered'], 409);
    }
    
    $hashedPassword = password_hash($data['password'], PASSWORD_BCRYPT);
    $role = 'applicant';
    
    $stmt = $pdo->prepare("INSERT INTO users (email, hashed_password, full_name, role, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NOW(), NOW())");
    $stmt->execute([$email, $hashedPassword, $data['full_name'], $role, 1]);
    
    $id = $pdo->lastInsertId();
    
    // Create draft application immediately
    if (!empty($data['program_id'])) {
        $phone = $data['phone'] ?? '-';
        $stmtApp = $pdo->prepare("INSERT INTO applications (user_id, program_id, status, nik, full_name, birth_place, birth_date, gender, address, phone, school_origin, graduation_year, created_at, updated_at) VALUES (?, ?, 'draft', '-', ?, '-', '2000-01-01', 'male', '-', ?, '-', 2024, NOW(), NOW())");
        $stmtApp->execute([$id, $data['program_id'], $data['full_name'], $phone]);
    }
    
    $stmt = $pdo->prepare("SELECT id, email, full_name, role, is_active FROM users WHERE id = ?");
    $stmt->execute([$id]);
    $user = $stmt->fetch();
    
    jsonResponse($user, 201);
}
elseif ($_SERVER['REQUEST_METHOD'] === 'POST' && preg_match('#^/auth/login/?$#', $path)) {
    $data = getJsonBody();
    if (empty($data['email']) || empty($data['password'])) {
        jsonResponse(['detail' => 'Missing fields'], 422);
    }
    
    $email = strtolower($data['email']);
    $stmt = $pdo->prepare("SELECT id, hashed_password FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    
    if (!$user || !password_verify($data['password'], $user['hashed_password'])) {
        jsonResponse(['detail' => 'Incorrect email or password'], 401);
    }
    
    $payload = [
        'sub' => strval($user['id']),
        'exp' => time() + ($_ENV['ACCESS_TOKEN_EXPIRE_MINUTES'] ?? 60) * 60
    ];
    $token = JWT::encode($payload, SECRET_KEY);
    
    jsonResponse(['access_token' => $token, 'token_type' => 'bearer']);
}
elseif ($_SERVER['REQUEST_METHOD'] === 'GET' && preg_match('#^/me/?$#', $path)) {
    $user = getCurrentUser($pdo);
    jsonResponse($user);
}
else {
    jsonResponse(['detail' => 'Not Found'], 404);
}
