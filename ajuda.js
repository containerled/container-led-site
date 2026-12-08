/* Botão "Fale conosco": responde as dúvidas mais comuns e leva para o WhatsApp.
   Perguntas, respostas e número ficam aqui em cima para serem fáceis de trocar. */
(() => {
  "use strict";
  const WHATSAPP = "5534999259499";
  const CHAMADA = "Não achou? Chame no WhatsApp e receba resposta na hora.";
  const DUVIDAS = [
    ["Como faço para anunciar?", 'Escolha as telas no <a href="/telas-digitais/#mapa-telas">mapa</a>, toque em <b>Marcar</b> e peça o orçamento no WhatsApp.'],
    ["Quanto custa?", "O valor depende da tela, do período e das condições do momento. Peça sua cotação personalizada."],
    ["Preciso enviar a arte pronta?", "Sim: foto ou vídeo vertical, no formato Stories (9:16). As especificações são passadas no atendimento."],
    ["Como funciona o pagamento?", "Trabalhamos com todas as formas de pagamento e atendemos com a que melhor se encaixa no seu perfil."],
    ["Qual o contrato mínimo?", "Temos períodos padronizados e também personalizamos. Fale com a gente para cotar."],
    ["Quando meu anúncio entra no ar?", "Depende da produção da arte e da disponibilidade da tela. O prazo exato vem junto com a cotação."],
    ["Quero comprar um painel de LED", 'Atendemos todo o Brasil. Faça uma <a href="/#simulador">montagem do seu painel</a> ou chame a equipe.']
  ];

  const zap = assunto => "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(
    "Olá! Vim pelo site da Container LED" + (assunto ? " e tenho uma dúvida: " + assunto : " e quero tirar uma dúvida."));

  const button = document.createElement("button");
  button.type = "button";
  button.className = "ajuda-botao";
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "ajuda-painel");
  button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v12H9l-5 4V4Z"/></svg><b>Fale conosco</b>`;

  const panel = document.createElement("section");
  panel.className = "ajuda-painel";
  panel.id = "ajuda-painel";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Dúvidas e atendimento");
  panel.innerHTML = `<header><strong>Ficou com alguma dúvida?</strong><button type="button" aria-label="Fechar">×</button></header>
    <div class="ajuda-lista">${DUVIDAS.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</div>
    <footer><p>${CHAMADA}</p><a href="${zap()}" target="_blank" rel="noopener">FALAR NO WHATSAPP →</a></footer>`;

  const toggle = open => {
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  };
  button.addEventListener("click", () => toggle(panel.hidden));
  panel.querySelector("header button").addEventListener("click", () => { toggle(false); button.focus(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape") toggle(false); });
  document.addEventListener("click", event => {
    if (!panel.hidden && !panel.contains(event.target) && !button.contains(event.target)) toggle(false);
    if (event.target.closest(".ajuda-lista a")) toggle(false);
  });
  /* a pergunta aberta vai junto na mensagem, para o atendimento já saber o assunto */
  panel.querySelectorAll("details").forEach((item, i) => item.addEventListener("toggle", () => {
    if (!item.open) return;
    panel.querySelectorAll("details").forEach(other => { if (other !== item) other.open = false; });
    panel.querySelector("footer a").href = zap(DUVIDAS[i][0]);
  }));

  document.body.append(panel, button);
  document.body.classList.add("has-ajuda");
})();
