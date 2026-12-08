/* Medição dos contatos pelo WhatsApp.
   1) Toda mensagem leva no final "(ref. site: ...)", dizendo de qual botão o cliente veio.
   2) Se os códigos abaixo forem preenchidos, cada clique também é contado no Meta e no Google. */
(() => {
  "use strict";
  const MEDICAO = {
    metaPixel: "", /* ID do Pixel do Meta (somente números) */
    ga4: ""        /* ID do Google Analytics 4 (começa com G-) */
  };

  /* A ordem importa: vale o primeiro seletor que combinar */
  const ORIGENS = [
    [".saida", "oferta de saida"],
    [".br3d-painel", "mapa do brasil"],
    [".tmap-quote", "telas marcadas"],
    [".tmap-card", "mapa"],
    [".ajuda-painel", "duvidas"],
    [".screen-price-link", "preco da tela"],
    [".screen-whatsapp", "pagina da tela"],
        [".faq-section", "perguntas frequentes"],
    ["footer", "rodape"],
    [".quote-section, #orcamento", "fale conosco"]
  ];

  if (MEDICAO.metaPixel) {
    const fbq = window.fbq = function () { fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments); };
    fbq.queue = []; fbq.loaded = true; fbq.version = "2.0"; window._fbq = fbq;
    document.head.append(Object.assign(document.createElement("script"), { async: true, src: "https://connect.facebook.net/en_US/fbevents.js" }));
    fbq("init", MEDICAO.metaPixel);
    fbq("track", "PageView");
  }
  if (MEDICAO.ga4) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    document.head.append(Object.assign(document.createElement("script"), { async: true, src: "https://www.googletagmanager.com/gtag/js?id=" + MEDICAO.ga4 }));
    window.gtag("js", new Date());
    window.gtag("config", MEDICAO.ga4);
  }

  const count = origem => {
    if (window.fbq) window.fbq("track", "Contact", { content_name: origem });
    if (window.gtag) window.gtag("event", "whatsapp_click", { origem });
  };

  const mark = (href, origem) => {
    const url = new URL(href, location.href);
    const text = url.searchParams.get("text") || "Olá! Vim pelo site da Container LED.";
    if (text.includes("(ref. site:")) return url.href;
    /* encodeURIComponent: o WhatsApp não entende "+" como espaço em todos os aparelhos */
    return url.origin + url.pathname + "?text=" + encodeURIComponent(text + "\n\n(ref. site: " + origem + ")");
  };

  const onLink = event => {
    const link = event.target.closest && event.target.closest('a[href*="wa.me/"]');
    if (!link) return;
    const origem = (ORIGENS.find(([selector]) => link.closest(selector)) || [0, "botao do site"])[1];
    link.href = mark(link.href, origem);
    count(origem);
  };
  document.addEventListener("click", onLink, true);
  document.addEventListener("auxclick", onLink, true);

  /* O formulário abre o WhatsApp por código, sem link */
  const open = window.open;
  window.open = function (href, ...rest) {
    if (typeof href === "string" && href.startsWith("https://wa.me/")) {
      const origem = decodeURIComponent(href).includes("Montador de painel") ? "montador de painel" : "formulario";
      count(origem);
      href = mark(href, origem);
    }
    return open.call(window, href, ...rest);
  };
})();
