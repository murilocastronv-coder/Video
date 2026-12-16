'use strict';

const productPath = '/cartas/baralho-fisico';
const sampleCards = [
  { path: '/cartas/carta-1.webp', title: 'Kael' },
  { path: '/cartas/carta-2.webp', title: 'Vorak' },
  { path: '/cartas/carta-3.webp', title: 'Guardião do Templo' },
  { path: '/cartas/carta-4.webp', title: 'Centelha do Sol' },
];
const cents = (value, fallback) => /^(?:[1-9]\d{0,6})$/.test(value ?? '') ? Number(value) : fallback;
const euro = (value) => new Intl.NumberFormat('pt-BR', {style:'currency',currency:'EUR'}).format(value / 100);
const format = () => ({
  deck: cents(process.env.PHYSICAL_DECK_PRICE_EUR_CENTS, 2490),
  shippingBrazil: cents(process.env.PHYSICAL_DECK_BRAZIL_SHIPPING_EUR_CENTS, 1050),
  shippingBrazilSingle: cents(process.env.PHYSICAL_SINGLE_BRAZIL_SHIPPING_EUR_CENTS, 890),
  rarity: [
    ['Básica', cents(process.env.PHYSICAL_CARD_BASIC_EUR_CENTS, 290)],
    ['Rara', cents(process.env.PHYSICAL_CARD_RARE_EUR_CENTS, 390)],
    ['Épica', cents(process.env.PHYSICAL_CARD_EPIC_EUR_CENTS, 590)],
    ['Lendária', cents(process.env.PHYSICAL_CARD_LEGENDARY_EUR_CENTS, 790)],
  ],
});

function homePromo() {
  const {deck} = format();
  return `<section class="section" id="baralho-fisico" aria-labelledby="baralho-fisico-titulo">
<div class="section-head"><div><span class="eyebrow">Coleção física · Envio ao Brasil em preparação</span>
<h2 id="baralho-fisico-titulo">Baralho físico das Crônicas</h2><p class="muted">12 cartas impressas de Crônicas do Sol Partido. Não é um download.</p></div></div>
<div class="solpanel"><h3>Da tela para a sua coleção</h3>
<p>Veja uma amostra da arte do baralho e o preço estimado de entrega com rastreio, da França para o Brasil.</p>
<p><strong>${euro(deck)} por baralho</strong> <span class="muted">· Preço estimado, frete à parte</span></p>
<a class="btn" href="${productPath}">Ver baralho físico e frete</a></div>
</section>`;
}

