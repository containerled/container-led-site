/* Mapa do Brasil em 3D: gira com o mouse ou o dedo, mostra a rota saindo de Uberlândia
   e leva para o WhatsApp já com o estado escolhido. */
(() => {
  "use strict";
  const box = document.querySelector("#brasil .coverage-map");
  const svg = box?.querySelector(".brazil-map-graphic");
  if (!svg) return;
  const WHATSAPP = "5534999259499";
  const NS = "http://www.w3.org/2000/svg";
  const make = (tag, attrs = {}) => {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  };
  const states = [...svg.querySelectorAll(".brazil-state")];
  const minas = states.find(s => s.classList.contains("is-minas"));
  if (!minas) return;

  svg.querySelector(".brazil-map-links")?.remove();
  states.forEach(s => s.querySelector("title")?.remove());

  /* palco 3D: camadas iguais empilhadas formam a espessura do mapa */
  const stage = Object.assign(document.createElement("div"), { className: "br3d" });
  const turn = Object.assign(document.createElement("div"), { className: "br3d-giro" });
  const silhouette = svg.querySelector(".brazil-states");
  for (let i = 8; i >= 1; i--) {
    const layer = make("svg", { viewBox: svg.getAttribute("viewBox"), class: "br3d-camada", "aria-hidden": "true" });
    layer.style.setProperty("--z", i);
    layer.append(silhouette.cloneNode(true));
    layer.querySelectorAll("g").forEach(g => g.removeAttribute("class"));
    turn.append(layer);
  }
  const routes = make("svg", { viewBox: svg.getAttribute("viewBox"), class: "br3d-rotas", "aria-hidden": "true" });
  box.prepend(stage);
  stage.append(turn);
  turn.append(svg, routes);

  const center = node => { const b = node.getBBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  let hub = null;

  const panel = Object.assign(document.createElement("div"), { className: "br3d-painel" });
  const names = states.map(s => s.dataset.state).sort((a, b) => a.localeCompare(b, "pt-BR"));
  panel.innerHTML = `<label>Escolha seu estado
      <select>${names.map(n => `<option>${n}</option>`).join("")}</select></label>
    <a target="_blank" rel="noopener"></a>`;
  stage.after(panel);
  const select = panel.querySelector("select"), link = panel.querySelector("a");

  const arc = ([x1, y1], [x2, y2]) => {
    const lift = Math.max(30, Math.hypot(x2 - x1, y2 - y1) * .35);
    return `M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.min(y1, y2) - lift} ${x2} ${y2}`;
  };

  /* a medição do desenho só funciona com a seção visível */
  const draw = () => {
    if (hub) return true;
    const b = minas.getBBox();
    if (!b.width) return false;
    hub = [b.x + b.width * .25, b.y + b.height * .54];
    states.filter(s => s !== minas).forEach((s, i) => {
      const path = make("path", { d: arc(hub, center(s)), class: "br3d-fio" });
      path.style.setProperty("--i", i);
      routes.append(path);
    });
    routes.append(
      make("path", { class: "br3d-rota" }),
      make("circle", { class: "br3d-aviao", r: 5 }),
      make("circle", { class: "br3d-onda", cx: hub[0], cy: hub[1], r: 9 }),
      make("circle", { class: "br3d-sede", cx: hub[0], cy: hub[1], r: 6 }),
      make("circle", { class: "br3d-destino", r: 6 }));
    const label = make("text", { class: "br3d-nome", x: hub[0], y: hub[1] + 24 });
    label.textContent = "UBERLÂNDIA";
    routes.append(label);
    return true;
  };

  let flight = 0;
  const pick = name => {
    const state = states.find(s => s.dataset.state === name);
    if (!state) return;
    states.forEach(s => s.classList.toggle("is-picked", s === state));
    select.value = name;
    link.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(
      "Olá! Vim pelo mapa do site e quero um projeto de painel de LED. Estado: " + name + ".");
    link.textContent = "QUERO MEU PAINEL · " + name.toUpperCase() + " →";
    if (!draw()) return;
    const target = state === minas ? hub : center(state);
    const route = routes.querySelector(".br3d-rota"), plane = routes.querySelector(".br3d-aviao"), end = routes.querySelector(".br3d-destino");
    route.setAttribute("d", arc(hub, target));
    end.setAttribute("cx", target[0]);
    end.setAttribute("cy", target[1]);
    cancelAnimationFrame(flight);
    const length = route.getTotalLength(), start = performance.now();
    route.style.strokeDasharray = length;
    const step = now => {
      const k = calm ? 1 : Math.min(1, (now - start) / 900);
      const point = route.getPointAtLength(length * k);
      route.style.strokeDashoffset = length * (1 - k);
      plane.setAttribute("cx", point.x);
      plane.setAttribute("cy", point.y);
      if (k < 1) flight = requestAnimationFrame(step);
    };
    step(start);
  };

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TOUR = ["São Paulo", "Bahia", "Amazonas", "Rio Grande do Sul", "Goiás", "Ceará", "Mato Grosso", "Paraná", "Pará"];
  let timer = 0, step = 0, chosen = false;
  const tour = () => pick(TOUR[step++ % TOUR.length]);

  const choose = name => { chosen = true; clearInterval(timer); pick(name); };
  select.addEventListener("change", () => choose(select.value));

  /* arrastar gira o mapa; um toque sem arrastar escolhe o estado */
  let drag = null;
  const tilt = (x, y) => {
    turn.style.setProperty("--ry", x.toFixed(1) + "deg");
    turn.style.setProperty("--rx", y.toFixed(1) + "deg");
    turn.classList.add("is-held");
  };
  stage.addEventListener("pointerdown", event => { drag = { x: event.clientX, y: event.clientY, moved: false }; });
  stage.addEventListener("pointermove", event => {
    const r = stage.getBoundingClientRect();
    if (drag && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 8) drag.moved = true;
    if (event.pointerType === "mouse") {
      tilt(((event.clientX - r.left) / r.width - .5) * 40, 38 - ((event.clientY - r.top) / r.height - .5) * 26);
    } else if (drag?.moved) {
      tilt(Math.max(-35, Math.min(35, (event.clientX - drag.x) / 4)), 36);
    }
  });
  stage.addEventListener("pointerleave", () => turn.classList.remove("is-held"));
  stage.addEventListener("pointercancel", () => { drag = null; turn.classList.remove("is-held"); });
  stage.addEventListener("pointerup", event => {
    const state = event.target.closest(".brazil-state");
    if (state && drag && !drag.moved) choose(state.dataset.state);
    drag = null;
    if (event.pointerType !== "mouse") setTimeout(() => turn.classList.remove("is-held"), 1800);
  });

  pick("São Paulo");
  if (!("IntersectionObserver" in window)) return;
  new IntersectionObserver(([entry]) => {
    clearInterval(timer);
    stage.classList.toggle("is-live", entry.isIntersecting);
    if (!entry.isIntersecting || chosen || calm) { if (entry.isIntersecting) pick(select.value); return; }
    tour();
    timer = setInterval(tour, 2200);
  }, { threshold: .2 }).observe(stage);
})();
