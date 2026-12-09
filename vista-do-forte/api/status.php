<?php
// Consulta usada pela página de retorno: GET ?ref=vf-...&payment_id=123
// Se vier payment_id, o status é confirmado na API antes de responder,
// assim a página fica certa mesmo que o webhook ainda não tenha chegado.
declare(strict_types=1);
require __DIR__ . '/lib.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') responder(405, ['erro' => 'Método não permitido.']);
$ref = (string)($_GET['ref'] ?? '');
$pedido = ler_pedido($ref);
if (!$pedido) responder(404, ['erro' => 'Pedido não encontrado.']);

$paymentId = (string)($_GET['payment_id'] ?? '');
if ($paymentId !== '' && $pedido['status'] !== 'pago') {
    $atual = sincronizar_pagamento($paymentId);
    // Só aceita se o pagamento for deste pedido.
    if ($atual && $atual['ref'] === $ref) $pedido = $atual;
}

$primeiroNome = explode(' ', $pedido['nome'])[0];
responder(200, [
    'status'  => $pedido['status'],
    'nome'    => $primeiroNome,
    'data'    => $pedido['data'],
    'pessoas' => $pedido['pessoas'],
    'periodo' => $pedido['periodo'],
    'total'   => $pedido['total'],
]);