function productPage() {
  const { deck, shippingBrazil, shippingBrazilSingle, rarity } = format();
  const rarityLines = rarity.map(([name, value]) => `<div class="line"><dt>${name}</dt><dd>${euro(value)}</dd></div>`).join('');
  const figures = sampleCards.map(({ path, title }) =>
    `<figure><img src="${path}" alt="Arte da carta de ${title}" width="360" height="504" decoding="async"><figcaption>${title}</figcaption></figure>`
  ).join('');
  return `<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,follow">
<title>Baralho físico das Crônicas | Murilo Arts &amp; Studios</title>
<meta name="description" content="Conheça o baralho físico de Crônicas do Sol Partido: 12 cartas colecionáveis e estimativa de frete com rastreio da França para o Brasil.">
<style>
:root{color-scheme:dark;--bg:#0e1020;--card:#1b2033;--edge:#3b4158;--gold:#ffce85;--fg:#f8f2e9;--muted:#c5c6d3}
*{box-sizing:border-box}body{margin:0;color:var(--fg);background:radial-gradient(ellipse at 70% 8%,#2d2344,transparent 58%),var(--bg);font:16px/1.53 system-ui,sans-serif}
main,header,footer{max-width:1080px;padding:0 24px;margin:auto}header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:24px;padding-bottom:24px;border-bottom:1px solid var(--edge)}a{color:var(--gold);text-underline-offset:.2em}
header strong{letter-spacing:.025em}h1,h2,p{margin:0 0 .65rem}h1{font-size:clamp(2rem,4.7vw,3.8rem);line-height:1.04;letter-spacing:-.043em}h2{font-size:1.35rem}.hero{padding-block:42px 25px}.tag{color:var(--gold);font-size:.77rem;letter-spacing:.1em;font-weight:750;text-transform:uppercase}.hero p:not(.tag){max-width:50ch}
.grid{display:grid;grid-template-columns:1.05fr .95fr;gap:24px}.panel{background:var(--card);border:1px solid var(--edge);border-radius:18px;padding:22px;min-width:0}.samples{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:20px}figure{margin:0;text-align:center}img{width:100%;height:auto;display:block;border-radius:8px}figcaption{font-size:.72rem;margin-top:5px;color:var(--muted)}
dl{margin:16px 0}.line{display:flex;justify-content:space-between;gap:12px;padding:9px 0}.line dt{color:var(--muted)}dd{margin:0;font-weight:700;white-space:nowrap}.total{border-top:1px solid var(--edge);font-size:1.12rem}.total dt,.total dd{color:var(--gold)}.fine{font-size:.9rem;color:var(--muted)}.status{margin-top:16px;padding:12px;border:1px dashed #aa8350;border-radius:10px;color:var(--gold);font-weight:700}.customs{margin-top:14px}.singles{margin-top:24px;max-width:680px}.footer{padding-top:27px;padding-bottom:40px;color:var(--muted)}a:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
@media(max-width:770px){.grid{grid-template-columns:1fr}main,header,footer{padding-inline:16px}.hero{padding-top:33px}.panel{padding:16px}}
</style></head>
<body><header><strong>Murilo Arts &amp; Studios</strong><a href="/#baralho-fisico">Voltar ao site</a></header>
<main><div class="hero"><p class="tag">Crônicas do Sol Partido · Edição física</p>
<h1>Baralho físico das Crônicas</h1>
<p>Uma edição de <strong>12 cartas impressas</strong> inspirada na série. Para colecionar e receber em casa. Este produto é separado do pack digital e do jogo online.</p></div>
<div class="grid">
<section class="panel"><h2>Uma amostra da coleção</h2><p class="fine">Artes já disponíveis na série. A seleção final das 12 cartas ainda está em preparação.</p><div class="samples">${figures}</div></section>
<section class="panel"><h2>Estimativa para o Brasil</h2><dl>
<div class="line"><dt>1 baralho físico</dt><dd>${euro(deck)}</dd></div>
<div class="line"><dt>Frete estimado com rastreio</dt><dd>${euro(shippingBrazil)}</dd></div>
<div class="line total"><dt>Total estimado</dt><dd>${euro(deck+shippingBrazil)}</dd></div>
</dl><p class="fine">Envio da França para o Brasil. Estimativa para 1 baralho já embalado, com peso total de até 100 g. Não é uma cotação para vários baralhos.</p>
<p class="fine customs">Tributos brasileiros não incluídos. Se aplicáveis, são cobrados na chegada. O CPF do destinatário é necessário para o despacho; esta página não solicita CPF.</p>
<p class="status">Venda ainda não aberta</p><p class="fine">O preço, o peso embalado e o prazo de envio serão confirmados antes da abertura da venda. Não há checkout nem cobrança para esta edição.</p></section>
</div>
<section class="panel singles" aria-labelledby="avulsas-titulo"><h2 id="avulsas-titulo">Cartas físicas avulsas</h2>
<p class="fine">Preços estimados por carta. A proposta é escolher a carta individualmente, sem pacotes aleatórios. A seleção de cartas e as respectivas raridades ainda serão confirmadas.</p>
<dl aria-label="Preço estimado por raridade">${rarityLines}</dl>
<p class="fine">Frete estimado com rastreio ao Brasil: <strong>${euro(shippingBrazilSingle)}</strong> para o envio de uma carta, com peso total embalado de até 50 g. Tributos brasileiros não incluídos.</p>
<p class="status">Cartas avulsas também em preparação</p></section>
</main><footer class="footer"><a href="/#cartas">Ver a coleção digital da série</a></footer></body></html>`;
}

module.exports = { homePromo, productPage, productPath };
