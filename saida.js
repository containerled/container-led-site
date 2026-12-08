/* Oferta de saída: dois caminhos para o WhatsApp.
   Textos e número ficam aqui em cima para serem fáceis de trocar. */
(() => {
  "use strict";
  const WHATSAPP = "5534999259499";
  const OFERTA = {
    alerta: "ESPERE! NÃO SAIA AINDA",
    titulo: "Seu concorrente adoraria que você fechasse esta página",
    texto: "Peça agora pelo WhatsApp o seu <strong>DESCONTO EXCLUSIVO</strong> de quem veio pelo site. O que você procura?",
    caminhos: [
      { selo: "PUBLICIDADE", titulo: "Quero anunciar minha marca", gancho: "Apareça nas telas de Uberlândia. Quem é visto, é lembrado!", botao: "PEGAR MEU DESCONTO EM PUBLICIDADE", mensagem: "Olá! Vi a oferta no site e quero o DESCONTO EXCLUSIVO para ANUNCIAR nas telas da Container LED." },
      { selo: "PAINEL DE LED", titulo: "Quero comprar uma tela de LED", gancho: "Sua própria vitrine ligada, chamando cliente todos os dias.", botao: "PEGAR MEU DESCONTO NO PAINEL", mensagem: "Olá! Vi a oferta no site e quero o DESCONTO EXCLUSIVO para COMPRAR uma TELA DE LED." }
    ],
    recusar: "Não, obrigado. Prefiro sair sem o desconto."
  };

  const KEY = "containerLedOfertaSaida";
  const seen = () => { try { return sessionStorage.getItem(KEY) === "1"; } catch { return false; } };
  const remember = () => { try { sessionStorage.setItem(KEY, "1"); } catch { /* sem armazenamento: vale só nesta página */ } };
  if (!window.HTMLDialogElement) return;

  const dialog = document.createElement("dialog");
  dialog.className = "saida";
  dialog.setAttribute("aria-labelledby", "saida-titulo");
  dialog.innerHTML = `<div class="saida-box">
    <p class="saida-alerta">${OFERTA.alerta}</p>
    <h2 id="saida-titulo">${OFERTA.titulo}</h2>
    <p class="saida-texto">${OFERTA.texto}</p>
    <div class="saida-caminhos">${OFERTA.caminhos.map(c => `
      <a class="saida-caminho" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(c.mensagem)}" target="_blank" rel="noopener">
        <small>${c.selo}</small><strong>${c.titulo}</strong><span>${c.gancho}</span><b>${c.botao} →</b></a>`).join("")}
    </div>
    <button type="button" class="saida-recusar">${OFERTA.recusar}</button></div>`;
  document.body.append(dialog);

  let shown = false;
  const start = Date.now();
  const show = () => {
    const typing = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (shown || seen() || typing || document.hidden || Date.now() - start < 6000) return;
    shown = true;
    remember();
    dialog.showModal();
  };
  const close = () => dialog.close();
  dialog.querySelector(".saida-recusar").addEventListener("click", close);
  dialog.addEventListener("click", event => {
    if (event.target === dialog) close();
    if (event.target.closest("a")) setTimeout(close, 100);
  });

  /* quem já foi para o WhatsApp não recebe a oferta */
  document.addEventListener("click", event => { if (event.target.closest('a[href*="wa.me/"]')) { shown = true; remember(); } }, true);

  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    /* computador: o mouse sai pelo topo, em direção ao botão de fechar */
    document.addEventListener("mouseout", event => { if (!event.relatedTarget && event.clientY <= 0) show(); });
  } else {
    /* celular: sobe a página depressa, volta de outra aba ou fica parado */
    let deepest = 0, lastY = window.scrollY, lastTime = Date.now(), idle = 0, left = false;
    const rest = () => { clearTimeout(idle); idle = setTimeout(show, 40000); };
    window.addEventListener("scroll", () => {
      const y = window.scrollY, now = Date.now();
      deepest = Math.max(deepest, y);
      if (deepest > window.innerHeight * 2 && lastY - y > 450 && now - lastTime < 350) show();
      if (now - lastTime >= 350 || y > lastY) { lastY = y; lastTime = now; }
      rest();
    }, { passive: true });
    document.addEventListener("touchstart", rest, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) left = true;
      else if (left) setTimeout(show, 400);
    });
    rest();
  }
})();
