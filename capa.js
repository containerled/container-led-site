/* Capa animada "Anuncie em Uberlândia" da página principal.
   Os pontos vêm de telas-data.js: tela nova com latitude/longitude aparece sozinha. */
(() => {
  "use strict";
  const card = document.querySelector(".capa");
  const telas = (window.CONTAINER_LED_TELAS || []).filter(t => Number.isFinite(t.latitude) && Number.isFinite(t.longitude));
  if (!card || !telas.length) return;

  /* dados da imagem de fundo (assets/mapa-uberlandia-fundo-v2.webp): centro, zoom 13, 760x570 */
  const LAT = -18.92837146646969, LNG = -48.24817657470703, W = 760, H = 570, WORLD = 256 * 2 ** 13;
  const px = (lat, lng) => {
    const sin = Math.sin(lat * Math.PI / 180);
    return [(lng + 180) / 360 * WORLD, (.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * WORLD];
  };
  const [cx, cy] = px(LAT, LNG);
  const num = t => String(t.id).padStart(2, "0");
  const el = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });

  const plane = card.querySelector(".capa-plano");
  const points = telas.map(t => {
    const [x, y] = px(t.latitude, t.longitude);
    return { t, x: x - cx + W / 2, y: y - cy + H / 2, dx: 0, outdoor: t.tipo === "Outdoor" };
  });

  const pins = points.map((point, i) => {
    const pin = el("span", "capa-pino" + (point.outdoor ? " is-outdoor" : ""));
    pin.style.setProperty("--i", i);
    pin.style.zIndex = Math.round(point.y);
    const raise = el("span", "capa-sobe"), screen = el("span", "capa-tela");
    screen.textContent = num(point.t);
    if (point.outdoor) screen.prepend(Object.assign(document.createElement("small"), { textContent: "OUTDOOR" }));
    raise.append(screen);
    pin.append(el("span", "capa-onda"), raise);
    plane.append(pin);
    return pin;
  });

  /* afasta para os lados as telas que ficariam uma sobre a outra */
  const place = () => {
    const scale = plane.offsetWidth / W;
    if (!scale) return;
    points.forEach(p => { p.dx = 0; });
    for (let round = 0; round < 8; round++) points.forEach((a, i) => points.slice(i + 1).forEach(b => {
      const big = a.outdoor || b.outdoor, need = big ? 46 : 32, gap = (b.x - a.x) * scale + b.dx - a.dx;
      if (Math.abs(b.y - a.y) * scale > 46 || Math.abs(gap) >= need) return;
      const push = (need - Math.abs(gap)) / 2, dir = gap >= 0 ? 1 : -1;
      a.dx -= push * dir; b.dx += push * dir;
    }));
    points.forEach((p, i) => {
      pins[i].style.left = (p.x / W * 100) + "%";
      pins[i].style.top = (p.y / H * 100) + "%";
      pins[i].style.setProperty("--dx", Math.round(p.dx) + "px");
    });
  };
  place();
  window.addEventListener("resize", place, { passive: true });

  /* destaque que passa de tela em tela, mostrando a foto do ponto */
  const spot = card.querySelector(".capa-destaque");
  const photo = spot.querySelector("img"), title = spot.querySelector("b"), place_ = spot.querySelector("small");
  let current = -1, timer = 0;
  const next = () => {
    pins[current]?.classList.remove("is-on");
    current = (current + 1) % pins.length;
    const t = points[current].t;
    pins[current].classList.add("is-on");
    spot.classList.remove("is-on");
    photo.src = t.imagem;
    title.textContent = "Tela " + num(t) + " · " + t.tipo;
    place_.textContent = t.bairro;
    void spot.offsetWidth; /* reinicia a animação de entrada */
    spot.classList.add("is-on");
  };

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm || !("IntersectionObserver" in window)) { card.classList.add("is-live"); next(); return; }
  /* só anima quando está na tela, para não pesar no celular */
  new IntersectionObserver(([entry]) => {
    clearInterval(timer);
    card.classList.toggle("is-live", entry.isIntersecting);
    if (!entry.isIntersecting) return;
    place();
    next();
    timer = setInterval(next, 2400);
  }, { threshold: .25 }).observe(card);
})();
