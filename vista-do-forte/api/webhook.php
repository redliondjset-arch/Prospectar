<?php
// Recebe as notificações do Mercado Pago (Webhooks, evento "Pagamentos").
// Configure em Suas integrações > Webhooks com a URL:
//   https://SEU-DOMINIO/api/webhook.php
declare(strict_types=1);
require __DIR__ . '/lib.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') responder(405, ['erro' => 'Método não permitido.']);
$cfg = config();

$corpo = json_decode((string)file_get_contents('php://input'), true) ?: [];
$tipo  = (string)($_GET['type'] ?? $_GET['topic'] ?? $corpo['type'] ?? $corpo['topic'] ?? '');
$id    = (string)($_GET['data_id'] ?? $_GET['data.id'] ?? $corpo['data']['id'] ?? $_GET['id'] ?? '');

// Validação da assinatura x-signature: HMAC-SHA256 de
// "id:<data.id>;request-id:<x-request-id>;ts:<ts>;" com a assinatura secreta.
$segredo = (string)($cfg['webhook_secret'] ?? '');
if ($segredo !== '') {
    $assinatura = (string)($_SERVER['HTTP_X_SIGNATURE'] ?? '');
    $requestId  = (string)($_SERVER['HTTP_X_REQUEST_ID'] ?? '');
    $partes = [];
    foreach (explode(',', $assinatura) as $p) {
        [$k, $v] = array_pad(explode('=', trim($p), 2), 2, '');
        $partes[$k] = $v;
    }
    $ts = $partes['ts'] ?? '';
    $v1 = $partes['v1'] ?? '';
    // O id da URL (data.id) é o que entra no manifesto; alfanuméricos vão em minúsculas.
    $idAssinado = (string)($_GET['data_id'] ?? $_GET['data.id'] ?? $id);
    if (ctype_alnum($idAssinado)) $idAssinado = strtolower($idAssinado);
    $manifesto = '';
    if ($idAssinado !== '') $manifesto .= "id:$idAssinado;";
    if ($requestId !== '')  $manifesto .= "request-id:$requestId;";
    if ($ts !== '')         $manifesto .= "ts:$ts;";
    $esperado = hash_hmac('sha256', $manifesto, $segredo);
    if ($ts === '' || $v1 === '' || !hash_equals($esperado, $v1)) {
        error_log('[mercadopago] webhook com assinatura inválida');
        responder(401, ['erro' => 'Assinatura inválida.']);
    }
}

// Só pagamentos interessam. Outros eventos recebem 200 para não serem reenviados.
if ($tipo !== 'payment' || $id === '') responder(200, ['ok' => true, 'ignorado' => true]);

// O status vem sempre da API, nunca do corpo da notificação.
$pedido = sincronizar_pagamento($id);
if ($pedido) error_log("[mercadopago] pedido {$pedido['ref']}: {$pedido['status']}");

responder(200, ['ok' => true]);
