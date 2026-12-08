/* Mapa interativo das telas digitais.
   Lê o cadastro de telas-data.js: toda tela com latitude/longitude vira um ponto no mapa. */
(() => {
  "use strict";
  const telas = (window.CONTAINER_LED_TELAS || []).filter(t => Number.isFinite(t.latitude) && Number.isFinite(t.longitude));
  if (!telas.length) return;

  const LEAFLET = "https://unpkg.com/leaflet@1.9.4/dist/";
  const WHATSAPP = "5534999259499";
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const num = t => String(t.id).padStart(2, "0");
  const url = t => "/telas-digitais/" + encodeURIComponent(t.slug);
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const zapUrl = t => "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(
    "Olá! Vim pelo mapa do site da Container LED.\n\nTenho interesse em anunciar na Tela " + num(t) + " — " + t.nome + ".");

  const loadLeaflet = () => new Promise((resolve, reject) => {
    if (window.L) return resolve();
    const css = Object.assign(document.createElement("link"), { rel: "stylesheet", href: LEAFLET + "leaflet.css", integrity: "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=", crossOrigin: "" });
    const js = Object.assign(document.createElement("script"), { src: LEAFLET + "leaflet.js", integrity: "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=", crossOrigin: "", onload: resolve, onerror: reject });
    document.head.append(css, js);
  });

  /* Telas marcadas para um orçamento único (continua marcado ao trocar de página) */
  const KEY = "containerLedTelasMarcadas";
  const picked = new Set((() => { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch { return []; } })()
    .filter(slug => telas.some(t => t.slug === slug)));
  const pickLabel = slug => picked.has(slug) ? "✓ MARCADA" : "+ MARCAR";
  const quoteUrl = list => "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(
    "Olá! Marquei no mapa do site e quero um orçamento para anunciar " + (list.length > 1 ? "nestas " + list.length + " telas" : "nesta tela") + ":\n\n" +
    list.map(t => "• Tela " + num(t) + " — " + t.nome + " (" + t.tipo + ", " + t.bairro + ")").join("\n"));
  const quote = document.createElement("aside");
  quote.className = "tmap-quote";
  quote.setAttribute("aria-live", "polite");
  const paint = () => {
    const list = telas.filter(t => picked.has(t.slug));
    document.querySelectorAll("[data-pick]").forEach(button => {
      button.setAttribute("aria-pressed", String(picked.has(button.dataset.pick)));
      button.textContent = pickLabel(button.dataset.pick);
    });
    document.querySelectorAll(".tmap-pin[data-slug]").forEach(pin => pin.classList.toggle("is-picked", picked.has(pin.dataset.slug)));
    quote.hidden = !list.length;
    document.body.classList.toggle("has-tmap-quote", !!list.length);
    if (!list.length) { quote.innerHTML = ""; return; }
    quote.innerHTML = `<p><b>${list.length} ${list.length > 1 ? "telas marcadas" : "tela marcada"}</b><small>${list.map(t => "Tela " + num(t)).join(" · ")}</small></p>
      <a href="${quoteUrl(list)}" target="_blank" rel="noopener">PEDIR ORÇAMENTO <span>NO WHATSAPP</span> →</a>
      <button type="button" aria-label="Desmarcar todas">×</button>`;
    quote.querySelector("button").onclick = () => { picked.clear(); store(); };
  };
  const store = () => { try { sessionStorage.setItem(KEY, JSON.stringify([...picked])); } catch { /* vale só nesta página */ } paint(); };
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-pick]");
    if (!button) return;
    event.preventDefault();
    const slug = button.dataset.pick;
    picked.has(slug) ? picked.delete(slug) : picked.add(slug);
    store();
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    picked.clear();
    try { (JSON.parse(sessionStorage.getItem(KEY)) || []).forEach(slug => picked.add(slug)); } catch { /* sem armazenamento */ }
    paint();
  });

  /* current = tela aberta na página individual; null no catálogo */
  const build = (root, current) => {
    const types = [...new Set(telas.map(t => t.tipo))];
    const filters = !current && types.length > 1
      ? `<div class="tmap-filters" role="group" aria-label="Filtrar telas por formato">${["Todas", ...types].map((type, i) =>
          `<button type="button" data-type="${esc(type)}" aria-pressed="${i === 0}">${esc(type)} <small>${i === 0 ? telas.length : telas.filter(t => t.tipo === type).length}</small></button>`).join("")}</div>`
      : "";
    const heading = current
      ? `<span class="catalog-kicker">VOCÊ ESTÁ AQUI</span><h2>Tela ${num(current)} · ${esc(current.bairro)}</h2><p>Toque em outro ponto do mapa para conhecer a próxima tela. <strong>Marque várias e peça um orçamento só.</strong></p>`
      : `<span class="catalog-kicker">MAPA DAS TELAS</span><h2>Onde sua marca pode aparecer em Uberlândia</h2><p>${canHover ? "Passe o mouse para ver a tela e clique para abrir." : "Toque em um número para ver a tela."} <strong>Marque várias e peça um orçamento só.</strong></p>`;

    root.innerHTML = `<div class="container">
      <div class="tmap-head">${heading}</div>${filters}
      <div class="tmap-layout">
        <ul class="tmap-list">${telas.map(t => `<li data-slug="${esc(t.slug)}" class="${t.tipo === "Outdoor" ? "is-outdoor " : ""}${current && t.slug === current.slug ? "is-current" : ""}">
          <a href="${url(t)}" ${current && t.slug === current.slug ? 'aria-current="page"' : ""}>
            <img src="${esc(t.imagem)}" alt="" loading="lazy">
            <span><b>TELA ${num(t)} · ${esc(t.tipo)}</b><strong>${esc(t.nome)}</strong><small>${esc(t.bairro)}</small></span>
          </a><button type="button" class="tmap-pick" data-pick="${esc(t.slug)}" aria-pressed="false" aria-label="Marcar a tela ${num(t)} para orçamento">+ MARCAR</button></li>`).join("")}</ul>
        <div class="tmap-stage">
          <div class="tmap-canvas" role="region" aria-label="Mapa de Uberlândia com as telas da Container LED"></div>
          <button type="button" class="tmap-reset">VER TODAS NO MAPA</button>
          <p class="tmap-legend" aria-hidden="true"><span class="is-outdoor">Outdoor</span><span>Totem</span></p>
          <div class="tmap-card" hidden></div>
        </div>
      </div></div>`;

    const card = root.querySelector(".tmap-card");
    const items = new Map([...root.querySelectorAll(".tmap-list li")].map(li => [li.dataset.slug, li]));
    const markers = new Map();
    let map = null, visible = telas, hideTimer = 0;

    const showCard = t => {
      clearTimeout(hideTimer);
      const isCurrent = current && t.slug === current.slug;
      card.innerHTML = `<a class="tmap-card-media" href="${url(t)}"><img src="${esc(t.imagem)}" alt="${esc(t.imagemAlt)}"></a>
        <div><b>TELA ${num(t)} · ${esc(t.tipo)}</b><strong>${esc(t.nome)}</strong><small>${esc(t.endereco)}</small>
        ${t.audiencia ? `<em>Audiência: ${esc(t.audiencia)}${t.audienciaFonte ? `<sup title="${esc(t.audienciaFonte)}">*</sup><i>*${esc(t.audienciaFonte)}</i>` : ""}</em>` : ""}
        <p>${isCurrent ? `<span class="tmap-here">VOCÊ ESTÁ NESTA TELA</span>` : `<a class="tmap-open" href="${url(t)}">VER TELA →</a>`}
        <a class="tmap-zap" href="${zapUrl(t)}" target="_blank" rel="noopener">ANUNCIAR AQUI</a>
        <button type="button" class="tmap-pick" data-pick="${esc(t.slug)}" aria-pressed="${picked.has(t.slug)}">${pickLabel(t.slug)}</button></p></div>
        <button type="button" class="tmap-close" aria-label="Fechar">×</button>`;
      card.hidden = false;
      /* o cartão abre no lado oposto ao da tela, para não cobrir o clique */
      if (map) {
        const point = map.latLngToContainerPoint([t.latitude, t.longitude]), size = map.getSize();
        card.classList.toggle("is-right", point.x < size.x / 2);
        card.classList.toggle("is-top", point.y > size.y / 2);
      }
      card.querySelector(".tmap-close").onclick = () => { card.hidden = true; highlight(current ? current.slug : null); };
    };

    const highlight = slug => {
      items.forEach((li, key) => li.classList.toggle("is-active", key === slug));
      /* no celular o carrossel acompanha o ponto escolhido */
      const li = items.get(slug);
      if (li) li.parentElement.scrollTo({ left: li.offsetLeft - li.parentElement.offsetLeft, behavior: "smooth" });
      markers.forEach((marker, key) => {
        const el = marker.getElement();
        if (el) el.classList.toggle("is-active", key === slug);
        marker.setZIndexOffset(key === slug ? 1000 : marker.options.outdoor ? 500 : 0);
      });
    };

    const spread = () => {
      if (!map) return;
      const points = [...markers.values()].filter(m => map.hasLayer(m)).map(m => ({ m, p: map.latLngToContainerPoint(m.getLatLng()), dx: 0 }));
      for (let round = 0; round < 6; round++) {
        points.forEach((a, i) => points.slice(i + 1).forEach(b => {
          const gap = (b.p.x + b.dx) - (a.p.x + a.dx);
          const big = a.m.options.outdoor || b.m.options.outdoor, need = big ? 56 : 44;
          if (Math.abs(b.p.y - a.p.y) > (big ? 96 : 56) || Math.abs(gap) >= need) return;
          const push = (need - Math.abs(gap)) / 2, dir = gap >= 0 ? 1 : -1;
          a.dx -= push * dir; b.dx += push * dir;
        }));
      }
      points.forEach(({ m, dx }) => {
        const style = m.getElement()?.style, x = Math.round(dx);
        style?.setProperty("--dx", x + "px");
        style?.setProperty("--lx", Math.min(0, x) + "px");
        style?.setProperty("--lw", Math.abs(x) + "px");
      });
    };

    const fit = () => {
      if (!map || !visible.length) return;
      map.fitBounds(visible.map(t => [t.latitude, t.longitude]), { paddingTopLeft: [56, window.innerWidth > 860 ? 156 : 124], paddingBottomRight: [56, 40], maxZoom: 15 });
    };

    /* O Leaflet ignora um novo enquadramento enquanto o zoom está animando: espera terminar */
    const refit = () => {
      if (!map) return;
      if (map._animatingZoom) map.once("zoomend", () => setTimeout(refit));
      else fit();
    };

    /* Lista: passar o mouse ou focar mostra o ponto no mapa; clicar abre a tela */
    items.forEach((li, slug) => {
      const t = telas.find(x => x.slug === slug);
      const preview = () => {
        highlight(slug);
        /* o mapa só se move se a tela estiver fora da área visível */
        const position = [t.latitude, t.longitude];
        if (map && !map.getBounds().pad(-.1).contains(position)) map.panTo(position, { animate: false });
        showCard(t);
      };
      if (canHover) li.addEventListener("mouseenter", preview);
      li.addEventListener("focusin", preview);
    });

    root.querySelectorAll(".tmap-filters button").forEach(button => button.addEventListener("click", () => {
      const type = button.dataset.type;
      root.querySelectorAll(".tmap-filters button").forEach(b => b.setAttribute("aria-pressed", String(b === button)));
      visible = telas.filter(t => type === "Todas" || t.tipo === type);
      telas.forEach(t => {
        const on = visible.includes(t);
        items.get(t.slug).hidden = !on;
        const marker = markers.get(t.slug);
        if (marker && map) on ? marker.addTo(map) : marker.remove();
      });
      card.hidden = true;
      highlight(null);
      refit();
      spread();
    }));

    root.querySelector(".tmap-reset").addEventListener("click", () => { clearTimeout(hideTimer); card.hidden = true; highlight(current ? current.slug : null); refit(); });

    loadLeaflet().then(() => {
      /* scrollWheelZoom desligado para a roda do mouse continuar rolando a página */
      map = L.map(root.querySelector(".tmap-canvas"), { scrollWheelZoom: false, dragging: true, zoomSnap: .25 });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);

      telas.forEach(t => {
        const isCurrent = current && t.slug === current.slug;
        const marker = L.marker([t.latitude, t.longitude], {
          icon: L.divIcon({
            className: "tmap-pin tmap-pin--" + (t.tipo === "Outdoor" ? "outdoor" : "totem") + (isCurrent ? " is-current" : ""),
            html: `<div class="t3d" style="--i:${telas.indexOf(t)}">
              <span class="t3d-leader"></span><span class="t3d-ground"></span>
              <span class="t3d-lift"><span class="t3d-pole"></span>
                <span class="t3d-body"><span class="t3d-face"><small>${t.tipo === "Outdoor" ? "OUTDOOR" : "TELA"}</small><b>${num(t)}</b></span><span class="t3d-side"></span><span class="t3d-top"></span></span>
              </span></div>${isCurrent ? "<u>VOCÊ ESTÁ AQUI</u>" : ""}`,
            iconSize: [48, 76], iconAnchor: [24, 70]
          }),
          title: "Tela " + num(t) + " — " + t.nome,
          keyboard: true,
          outdoor: t.tipo === "Outdoor",
          zIndexOffset: t.tipo === "Outdoor" ? 500 : 0
        }).addTo(map);
        /* o desenho do ponto só existe depois que o mapa ganha posição */
        const tag = () => { const el = marker.getElement(); if (el) { el.dataset.slug = t.slug; el.classList.toggle("is-picked", picked.has(t.slug)); } };
        marker.on("add", tag);
        tag();
        markers.set(t.slug, marker);
        if (canHover) {
          marker.on("mouseover", () => { highlight(t.slug); showCard(t); });
          marker.on("mouseout", () => { hideTimer = setTimeout(() => { card.hidden = true; highlight(current ? current.slug : null); }, 1200); });
        }
        /* Computador: clique abre a tela. Celular: o primeiro toque mostra a prévia com o link. */
        marker.on("click", () => {
          if (canHover && !isCurrent) { location.href = url(t); return; }
          highlight(t.slug); showCard(t);
        });
      });
      card.addEventListener("mouseenter", () => clearTimeout(hideTimer));

      map.on("zoomend moveend resize", spread);
      const focus = current ? [current.latitude, current.longitude] : null;
      if (focus) { map.setView(focus, 13); highlight(current.slug); }
      else fit();
      spread();
      paint();

      const stage = root.querySelector(".tmap-stage");
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (calm || !("IntersectionObserver" in window)) return;
      const intro = new IntersectionObserver(entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        intro.disconnect();
        stage.classList.add("is-intro");
        const zoom = map.getZoom(), center = map.getCenter();
        map.setView(center, zoom - 1.5, { animate: false });
        map.flyTo(center, zoom, { duration: 1.6 });
        setTimeout(() => stage.classList.remove("is-intro"), 2800);
      }, { threshold: .35 });
      intro.observe(stage);
    }).catch(() => {
      root.querySelector(".tmap-canvas").innerHTML = `<p class="tmap-error">Não foi possível carregar o mapa. Use a lista de telas.</p>`;
    });
  };

  /* Barra fixa para passar de uma tela para a outra */
  const pager = current => {
    const all = window.CONTAINER_LED_TELAS.filter(t => telas.includes(t));
    const i = all.indexOf(current);
    const prev = all[(i - 1 + all.length) % all.length], next = all[(i + 1) % all.length];
    const nav = document.createElement("nav");
    nav.className = "tmap-pager";
    nav.setAttribute("aria-label", "Navegar entre as telas");
    nav.innerHTML = `<a href="${url(prev)}" aria-label="Tela anterior: ${esc(prev.nome)}">‹ <span>TELA ${num(prev)}</span></a>
      <a class="tmap-pager-here" href="#mapa-telas"><b>Tela ${num(current)} de ${all.length}</b><small>${esc(current.bairro)} · ver no mapa</small></a>
      <a href="${url(next)}" aria-label="Próxima tela: ${esc(next.nome)}"><span>TELA ${num(next)}</span> ›</a>`;
    document.body.append(nav);
    document.body.classList.add("has-tmap-pager");
  };

  const catalog = document.getElementById("mapa-telas");
  if (catalog) {
    document.body.append(quote);
    build(catalog, null);
    paint();
    if (location.hash === "#mapa-telas") catalog.scrollIntoView();
    return;
  }

  const detail = document.getElementById("screen-detail");
  if (!detail) return;
  const slug = window.CONTAINER_LED_TELA_SLUG || new URLSearchParams(location.search).get("slug") || decodeURIComponent(location.pathname.split("/").filter(Boolean).pop() || "");
  const current = telas.find(t => t.slug === slug);
  if (!current) return;
  const section = document.createElement("section");
  section.id = "mapa-telas";
  section.className = "tmap-section";
  const old = detail.querySelector(".screen-map-section");
  if (old) {
    const maps = old.querySelector(".screen-maps-button");
    old.replaceWith(section);
    build(section, current);
    if (maps) section.querySelector(".tmap-head").append(maps);
  } else {
    detail.querySelector(".screen-facts")?.after(section);
    build(section, current);
  }
  pager(current);
  document.body.append(quote);
  paint();
})();
