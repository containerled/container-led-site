/* Home mais curta: soluções em carrossel, orçamento/simulador em abas e seções que abrem no clique.
   Nada é apagado: sem este arquivo a página volta a mostrar tudo aberto. */
(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const make = html => Object.assign(document.createElement("template"), { innerHTML: html.trim() }).content.firstChild;

  /* Setas do carrossel de soluções */
  const grid = document.querySelector("#solucoes .solutions-video-grid");
  if (grid) {
    const wrap = make('<div class="carousel"></div>');
    grid.before(wrap);
    wrap.append(grid, make('<button type="button" class="carousel-arrow is-prev" aria-label="Soluções anteriores">‹</button>'),
      make('<button type="button" class="carousel-arrow is-next" aria-label="Próximas soluções">›</button>'));
    const [prev, next] = wrap.querySelectorAll(".carousel-arrow");
    const update = () => {
      prev.disabled = grid.scrollLeft < 5;
      next.disabled = grid.scrollLeft > grid.scrollWidth - grid.clientWidth - 5;
    };
    const move = dir => grid.scrollBy({ left: dir * grid.clientWidth * .8, behavior: "smooth" });
    prev.addEventListener("click", () => move(-1));
    next.addEventListener("click", () => move(1));
    grid.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  /* Abas: pedir orçamento ou simular o painel */
  const quote = byId("orcamento"), simulator = byId("simulador");
  let showTab = () => {};
  if (quote && simulator) {
    const tabs = make(`<div class="home-tabs" role="group" aria-label="Como você quer continuar">
      <button type="button" data-tab="orcamento">PEDIR ORÇAMENTO</button>
      <button type="button" data-tab="simulador">MONTE SEU PAINEL DIGITAL</button></div>`);
    quote.before(tabs);
    showTab = id => {
      [quote, simulator].forEach(section => section.classList.toggle("is-tab-off", section.id !== id));
      tabs.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tab === id)));
    };
    tabs.addEventListener("click", event => { const b = event.target.closest("button"); if (b) showTab(b.dataset.tab); });
    showTab("orcamento");
  }

  /* Dúvidas: abrem quando a pessoa quiser */
  const folds = new Map();
  [["faq", "Dúvidas frequentes"]].forEach(([id, title]) => {
    const section = byId(id);
    if (!section) return;
    const bar = make(`<button type="button" class="fold-bar" aria-expanded="false"><span>${title}</span><b aria-hidden="true">+</b></button>`);
    section.prepend(bar);
    const open = state => {
      section.classList.toggle("is-folded", !state);
      bar.setAttribute("aria-expanded", String(state));
      if (state) section.querySelectorAll(".reveal").forEach(el => el.classList.add("visible"));
    };
    bar.addEventListener("click", () => open(section.classList.contains("is-folded")));
    open(false);
    folds.set(id, open);
  });

  /* Um link do menu ou botão que aponta para algo fechado abre antes de rolar até lá */
  const reveal = id => {
    if (folds.has(id)) folds.get(id)(true);
    if (id === "orcamento" || id === "simulador") showTab(id);
  };
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href*="#"]');
    if (link) reveal(link.hash.slice(1));
  }, true);
  const fromAddress = () => {
    const id = location.hash.slice(1);
    if (!folds.has(id) && id !== "orcamento" && id !== "simulador") return;
    reveal(id);
    byId(id)?.scrollIntoView();
  };
  /* "Início" aponta para o cabeçalho fixo, que não sai do lugar: sobe a página por código */
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href="#inicio"]');
    if (!link) return;
    event.preventDefault();
    history.replaceState(null, "", location.pathname + location.search);
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  });
  window.addEventListener("hashchange", fromAddress);
  fromAddress();
})();

/* card do Instagram: inclina e o foguete acompanha o mouse ou o dedo */
(() => {
  const card = document.querySelector(".ig-card");
  if (!card || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const mover = event => {
    const box = card.getBoundingClientRect();
    card.style.setProperty("--x", ((event.clientX - box.left) / box.width - .5).toFixed(2));
    card.style.setProperty("--y", ((event.clientY - box.top) / box.height - .5).toFixed(2));
  };
  const soltar = () => { card.style.removeProperty("--x"); card.style.removeProperty("--y"); };
  card.addEventListener("pointermove", mover, { passive: true });
  card.addEventListener("pointerdown", mover, { passive: true });
  card.addEventListener("pointerleave", soltar);
  card.addEventListener("pointercancel", soltar);
})();
