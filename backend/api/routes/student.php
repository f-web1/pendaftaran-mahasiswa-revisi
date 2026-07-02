<?php
$user = getCurrentUser($pdo);

if ($user['role'] !== 'applicant') {
    jsonResponse(['detail' => 'Only applicants can access these routes'], 403);
}

function getApp($pdo, $userId) {
    $stmt = $pdo->prepare("SELECT a.*, p.name as program_name FROM applications a 
                           LEFT JOIN programs p ON a.program_id = p.id WHERE a.user_id = ?");
    $stmt->execute([$userId]);
    return $stmt->fetch();
}

if ($_SERVER['REQUEST_METHOD'] === 'GET' && preg_match('#^/student/dashboard/?$#', $path)) {
    $app = getApp($pdo, $user['id']);
    jsonResponse([
        'user' => ['id' => $user['id'], 'full_name' => $user['full_name'], 'email' => $user['email']],
        'application' => [
            'status' => $app ? $app['status'] : 'not_started',
            'registration_number' => $app ? $app['registration_number'] : null,
            'program' => $app ? $app['program_name'] : null,
        ],
        'academic' => ['semester' => 1, 'total_courses' => 15, 'total_credits' => 87, 'remaining_credits' => 33, 'gpa' => '3.78'],
        'notifications' => [
            ['title' => 'Lengkapi formulir', 'message' => 'Pastikan data diri dan program studi sudah benar.'],
            ['title' => 'Upload dokumen', 'message' => 'KTP, ijazah/SKL, dan foto wajib diunggah.'],
            ['title' => 'Cek tagihan', 'message' => 'Tagihan registrasi tersedia setelah diterima.'],
        ]
    ]);
}
elseif ($_SERVER['REQUEST_METHOD'] === 'GET' && preg_match('#^/student/billing/?$#', $path)) {
    jsonResponse([
        'student_name' => $user['full_name'],
        'virtual_account' => '1234 5678 9012 3456',
        'total_due' => 8450000,
        'status' => 'unpaid',
        'items' => [
            ['name' => 'Biaya Kuliah Semester 1', 'amount' => 5000000, 'due_date' => 'Jatuh tempo 20 Juli 2026'],
            ['name' => 'Biaya Registrasi Mahasiswa Baru', 'amount' => 2000000, 'due_date' => 'Jatuh tempo 20 Juli 2026'],
            ['name' => 'Dana Pengembangan', 'amount' => 1250000, 'due_date' => 'Jatuh tempo 20 Juli 2026'],
            ['name' => 'Biaya KTM & Jas Almamater', 'amount' => 200000, 'due_date' => 'Jatuh tempo 20 Juli 2026'],
        ]
    ]);
}
elseif ($_SERVER['REQUEST_METHOD'] === 'GET' && preg_match('#^/student/krs/?$#', $path)) {
    $courses = [
        ['code' => 'IF101', 'name' => 'Algoritma dan Pemrograman', 'credits' => 3, 'lecturer' => 'Dosen Pengampu 1', 'schedule' => 'Senin 08.00 - 10.30'],
        ['code' => 'IF102', 'name' => 'Pengantar Teknologi Informasi', 'credits' => 3, 'lecturer' => 'Dosen Pengampu 2', 'schedule' => 'Selasa 09.00 - 11.30'],
        ['code' => 'IF103', 'name' => 'Matematika Diskrit', 'credits' => 3, 'lecturer' => 'Dosen Pengampu 3', 'schedule' => 'Rabu 13.00 - 15.30'],
        ['code' => 'IF104', 'name' => 'Basis Data', 'credits' => 3, 'lecturer' => 'Dosen Pengampu 4', 'schedule' => 'Kamis 10.00 - 12.30'],
        ['code' => 'IF105', 'name' => 'Bahasa Inggris', 'credits' => 2, 'lecturer' => 'Dosen Pengampu 5', 'schedule' => 'Jumat 08.00 - 09.40'],
        ['code' => 'IF106', 'name' => 'Pendidikan Pancasila', 'credits' => 2, 'lecturer' => 'Dosen Pengampu 6', 'schedule' => 'Jumat 10.00 - 11.40'],
    ];
    $selectedCredits = array_reduce($courses, function($carry, $item) { return $carry + $item['credits']; }, 0);
    jsonResponse([
        'semester' => 1, 'max_credits' => 24, 'selected_credits' => $selectedCredits, 'courses' => $courses
    ]);
}
elseif ($_SERVER['REQUEST_METHOD'] === 'GET' && preg_match('#^/student/academic/?$#', $path)) {
    $courses = [
        ['code' => 'IF101', 'name' => 'Algoritma dan Pemrograman', 'credits' => 3, 'grade' => 'A'],
        ['code' => 'IF102', 'name' => 'Pengantar Teknologi Informasi', 'credits' => 3, 'grade' => 'A-'],
        ['code' => 'IF103', 'name' => 'Matematika Diskrit', 'credits' => 3, 'grade' => 'B+'],
        ['code' => 'IF104', 'name' => 'Basis Data', 'credits' => 3, 'grade' => 'A'],
        ['code' => 'IF105', 'name' => 'Bahasa Inggris', 'credits' => 2, 'grade' => 'A'],
    ];
    jsonResponse([
        'gpa' => '3.78',
        'total_credits' => 87,
        'current_courses' => $courses,
        'schedule' => [
            ['course' => 'Algoritma dan Pemrograman', 'day' => 'Senin', 'time' => '08.00 - 10.30', 'room' => 'Lab Komputer 1'],
            ['course' => 'Pengantar Teknologi Informasi', 'day' => 'Selasa', 'time' => '09.00 - 11.30', 'room' => 'Ruang 204'],
            ['course' => 'Matematika Diskrit', 'day' => 'Rabu', 'time' => '13.00 - 15.30', 'room' => 'Ruang 302'],
            ['course' => 'Basis Data', 'day' => 'Kamis', 'time' => '10.00 - 12.30', 'room' => 'Lab Database'],
        ]
    ]);
}
else {
    jsonResponse(['detail' => 'Not Found'], 404);
}
