<?php
$user = getCurrentUser($pdo);

if ($user['role'] !== 'applicant') {
    jsonResponse(['detail' => 'Only applicants can access these routes'], 403);
}

if (!isset($path)) {
    $requestUri = $_SERVER['REQUEST_URI'];
    $basePath = '/api';
    $path = parse_url($requestUri, PHP_URL_PATH);
    if (strpos($path, $basePath) === 0) {
        $path = substr($path, strlen($basePath));
    }
}

function getMyApplication($pdo, $userId) {
    $stmt = $pdo->prepare("SELECT * FROM applications WHERE user_id = ?");
    $stmt->execute([$userId]);
    $app = $stmt->fetch();
    
    if (!$app) return null;
    
    // Get program
    $stmt = $pdo->prepare("SELECT * FROM programs WHERE id = ?");
    $stmt->execute([$app['program_id']]);
    $app['program'] = $stmt->fetch();
    
    // Get documents
    $stmt = $pdo->prepare("SELECT * FROM documents WHERE application_id = ?");
    $stmt->execute([$app['id']]);
    $app['documents'] = $stmt->fetchAll();
    
    return $app;
}

function ensureDraft($app) {
    if ($app['status'] !== 'draft') {
        jsonResponse(['detail' => 'Application is not in draft status'], 400);
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'GET' && preg_match('#^/applications/me/?$#', $path)) {
    $app = getMyApplication($pdo, $user['id']);
    if (!$app) {
        jsonResponse(['detail' => 'Application not found'], 404);
    }
    jsonResponse($app);
}
elseif ($_SERVER['REQUEST_METHOD'] === 'POST' && preg_match('#^/applications/?$#', $path)) {
    $data = getJsonBody();
    
    $existing = getMyApplication($pdo, $user['id']);
    if ($existing) {
        jsonResponse(['detail' => 'Applicant already has an application'], 409);
    }
    
    $stmt = $pdo->prepare("SELECT id FROM applications WHERE nik = ?");
    $stmt->execute([$data['nik']]);
    if ($stmt->fetch()) {
        jsonResponse(['detail' => 'NIK is already registered'], 409);
    }
    
    $stmt = $pdo->prepare("SELECT id, is_active FROM programs WHERE id = ?");
    $stmt->execute([$data['program_id']]);
    $prog = $stmt->fetch();
    if (!$prog || !$prog['is_active']) {
        jsonResponse(['detail' => 'Program not found'], 404);
    }
    
    $stmt = $pdo->prepare("INSERT INTO applications (user_id, program_id, status, nik, full_name, birth_place, birth_date, gender, address, phone, school_origin, graduation_year, created_at, updated_at) VALUES (?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())");
    $stmt->execute([
        $user['id'], $data['program_id'], $data['nik'], $data['full_name'], $data['birth_place'], $data['birth_date'], $data['gender'], $data['address'], $data['phone'], $data['school_origin'], $data['graduation_year']
    ]);
    
    $app = getMyApplication($pdo, $user['id']);
    jsonResponse($app, 201);
}
elseif ($_SERVER['REQUEST_METHOD'] === 'PUT' && preg_match('#^/applications/me/?$#', $path)) {
    $data = getJsonBody();
    $app = getMyApplication($pdo, $user['id']);
    if (!$app) {
        jsonResponse(['detail' => 'Application not found'], 404);
    }
    ensureDraft($app);
    
    if (isset($data['program_id'])) {
        $stmt = $pdo->prepare("SELECT id, is_active FROM programs WHERE id = ?");
        $stmt->execute([$data['program_id']]);
        $prog = $stmt->fetch();
        if (!$prog || !$prog['is_active']) {
            jsonResponse(['detail' => 'Program not found'], 404);
        }
    }
    
    if (isset($data['nik']) && $data['nik'] !== $app['nik']) {
        $stmt = $pdo->prepare("SELECT id FROM applications WHERE nik = ?");
        $stmt->execute([$data['nik']]);
        if ($stmt->fetch()) {
            jsonResponse(['detail' => 'NIK is already registered'], 409);
        }
    }
    
    $updates = [];
    $values = [];
    $allowedFields = ['program_id', 'nik', 'full_name', 'birth_place', 'birth_date', 'gender', 'address', 'phone', 'school_origin', 'graduation_year'];
    foreach ($allowedFields as $field) {
        if (isset($data[$field])) {
            $updates[] = "$field = ?";
            $values[] = $data[$field];
        }
    }
    
    if (!empty($updates)) {
        $updates[] = "updated_at = NOW()";
        $sql = "UPDATE applications SET " . implode(', ', $updates) . " WHERE id = ?";
        $values[] = $app['id'];
        $stmt = $pdo->prepare($sql);
        $stmt->execute($values);
    }
    
    $app = getMyApplication($pdo, $user['id']);
    jsonResponse($app);
}
elseif ($_SERVER['REQUEST_METHOD'] === 'POST' && preg_match('#^/applications/me/submit/?$#', $path)) {
    $app = getMyApplication($pdo, $user['id']);
    if (!$app) {
        jsonResponse(['detail' => 'Application not found'], 404);
    }
    ensureDraft($app);
    
    // Check required documents (example rules)
    $hasPhoto = false;
    $hasDiploma = false;
    foreach ($app['documents'] as $doc) {
        if ($doc['document_type'] === 'photo') $hasPhoto = true;
        if ($doc['document_type'] === 'diploma') $hasDiploma = true;
    }
    if (!$hasPhoto || !$hasDiploma) {
        jsonResponse(['detail' => 'Lengkapi dokumen yang dibutuhkan (Foto & Ijazah) sebelum submit'], 400);
    }
    
    $regNumber = 'REG-' . date('Y') . '-' . str_pad($app['id'], 5, '0', STR_PAD_LEFT);
    $stmt = $pdo->prepare("UPDATE applications SET status = 'submitted', registration_number = ?, submitted_at = NOW(), updated_at = NOW() WHERE id = ?");
    $stmt->execute([$regNumber, $app['id']]);
    
    $app = getMyApplication($pdo, $user['id']);
    jsonResponse($app);
}
elseif ($_SERVER['REQUEST_METHOD'] === 'POST' && preg_match('#^/applications/me/documents/?$#', $path)) {
    $app = getMyApplication($pdo, $user['id']);
    if (!$app) {
        jsonResponse(['detail' => 'Application not found'], 404);
    }
    ensureDraft($app);
    
    if (!isset($_FILES['file']) || !isset($_POST['document_type'])) {
        jsonResponse(['detail' => 'Missing file or document_type'], 422);
    }
    
    $file = $_FILES['file'];
    $docType = $_POST['document_type'];
    
    $uploadDir = __DIR__ . '/../../uploads/' . $app['id'] . '/';
    if (!file_exists($uploadDir)) {
        mkdir($uploadDir, 0777, true);
    }
    
    $ext = pathinfo($file['name'], PATHINFO_EXTENSION);
    $storedFilename = uniqid() . '_' . $docType . '.' . $ext;
    $filePath = 'uploads/' . $app['id'] . '/' . $storedFilename;
    $fullPath = $uploadDir . $storedFilename;
    
    if (move_uploaded_file($file['tmp_name'], $fullPath)) {
        $stmt = $pdo->prepare("INSERT INTO documents (application_id, document_type, original_filename, stored_filename, file_path, mime_type, file_size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())");
        $stmt->execute([
            $app['id'], $docType, $file['name'], $storedFilename, $filePath, $file['type'], $file['size']
        ]);
        
        $docId = $pdo->lastInsertId();
        $stmt = $pdo->prepare("SELECT * FROM documents WHERE id = ?");
        $stmt->execute([$docId]);
        jsonResponse($stmt->fetch(), 201);
    } else {
        jsonResponse(['detail' => 'Failed to upload file'], 500);
    }
}
else {
    jsonResponse(['detail' => 'Not Found'], 404);
}
