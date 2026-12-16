<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    header('Allow: POST');
    echo json_encode(['ok' => false, 'message' => 'Method not allowed.']);
    exit;
}

function clean_header_value(string $value): string
{
    return trim(str_replace(["\r", "\n", "\0"], '', $value));
}

$raw = file_get_contents('php://input');
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
$input = [];

if (str_contains($contentType, 'application/json') && is_string($raw) && $raw !== '') {
    $decoded = json_decode($raw, true);
    if (is_array($decoded)) {
        $input = $decoded;
    }
} else {
    $input = $_POST;
}

// Honeypot check: silently accept spam submissions without sending mail
$honeypot = trim((string)($input['website'] ?? ''));
if ($honeypot !== '') {
    echo json_encode(['ok' => true, 'message' => 'Thank you. Your message has been received.']);
    exit;
}

$name = clean_header_value((string)($input['name'] ?? ''));
$email = clean_header_value((string)($input['email'] ?? ''));
$phone = clean_header_value((string)($input['phone'] ?? ''));
$topic = clean_header_value((string)($input['topic'] ?? ($input['subject'] ?? 'General enquiry')));
$message = trim((string)($input['message'] ?? ''));

$errors = [];
if ($name === '') {
    $errors['name'] = 'Name is required.';
}
if ($email === '' || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    $errors['email'] = 'A valid email address is required.';
}
if (strlen($message) < 10) {
    $errors['message'] = 'Message must be at least 10 characters.';
}

if ($errors !== []) {
    http_response_code(400);
    echo json_encode([
        'ok' => false,
        'message' => reset($errors),
        'errors' => $errors,
    ]);
    exit;
}

$to = getenv('YIM_CONTACT_EMAIL') ?: 'info@yim.org.za';
$fromAddress = getenv('YIM_FROM_EMAIL') ?: 'noreply@yim.org.za';
$subject = 'YIM Website Enquiry: ' . ($topic !== '' ? $topic : 'General');

$bodyLines = [
    'New website enquiry for Yakha Ikusasa Manje',
    str_repeat('-', 44),
    'Name: ' . $name,
    'Email: ' . $email,
    'Phone: ' . ($phone !== '' ? $phone : 'Not provided'),
    'Topic: ' . $topic,
    '',
    'Message:',
    $message,
];
$body = implode("\r\n", $bodyLines);

$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'From: YIM Website <' . $fromAddress . '>',
    'Reply-To: ' . $name . ' <' . $email . '>',
    'X-Mailer: PHP/' . PHP_VERSION,
];

$sent = @mail($to, $subject, $body, implode("\r\n", $headers));

if ($sent) {
    echo json_encode([
        'ok' => true,
        'message' => 'Thank you. Your message has been sent to the YIM team.',
    ]);
    exit;
}

http_response_code(503);
echo json_encode([
    'ok' => false,
    'message' => 'This server cannot send mail directly right now. Please use the email link below.',
]);
