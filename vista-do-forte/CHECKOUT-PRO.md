# Checkout Pro (Mercado Pago) · Vista do Forte

O formulário de agendamento pode cobrar um **sinal de reserva por pessoa** pelo
Checkout Pro do Mercado Pago (Pix, cartão e boleto). Enquanto o servidor não está
configurado, o formulário continua funcionando como antes, abrindo o agendamento
pelo Instagram ou WhatsApp.

## Como funciona

1. O visitante preenche o formulário. `assets/app.js` envia os dados para
   `api/checkout.php`.
2. O servidor valida tudo de novo (dia, segunda fechada, manhã só no fim de
   semana, 1 a 20 pessoas), **calcula o valor ele mesmo**, grava o pedido em
   `data/` e cria a preferência na API do Mercado Pago.
3. O visitante paga no Mercado Pago e volta para `pagamento.html`.
4. O Mercado Pago avisa `api/webhook.php`. O webhook confere a assinatura
   `x-signature`, busca o pagamento na API e só então marca o pedido como pago,
   conferindo valor e moeda.
5. `pagamento.html` consulta `api/status.php` e mostra o resultado. Se o
   webhook atrasar, ele confirma o pagamento direto na API.

| Arquivo | Para que serve |
|---|---|
| `api/config.example.php` | Modelo da configuração. Copie para `api/config.php`. |
| `api/checkout.php` | `GET`: diz se o pagamento está ativo e o preço. `POST`: cria a preferência. |
| `api/webhook.php` | Recebe as notificações de pagamento. |
| `api/status.php` | Status do pedido para a página de retorno. |
| `api/lib.php` | Funções compartilhadas (chamada à API, pedidos). |
| `pagamento.html` | Página de retorno: pago, pendente, recusado. |
| `data/` | Pedidos gravados, um JSON por pedido. Bloqueado por `.htaccess`. |

## Configurar

1. **PHP 8.1 ou mais novo** com `curl` (cPanel > Selecionar versão do PHP).
2. Copie `api/config.example.php` para `api/config.php` e preencha:
   - `access_token`: em [Suas integrações](https://www.mercadopago.com.br/developers/panel/app)
     > sua aplicação > Credenciais. Para testar, use a credencial de um
     **usuário de teste vendedor**.
   - `site_url`: o endereço `https://` onde esta pasta fica no ar, sem barra no fim.
   - `preco_por_pessoa`: o valor do sinal, em reais.
3. Em Suas integrações > **Webhooks**, cadastre
   `https://SEU-DOMINIO/api/webhook.php`, marque o evento **Pagamentos** e copie a
   **assinatura secreta** para `webhook_secret`.
4. Envie a pasta para a hospedagem. A pasta `data/` precisa poder ser gravada
   pelo PHP. Se puder, aponte `pasta_pedidos` para fora de `public_html`.
5. `api/config.php` nunca vai para o git (está no `.gitignore`).

## Testar antes de cobrar de verdade

- Crie um usuário de teste **vendedor** e um **comprador** em Suas integrações >
  Contas de teste. Use a credencial do vendedor no `config.php`.
- Pague logado como o comprador de teste, com os
  [cartões de teste](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro/additional-content/your-integrations/test/cards).
  O nome do titular decide o resultado: `APRO` aprova, `OTHE` recusa,
  `CONT` deixa pendente.
- Na página do webhook, use **Simular notificação** para conferir a assinatura.

## Ir para produção

Troque o `access_token` pela credencial de produção da conta da cafeteria e
cadastre o webhook também no modo produção. O dinheiro cai na conta dona da
credencial.

## Ver os pedidos

Cada pedido é um arquivo `data/vf-....json` com nome, dia, pessoas, total e
status (`aguardando`, `pendente`, `pago`, `recusado`, `estornado` ou
`divergente`). O pagamento correspondente aparece também em Atividades, no
Mercado Pago, com a mesma referência (`external_reference`).
