/* Montador do painel digital: o desenho é feito em metros, então a proporção é sempre a real.
   Usa clean, sendEmailCopy, validateContactFields e ACTIVE_WHATSAPP de script-v22.js. */
(() => {
  "use strict";
  const root = document.getElementById("montador");
  if (!root) return;
  const $ = selector => root.querySelector(selector);

  const MAX = 10, MIN = 1, STEP = .5, PERSON = 1.7;
  /* mesmos parâmetros de estimativa que o simulador anterior usava */
  const PROFILES = {
    totem: { label: "Totem digital", pitch: 3, weight: 35, power: .60 },
    indoor: { label: "Painel indoor", pitch: 3, weight: 28, power: .55 },
    outdoor: { label: "Painel de LED", pitch: 6, weight: 42, power: .75 }
  };
  const INDOOR = ["Ambiente interno", "Shopping center", "Bar", "Clínica", "Escritório"];

  const solution = $("#montador-tipo");
  const inputs = { largura: $("#montador-largura"), altura: $("#montador-altura") };
  const drawing = $("#montador-desenho");
  const form = $("#montador-contato");
  const status = $("#montador-status");
  let chosen = { largura: 3, altura: 2 };

  const text = (value, digits = 1) => Number(value).toLocaleString("pt-BR", { maximumFractionDigits: digits });
  const isTotem = () => solution.value === "Totem digital";

  const project = () => {
    const width = isTotem() ? .6 : chosen.largura, height = isTotem() ? 2 : chosen.altura;
    const profile = isTotem() ? PROFILES.totem : INDOOR.includes(solution.value) ? PROFILES.indoor : PROFILES.outdoor;
    const area = width * height;
    return {
      width, height, area, profile,
      wide: Math.round(width * 1000 / profile.pitch), high: Math.round(height * 1000 / profile.pitch),
      weight: Math.round(area * profile.weight), power: area * profile.power
    };
  };

  const draw = ({ width, height }) => {
    const box = drawing.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const person = PERSON * .32, gap = .35;
    const contentW = width + gap + person, contentH = Math.max(height, PERSON);
    /* metros por pixel: reserva espaço fixo para as cotas em qualquer tamanho */
    const unit = Math.max(contentW / (box.width - 76), contentH / (box.height - 64));
    const viewW = box.width * unit, viewH = box.height * unit;
    const x = (viewW - contentW) / 2 + 14 * unit, ground = (viewH + contentH) / 2 + 8 * unit;
    const top = ground - height, font = 14 * unit, line = 1.5 * unit;
    const px = x + width + gap + person / 2, head = PERSON * .075;
    drawing.setAttribute("viewBox", `0 0 ${viewW} ${viewH}`);
    drawing.innerHTML = `
      <defs><linearGradient id="montador-luz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9a3d"/><stop offset="1" stop-color="#c43d00"/></linearGradient>
        <pattern id="montador-pontos" width="${5 * unit}" height="${5 * unit}" patternUnits="userSpaceOnUse"><circle cx="${2.5 * unit}" cy="${2.5 * unit}" r="${.9 * unit}" fill="#fff" fill-opacity=".28"/></pattern></defs>
      <line x1="0" y1="${ground}" x2="${viewW}" y2="${ground}" stroke="#ffffff40" stroke-width="${line}"/>
      <rect x="${x}" y="${top}" width="${width}" height="${height}" rx="${3 * unit}" fill="url(#montador-luz)"/>
      <rect x="${x}" y="${top}" width="${width}" height="${height}" fill="url(#montador-pontos)"/>
      <rect x="${x}" y="${top}" width="${width}" height="${height}" rx="${3 * unit}" fill="none" stroke="#fff" stroke-width="${2.5 * unit}"/>
      <g stroke="#ffc400" stroke-width="${line}">
        <path d="M${x} ${top - 10 * unit}H${x + width}M${x} ${top - 15 * unit}v${10 * unit}M${x + width} ${top - 15 * unit}v${10 * unit}"/>
        <path d="M${x - 10 * unit} ${top}V${ground}M${x - 15 * unit} ${top}h${10 * unit}M${x - 15 * unit} ${ground}h${10 * unit}"/></g>
      <g fill="#fff" font-family="Space Grotesk, sans-serif" font-weight="700" font-size="${font}" text-anchor="middle">
        <text x="${x + width / 2}" y="${top - 18 * unit}">${text(width)} m</text>
        <text transform="translate(${x - 18 * unit} ${top + height / 2}) rotate(-90)">${text(height)} m</text></g>
      <g fill="#8f8f8f"><circle cx="${px}" cy="${ground - PERSON + head}" r="${head}"/>
        <path d="M${px - person / 2} ${ground - PERSON * .5}q0 ${-PERSON * .32} ${person / 2} ${-PERSON * .32}t${person / 2} ${PERSON * .32}h${-person * .22}V${ground}h${-person * .22}V${ground - PERSON * .42}h${-person * .12}V${ground}h${-person * .22}V${ground - PERSON * .5}Z"/></g>`;
  };

  const render = () => {
    const p = project();
    Object.entries(inputs).forEach(([key, input]) => {
      const value = key === "largura" ? p.width : p.height;
      if (!isTotem()) input.value = value;
      input.disabled = isTotem();
      $(`[data-valor="${key}"]`).textContent = text(value) + " m";
      root.querySelectorAll(`[data-passo="${key}"]`).forEach(button => { button.disabled = isTotem(); });
    });
    $("#montador-aviso").hidden = !isTotem();
    $("#montador-area").textContent = text(p.area, 2) + " m²";
    $("#montador-resolucao").textContent = p.wide.toLocaleString("pt-BR") + " × " + p.high.toLocaleString("pt-BR");
    $("#montador-peso").textContent = p.weight.toLocaleString("pt-BR") + " kg";
    $("#montador-potencia").textContent = text(p.power) + " kW";
    drawing.setAttribute("aria-label", `Desenho do painel com ${text(p.width)} metros de largura por ${text(p.height)} de altura`);
    draw(p);
  };

  const set = (key, value) => {
    chosen[key] = Math.min(MAX, Math.max(MIN, Math.round(value / STEP) * STEP));
    render();
  };
  Object.entries(inputs).forEach(([key, input]) => input.addEventListener("input", () => set(key, Number(input.value))));
  root.querySelectorAll("[data-passo]").forEach(button => button.addEventListener("click", () =>
    set(button.dataset.passo, chosen[button.dataset.passo] + Number(button.dataset.delta))));
  solution.addEventListener("change", render);
  /* redesenha quando a aba abre ou a tela muda de tamanho */
  if ("ResizeObserver" in window) new ResizeObserver(() => draw(project())).observe(drawing);
  else window.addEventListener("resize", () => draw(project()));

  $("#montador-continuar").addEventListener("click", event => {
    event.currentTarget.hidden = true;
    form.hidden = false;
    form.querySelector("input").focus({ preventScroll: true });
    form.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!validateContactFields(form, "telefone")) return;
    const data = new FormData(form), p = project();
    const lines = [
      "Olá! Montei o projeto do meu painel digital no site e quero um orçamento.", "",
      "Nome / Empresa: " + clean(data.get("nome_empresa")),
      "Telefone: " + clean(data.get("telefone")), "",
      "PROJETO",
      "Aplicação: " + solution.value,
      "Tipo: " + p.profile.label,
      "Medidas: " + text(p.width) + " m (largura) x " + text(p.height) + " m (altura)",
      "Área: " + text(p.area, 2) + " m²",
      "Resolução estimada: " + p.wide.toLocaleString("pt-BR") + " × " + p.high.toLocaleString("pt-BR") + " px",
      "Peso estimado: " + p.weight.toLocaleString("pt-BR") + " kg",
      "Potência máxima: " + text(p.power) + " kW", "",
      "Origem: Montador de painel do site Container LED."
    ];
    window.open("https://wa.me/" + ACTIVE_WHATSAPP + "?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener");
    status.textContent = "Projeto aberto no WhatsApp. É só enviar a mensagem.";
    sendEmailCopy("Novo projeto de painel — " + clean(data.get("nome_empresa")), lines.join("\n"), "simulador-painel")
      .catch(() => { /* a mensagem do WhatsApp é o caminho principal */ });
  });

  render();
})();
