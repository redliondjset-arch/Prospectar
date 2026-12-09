<?php
// Copie este arquivo para config.php (no mesmo diretório) e preencha.
// config.php fica fora do git. Nunca publique o access token.
return [
    // Credencial do Mercado Pago (Suas integrações > Credenciais).
    // Para testes, use a credencial de um usuário de teste vendedor.
    // Se a variável de ambiente MP_ACCESS_TOKEN existir, ela tem prioridade.
    'access_token'     => 'COLE-AQUI-O-ACCESS-TOKEN',

    // Assinatura secreta dos webhooks (Suas integrações > Webhooks).
    // Com ela vazia, o webhook não valida a assinatura, mas ainda confirma
    // cada pagamento direto na API do Mercado Pago antes de marcar como pago.
    'webhook_secret'   => '',

    // Endereço público onde a pasta vista-do-forte fica no ar, sem barra no fim.
    // Precisa ser https para o retorno automático e o webhook funcionarem.
    'site_url'         => 'https://SEU-DOMINIO',

    // O que se cobra: sinal de reserva por pessoa, em reais.
    'preco_por_pessoa' => 10.00,
    'titulo_item'      => 'Sinal de reserva · Vista do Forte',
    'max_pessoas'      => 20,

    // Texto na fatura do cartão (até 13 caracteres, sem acentos).
    'descritor_fatura' => 'VISTADOFORTE',

    // Quantos minutos o link de pagamento fica válido.
    'validade_minutos' => 60,

    // Onde os pedidos ficam gravados. O padrão é ../data, protegido por .htaccess.
    // Se puder, aponte para uma pasta fora de public_html.
    'pasta_pedidos'    => __DIR__ . '/../data',
];
