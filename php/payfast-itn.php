<?php
declare(strict_types=1);

/**
 * PayFast Instant Transaction Notification (ITN) receiver.
 *
 * Configure `payfast.notifyUrl` in js/config.js to point to this endpoint
 * when deploying on a PHP host. Optionally set PAYFAST_PASSPHRASE and
 * PAYFAST_SANDBOX=false in the server environment.
 */

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    header('Allow: POST');
    exit('Method Not Allowed');
}

$rawBody = file_get_contents('php://input');
if ($rawBody === false || $rawBody === '') {
    http_response_code(400);
    exit('Empty payload');
}

$data = [];
parse_str($rawBody, $data);

$receivedSignature = isset($data['signature']) ? (string)$data['signature'] : '';
unset($data['signature']);

$passphrase = getenv('PAYFAST_PASSPHRASE') ?: '';
$paramParts = [];
foreach ($data as $key => $val) {
    $paramParts[] = $key . '=' . urlencode(trim((string)$val));
}
$paramString = implode('&', $paramParts);
if ($passphrase !== '') {
    $paramString .= '&passphrase=' . urlencode(trim($passphrase));
}
$expectedSignature = md5($paramString);

if ($receivedSignature === '' || !hash_equals($expectedSignature, $receivedSignature)) {
    http_response_code(400);
    error_log('PayFast ITN signature mismatch');
    exit('Invalid signature');
}

$isSandbox = strtolower((string)(getenv('PAYFAST_SANDBOX') ?: 'true')) !== 'false';
$validateUrl = $isSandbox
    ? 'https://sandbox.payfast.co.za/eng/query/validate'
    : 'https://www.payfast.co.za/eng/query/validate';

$valid = false;
if (function_exists('curl_init')) {
    $ch = curl_init($validateUrl);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $paramString,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_SSL_VERIFYPEER => true,
    ]);
    $res = curl_exec($ch);
    curl_close($ch);
    $valid = is_string($res) && trim($res) === 'VALID';
} else {
    $ctx = stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => "Content-Type: application/x-www-form-urlencoded\r\n",
            'content' => $paramString,
            'timeout' => 15,
        ],
    ]);
    $res = @file_get_contents($validateUrl, false, $ctx);
    $valid = is_string($res) && trim($res) === 'VALID';
}

if (!$valid) {
    http_response_code(400);
    error_log('PayFast ITN server validation failed');
    exit('Validation failed');
}

$paymentStatus = (string)($data['payment_status'] ?? 'UNKNOWN');
$pfPaymentId = (string)($data['pf_payment_id'] ?? '');
$amountGross = (string)($data['amount_gross'] ?? '0.00');
error_log(sprintf('PayFast ITN verified: id=%s status=%s gross=%s', $pfPaymentId, $paymentStatus, $amountGross));

http_response_code(200);
echo 'OK';
