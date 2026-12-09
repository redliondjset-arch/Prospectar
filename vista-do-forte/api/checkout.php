<?php
// GET:  informa se o pagamento está ativo e o preço por pessoa.
// POST: valida o pedido, cria a preferência do Checkout Pro e devolve o link.
declare(strict_types=1);
require __DIR__ . '/lib.php';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (!configurado()) responder(200, ['ativo' => false]);
    $cfg = config();
    responder(200, [
        'ativo'            => true,
        'preco_por_pessoa' => (float)$cfg['preco_por_pessoa'],
        'moeda'            => 'BRL',
    ]);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') responder(405, ['erro' => 'Método não permitido.']);
if (!configurado()) responder(503, ['erro' => 'Pagamento ainda não configurado.']);
$cfg = config();

$in = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($in)) responder(400, ['erro' => 'Pedido inválido.']);

// Campo invisível: só robôs preenchem.
if (!empty($in['site'])) responder(400, ['erro' => 'Pedido inválido.']);

$nome    = trim(preg_replace('/\s+/u', ' ', (string)($in['nome'] ?? '')));
$email   = trim((string)($in['email'] ?? ''));
$data    = (string)($in['data'] ?? '');
$pessoas = filter_var($in['pessoas'] ?? null, FILTER_VALIDATE_INT);
$periodo = (string)($in['periodo'] ?? '');

$erros = [];
if ($nome === '' || mb_strlen($nome) > 80) $erros[] = 'Informe seu nome.';
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) $erros[] = 'O e-mail parece incorreto.';
$dia = DateTimeImmutable::createFromFormat('!Y-m-d', $data);
$hoje = new DateTimeImmutable('today');
if (!$dia || $dia->format('Y-m-d') !== $data) {
    $erros[] = 'Escolha o dia da visita.';
} elseif ($dia < $hoje) {
    $erros[] = 'Escolha um dia a partir de hoje.';
} elseif ($dia > $hoje->modify('+180 days')) {
    $erros[] = 'Escolha um dia nos próximos seis meses.';
} elseif ($dia->format('N') === '1') {
    $erros[] = 'Às segundas a cafeteria fica fechada.';
}
$max = (int)$cfg['max_pessoas'];
if ($pessoas === false || $pessoas < 1 || $pessoas > $max) $erros[] = "Informe de 1 a $max pessoas.";
if (!in_array($periodo, PERIODOS, true)) $erros[] = 'Escolha o melhor momento.';
elseif ($periodo === PERIODOS[2] && $dia && !in_array($dia->format('N'), ['6', '7'], true)) {
    $erros[] = 'O horário da manhã é só aos sábados e domingos.';
}
if ($erros) responder(422, ['erro' => $erros[0], 'erros' => $erros]);

$preco = round((float)$cfg['preco_por_pessoa'], 2);
$total = round($preco * $pessoas, 2);
$ref   = nova_ref();
$diaTxt = $dia->format('d/m/Y');
$site  = $cfg['site_url'];
$https = str_starts_with($site, 'https://');

$preferencia = [
    'items' => [[
        'id'          => 'sinal-visita',
        'title'       => (string)$cfg['titulo_item'],
        'description' => "Visita em $diaTxt · $periodo",
        'category_id' => 'services',
        'quantity'    => $pessoas,
        'currency_id' => 'BRL',
        'unit_price'  => $preco,
    ]],
    'payer' => array_filter(['name' => $nome, 'email' => $email ?: null]),
    'back_urls' => [
        'success' => "$site/pagamento.html",
        'pending' => "$site/pagamento.html",
        'failure' => "$site/pagamento.html",
    ],
    'external_reference'   => $ref,
    'statement_descriptor' => substr((string)$cfg['descritor_fatura'], 0, 13),
    'expires'              => true,
    'expiration_date_from' => date('Y-m-d\TH:i:s.000P'),
    'expiration_date_to'   => date('Y-m-d\TH:i:s.000P', time() + 60 * (int)$cfg['validade_minutos']),
    'metadata' => ['data_visita' => $data, 'pessoas' => $pessoas, 'periodo' => $periodo],
];
if ($https) {
    // O Mercado Pago só aceita retorno automático e webhook em endereço https.
    $preferencia['auto_return'] = 'approved';
    $preferencia['notification_url'] = "$site/api/webhook.php?source_news=webhooks";
}

[$st, $resp] = mp('POST', '/checkout/preferences', $preferencia, ['X-Idempotency-Key: ' . $ref]);
if ($st !== 201 || empty($resp['init_point'])) {
    error_log('[mercadopago] falha ao criar preferência: HTTP ' . $st . ' ' . json_encode($resp));
    responder(502, ['erro' => 'Não conseguimos abrir o pagamento agora. Tente de novo em instantes.']);
}

gravar_pedido([
    'ref'           => $ref,
    'status'        => 'aguardando',
    'criado_em'     => date('c'),
    'nome'          => $nome,
    'email'         => $email,
    'data'          => $data,
    'pessoas'       => $pessoas,
    'periodo'       => $periodo,
    'preco'         => $preco,
    'total'         => $total,
    'preferencia_id'=> (string)$resp['id'],
]);

responder(201, ['ref' => $ref, 'total' => $total, 'url' => $resp['init_point']]);
