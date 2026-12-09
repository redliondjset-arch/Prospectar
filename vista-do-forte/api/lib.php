<?php
// Funções compartilhadas pelos endpoints do Checkout Pro.
declare(strict_types=1);

date_default_timezone_set('America/Sao_Paulo');

// MP_API_BASE só serve para apontar a um servidor de testes local.
define('MP_API', getenv('MP_API_BASE') ?: 'https://api.mercadopago.com');
const PERIODOS = [
    'Tarde, das 14h às 17h',
    'Pôr do sol, das 17h às 20h',
    'Manhã de fim de semana, a partir das 10h',
];

function config(): array
{
    static $cfg = null;
    if ($cfg !== null) return $cfg;
    $file = __DIR__ . '/config.php';
    if (!is_file($file)) responder(503, ['erro' => 'Pagamento ainda não configurado.']);
    $cfg = require $file;
    $env = getenv('MP_ACCESS_TOKEN');
    if ($env) $cfg['access_token'] = $env;
    $cfg['site_url'] = rtrim((string)$cfg['site_url'], '/');
    return $cfg;
}

function configurado(): bool
{
    $file = __DIR__ . '/config.php';
    if (!is_file($file)) return false;
    $cfg = config();
    return !empty($cfg['access_token']) && !str_starts_with($cfg['access_token'], 'COLE-AQUI');
}

function responder(int $status, array $corpo): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($corpo, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/** Chama a API do Mercado Pago. Devolve [status HTTP, corpo decodificado]. */
function mp(string $metodo, string $caminho, ?array $corpo = null, array $extras = []): array
{
    $ch = curl_init(MP_API . $caminho);
    $headers = array_merge([
        'Authorization: Bearer ' . config()['access_token'],
        'Content-Type: application/json',
        'Accept: application/json',
    ], $extras);
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST  => $metodo,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => $headers,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT        => 20,
    ]);
    if ($corpo !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($corpo, JSON_UNESCAPED_UNICODE));
    $resp = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $erro = curl_error($ch);
    curl_close($ch);
    if ($resp === false) {
        error_log('[mercadopago] falha de rede: ' . $erro);
        return [0, null];
    }
    return [$status, json_decode((string)$resp, true)];
}

/* ---------- pedidos, um arquivo JSON por referência ---------- */

function ref_valida(string $ref): bool
{
    return (bool)preg_match('/^vf-[a-f0-9]{20}$/', $ref);
}

function nova_ref(): string
{
    return 'vf-' . bin2hex(random_bytes(10));
}

function arquivo_pedido(string $ref): string
{
    $dir = rtrim((string)config()['pasta_pedidos'], '/');
    if (!is_dir($dir)) mkdir($dir, 0750, true);
    return $dir . '/' . $ref . '.json';
}

function ler_pedido(string $ref): ?array
{
    if (!ref_valida($ref)) return null;
    $f = arquivo_pedido($ref);
    if (!is_file($f)) return null;
    $dados = json_decode((string)file_get_contents($f), true);
    return is_array($dados) ? $dados : null;
}

function gravar_pedido(array $pedido): void
{
    $f = arquivo_pedido($pedido['ref']);
    $tmp = $f . '.' . bin2hex(random_bytes(4)) . '.tmp';
    file_put_contents($tmp, json_encode($pedido, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX);
    rename($tmp, $f);
}

/**
 * Busca o pagamento na API e aplica ao pedido. É a única forma de um pedido
 * mudar de status: nada vindo do navegador ou do corpo do webhook é confiado.
 * Devolve o pedido atualizado, ou null se o pagamento não pertence a um pedido.
 */
function sincronizar_pagamento(string $paymentId): ?array
{
    if (!preg_match('/^\d{1,20}$/', $paymentId)) return null;
    [$st, $pg] = mp('GET', '/v1/payments/' . $paymentId);
    if ($st !== 200 || !is_array($pg)) {
        error_log("[mercadopago] pagamento $paymentId não encontrado (HTTP $st)");
        return null;
    }
    $ref = (string)($pg['external_reference'] ?? '');
    $pedido = ler_pedido($ref);
    if (!$pedido) return null;

    $status = match ($pg['status'] ?? '') {
        'approved'                      => 'pago',
        'pending', 'in_process', 'authorized' => 'pendente',
        'rejected', 'cancelled'         => 'recusado',
        'refunded', 'charged_back'      => 'estornado',
        default                         => 'pendente',
    };

    // Um pagamento aprovado só conta se for do valor e da moeda do pedido.
    $valorOk = abs((float)($pg['transaction_amount'] ?? 0) - (float)$pedido['total']) < 0.01
        && ($pg['currency_id'] ?? '') === 'BRL';
    if ($status === 'pago' && !$valorOk) {
        error_log("[mercadopago] valor divergente no pedido $ref, pagamento $paymentId");
        $status = 'divergente';
    }

    // Um pedido pago não volta a pendente ou recusado por outra tentativa.
    if ($pedido['status'] === 'pago' && in_array($status, ['pendente', 'recusado'], true)
        && (string)($pedido['pagamento_id'] ?? '') !== $paymentId) {
        return $pedido;
    }

    $pedido['status'] = $status;
    $pedido['pagamento_id'] = $paymentId;
    $pedido['status_mp'] = (string)($pg['status'] ?? '');
    $pedido['status_detalhe'] = (string)($pg['status_detail'] ?? '');
    $pedido['meio'] = (string)($pg['payment_method_id'] ?? '');
    $pedido['atualizado_em'] = date('c');
    gravar_pedido($pedido);
    return $pedido;
}
