# Tulha · Pacote de design (Nível 1, enxuto)

Cafeteria gourmet fictícia: café da roça, especialista em cookie.
Referência visual do usuário: pin "Crème Animated Cafe Landing Page" (marrom chocolate, serifa creme, produto central, rótulos pequenos, número de vitrine "01", próximo item à direita).
Pasta de publicação: `tulha/` (index.html + assets/). Revisões e brutos ficam em `review/` (fora, no .gitignore).

## 1. Premissa da marca

Tulha é o paiol onde a fazenda guarda o café colhido. A Tulha da cidade guarda duas coisas: o café de sítio pequeno de Minas, passado no coador de pano, e o forno que tira cookie a cada hora. O site inteiro vende uma ideia: **o que é bom não tem pressa** (o coado leva quatro minutos, o cookie sai quando sai). O elemento assinatura é o **carimbo de saca**: cada item do cardápio é tratado como um lote carimbado ("LOTE 03 · SAFRA 26"), como as sacas de café na tulha.

Desvio declarado: marrom escuro com serifa creme fica, porque é a referência que o usuário escolheu e o mundo material do assunto (café torrado, esmalte creme). O que separa da cara de IA: o vermelho de cereja de café como acento, o carimbo de saca como assinatura, e a ilustração em traço.

## 2. Paleta

```css
:root{
  --canvas:#2a1911;        /* café torrado, nunca preto */
  --panel:#38231a;         /* madeira escura da mesa */
  --accent:#c4472f;        /* cereja de café madura: CTA e ênfase rara */
  --accent-hover:#d65a40;
  --accent-muted:#7a3526;  /* bordas, brilhos, carimbos */
  --gold:#d9a35b;          /* casquinha do cookie, doce de leite */
  --text-secondary:#cdb7a0;
  --text-primary:#f4e8d6;  /* esmalte creme da caneca */
}
```
Valores finais devem ser reamostrados do vídeo aprovado depois do gate.

## 3. Fontes

- Display: Newsreader 400 e 400 itálico (ecoa a serifa do Crème).
- Texto: Hanken Grotesk 400, 500, 600.
- Mono: DM Mono 400 (carimbos, rótulos, preços).

## 4. Mapa de faixas do hero (400vh, pontos de partida)

| Faixa | Intervalo | Momento da filmagem | Texto | Entrada |
|---|---|---|---|---|
| 1 | 0.00 a 0.30 | o café começa a escorrer do coador de pano | kicker "CAFÉ DA ROÇA · COOKIE DE FORNO" / "Café da roça, *passado no pano.*" / "Grão de sítio pequeno de Minas, coado devagar, do jeito que a vó fazia." | deriva para baixo |
| 2 | 0.36 a 0.64 | o fio de café cai, a caneca enche, vapor sobe | "Cada gota *sem pressa.*" / "Água a 92 graus, coador de pano, quatro minutos. É o tempo que o café pede." | desfoque para nítido |
| 3 | 0.72 a 1.00 | repouso: caneca cheia e cookie na mesa de madeira | "E do lado, *o cookie.*" / "Casquinha crocante, miolo mole, chocolate ainda derretendo. Sai do forno a cada hora." / botões "Ver o cardápio" e "Reservar mesa" | subida em etapas |

Ação no centro-direita do quadro; texto na coluna esquerda.

## 5. Hero estático (celular, movimento reduzido)

"Café da roça, *passado no pano.*" / "E do lado, o cookie que sai do forno a cada hora." / "Ver o cardápio" + "Reservar mesa".

## 6. Abaixo da dobra (em ordem)

1. **A casa** (premissa): "Tulha é onde a fazenda guarda o café. A nossa guarda também o forno." + três números: 4 min de coado, 1 fornada por hora, 3 sítios parceiros.
2. **Cookie da vez** (vitrine estilo Crème com 01/06, setas e "a seguir").
3. **Cardápio** com carimbos de lote, abas Cafés / Cookies / Da roça / Para levar, preços em reais.
4. **Momento interativo**: "Passe o seu café", segurar para coar; ao completar revela o coado do dia.
5. **Três jeitos de chegar no cookie quente** (reservar, encomendar a caixa, balcão).
6. **Depoimentos** (fictícios).
7. **Perguntas** nas palavras dos clientes (caro, cookie seco, café especial mesmo, sem reserva, restrições, entrega).
8. **Reserva / encomenda** (formulário, estado de sucesso só em JS: marca fictícia, envio não vai a lugar nenhum).
9. **Rodapé** com aviso de marca fictícia.

## 7. Camada vetorial

Ilustração em traço do coado (coador de pano no mancebo, fio de café, caneca esmaltada, cookie na tábua) que se desenha e enche com o scroll; é também o recuo sem vídeo. Fumaça em nível de sussurro nos títulos. Carimbos SVG. Grão e brilho quente fixos ao fundo, ciclo de 60s.

## 8. Engenharia

Blob com anel, interpolação por dt, seeks travados, DOM por delta, faixas em vh com teste de flick, legibilidade em quatro camadas, cinco portões vivos, completo sem vídeo. Vídeo esperado em `tulha/assets/hero-scrub.mp4` e pôster em `tulha/assets/hero-poster.jpg`; sem eles a ilustração conduz o hero.

## 9. Pendente para a sessão com o Higgsfield completo

- Quadro inicial (16:9, 2k): "A white enamel mug with a thin dark rim on a worn walnut farmhouse table, a cloth coffee filter (coador de pano) hanging on a simple wooden stand above it, centered right of frame, composed as the first moment of a motion where hot coffee will drip and pour straight down into the mug. Warm low window light from the left, late afternoon, soft steam. Palette of roasted coffee brown, cream enamel, golden cookie crust, a touch of ripe coffee-cherry red. A thick chocolate chunk cookie rests on a small wooden board beside the mug. The left third of the frame continues the same table and soft shadowed wall receding in depth. Cinematic, photorealistic, 16:9. No text, no logos, no lettering anywhere."
- Vídeo (6s, 1080p): "One continuous shot, no cuts. Hot coffee drips, then pours in a thin steady stream straight down from the cloth filter into the enamel mug, the camera descending slowly along the stream. The cloth filter sways gently, the coffee surface ripples as the mug fills. Steam drifts and curls, warm light shifts softly. The shot ends at rest: the mug full, steam rising, the chocolate chunk cookie on its board beside it, framed centered right with the table edge low in frame. No text or lettering anywhere."
- Saldo em 08/12/2026: 10 créditos (plano grátis). Consultar get_cost antes; provavelmente insuficiente para imagem + vídeo.

## Gate de texto

Todo texto acima embarca ao pé da letra. A página precisa passar o grep da Fase 9 (zero travessões, zero palavras de estoque) antes de alguém ver.
