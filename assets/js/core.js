/* =========================================================================
   Portfólio do Gustavo — movimento e interações gerais (todas as páginas)
   Tudo em JavaScript puro, sem bibliotecas.
   ========================================================================= */
(function () {
  "use strict";

  const reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const toque = window.matchMedia("(hover: none), (pointer: coarse)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pagina = document.body.dataset.pagina || "inicio";

  /* ------------------------------------------------ utilidades globais */
  let toastTimer = 0;
  function toast(msg, ms = 3200) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-on"), ms);
  }
  function el(tag, attrs = {}, ...filhos) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "html") n.innerHTML = v;
      else if (k === "text") n.textContent = v;
      else if (k.startsWith("on") && typeof v === "function") n.addEventListener(k.slice(2), v);
      else if (k === "style" && typeof v === "object") {
        for (const [p, val] of Object.entries(v)) {
          if (p.startsWith("--")) n.style.setProperty(p, val);
          else n.style[p] = val;
        }
      } else n.setAttribute(k, v === true ? "" : v);
    }
    for (const f of filhos.flat()) {
      if (f == null || f === false) continue;
      n.append(f.nodeType ? f : document.createTextNode(String(f)));
    }
    return n;
  }
  window.G = { $, $$, el, toast, clamp, lerp, reduz, toque, pagina };

  /* ------------------------------------------------ casca comum: topo, rodapé, cursor, cortina */
  const MENU = [
    ["inicio", "index.html", "Início"],
    ["sites", "sites.html", "Sites"],
    ["sistemas", "sistemas.html", "Sistemas"],
    ["processo", "index.html#processo", "Como trabalho"],
    ["contato", "index.html#contato", "Contato"],
  ];
  function montaCasca() {
    const antes = document.body.firstChild;
    const add = (n) => document.body.insertBefore(n, antes);
    add(el("div", { class: "cursor", id: "cursor" }));
    add(el("div", { class: "cursor-anel", id: "cursor-anel" }, el("span", { class: "cursor-anel__txt", id: "cursor-txt" })));
    add(el("div", { class: "grain", "aria-hidden": "true" }));
    add(el("div", { class: "progresso", id: "progresso" }));
    const naInicio = pagina === "inicio";
    const link = ([id, href, txt]) => {
      const h = naInicio && href.startsWith("index.html#") ? href.slice(10) : href;
      const ativo = id === pagina || (pagina === "sistema" && id === "sistemas");
      return el("a", { href: h, class: ativo ? "is-ativo" : null, "data-id": id }, txt);
    };
    add(el("header", { class: "topo", id: "topo" },
      el("div", { class: "topo__barra" },
        el("a", { href: "index.html", class: "marca", html: "gustavo<b>.</b>" }),
        el("nav", { class: "topo__menu", id: "menu" }, MENU.map(link)),
        el("a", { href: naInicio ? "#contato" : "index.html#contato", class: "btn btn--cheio btn--pequeno topo__cta magnetic" }, "Vamos conversar"),
        el("button", { class: "topo__menu-btn", id: "menu-btn", "aria-label": "Abrir menu" }, el("span"), el("span")),
      )));
    if (!$(".rodape")) {
      document.body.append(el("footer", { class: "rodape" },
        el("div", { class: "wrap rodape__linha" },
          el("span", { class: "marca", html: "gustavo<b>.</b>" }),
          el("nav", { class: "rodape__links" }, MENU.slice(0, 3).map(([, h, t]) => el("a", { href: h }, t))),
          el("a", { href: "#", class: "rodape__topo", onclick: (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: "smooth" }); } }, "Voltar ao topo ↑"),
        )));
    }
    document.body.append(el("div", { class: "toast", id: "toast", role: "status", "aria-live": "polite" }));
    document.body.append(el("div", { class: "cortina", id: "cortina", "aria-hidden": "true" }, el("span", { class: "cortina__txt", id: "cortina-txt" })));
  }
  montaCasca();

  /* ------------------------------------------------ transição entre páginas */
  const cortina = $("#cortina");
  const cortinaTxt = $("#cortina-txt");
  const chegouPorTransicao = sessionStorage.getItem("g-cortina");
  if (chegouPorTransicao && !reduz) {
    cortinaTxt.textContent = chegouPorTransicao;
    cortina.classList.add("is-coberta");
    requestAnimationFrame(() => requestAnimationFrame(() => {
      cortina.classList.add("is-saindo");
      cortina.classList.remove("is-coberta");
      setTimeout(() => cortina.classList.remove("is-saindo"), 900);
    }));
  }
  sessionStorage.removeItem("g-cortina");
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank" || a.hasAttribute("download")) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname)) return;
    if (url.pathname === location.pathname) return; // âncora na mesma página
    e.preventDefault();
    const rotulo = a.dataset.rotulo || a.textContent.replace(/[→↗←]/g, "").trim().split("\n")[0].slice(0, 28);
    sessionStorage.setItem("g-cortina", rotulo);
    if (reduz) { location.href = url.href; return; }
    cortinaTxt.textContent = rotulo;
    cortina.classList.add("is-entrando");
    setTimeout(() => { location.href = url.href; }, 620);
  });
  addEventListener("pageshow", (e) => { if (e.persisted) cortina.classList.remove("is-entrando", "is-coberta"); });

  /* ------------------------------------------------ carregamento (só na página inicial, 1ª visita) */
  const loader = $("#loader");
  const semLoader = /[?&]semloader\b/.test(location.search);
  if (semLoader) document.documentElement.classList.add("sem-loader");
  function revelaTopo() {
    document.body.classList.remove("is-loading");
    setTimeout(() => {
      document.body.classList.add("is-pronto");
      $$(".topo-pagina [data-revela], .topo-pagina .linha-mask, #inicio [data-revela], #inicio .linha-mask").forEach((n) => n.classList.add("is-in"));
      $("#hero-titulo")?.classList.add("is-in");
      // chegou com âncora (ex.: index.html#contato): rola até ela depois de liberar a página
      if (location.hash.length > 1) {
        const alvoHash = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (alvoHash) setTimeout(() => alvoHash.scrollIntoView({ behavior: reduz ? "auto" : "smooth" }), 150);
      }
    }, chegouPorTransicao ? 380 : 120);
  }
  if (loader && !semLoader && sessionStorage.getItem("g-visto") !== "1") {
    const pct = $("#loader-pct"), barra = $("#loader-barra");
    let atual = 0;
    const inicio = performance.now();
    const minimo = reduz ? 350 : 1700;
    (function tick() {
      const passou = performance.now() - inicio;
      const teto = document.readyState === "complete" ? 100 : 86;
      atual = lerp(atual, Math.min(teto, (passou / minimo) * 100), 0.12);
      const n = Math.round(atual);
      pct.textContent = n;
      barra.style.width = n + "%";
      if (n >= 99 && passou >= minimo && document.readyState === "complete") {
        pct.textContent = 100;
        setTimeout(() => {
          loader.classList.add("is-done");
          sessionStorage.setItem("g-visto", "1");
          setTimeout(revelaTopo, 250);
          setTimeout(() => loader.remove(), 1400);
        }, 180);
        return;
      }
      requestAnimationFrame(tick);
    })();
  } else {
    loader?.remove();
    revelaTopo();
  }

  /* ------------------------------------------------ cursor */
  const cursor = $("#cursor");
  const anel = $("#cursor-anel");
  const cursorTxt = $("#cursor-txt");
  const mouse = { x: innerWidth / 2, y: innerHeight / 2, ax: innerWidth / 2, ay: innerHeight / 2 };
  const rotulos = { testar: "testar", abrir: "abrir ↗", arraste: "arraste", vivo: "ao vivo" };
  if (!toque) {
    cursor.classList.add("is-hidden");
    anel.classList.add("is-hidden");
    addEventListener("mousemove", (e) => {
      if (anel.classList.contains("is-hidden") && !document.hidden) {
        cursor.classList.remove("is-hidden");
        anel.classList.remove("is-hidden");
        mouse.ax = e.clientX; mouse.ay = e.clientY;
      }
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      cursor.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0)`;
    }, { passive: true });
    (function seguir() {
      mouse.ax = lerp(mouse.ax, mouse.x, 0.18);
      mouse.ay = lerp(mouse.ay, mouse.y, 0.18);
      anel.style.transform = `translate3d(${mouse.ax}px, ${mouse.ay}px, 0)`;
      requestAnimationFrame(seguir);
    })();
    document.addEventListener("mouseover", (e) => {
      const alvoEl = e.target.closest("a, button, [data-cursor], input, textarea, select, label");
      anel.classList.remove("is-hover", "is-label");
      // dentro dos sistemas o cursor fica discreto para não atrapalhar
      document.body.classList.toggle("cursor-discreto", !!e.target.closest(".janela, .nav-falso iframe"));
      if (!alvoEl) return;
      if (alvoEl.closest(".janela")) { anel.classList.add("is-hover"); return; }
      const r = alvoEl.dataset.cursor;
      if (r && rotulos[r]) {
        cursorTxt.textContent = rotulos[r];
        anel.classList.add("is-label");
      } else anel.classList.add("is-hover");
    });
    document.addEventListener("mouseleave", () => { cursor.classList.add("is-hidden"); anel.classList.add("is-hidden"); });
    document.addEventListener("mouseenter", () => { cursor.classList.remove("is-hidden"); anel.classList.remove("is-hidden"); });
  }

  /* ------------------------------------------------ topo, progresso, menu */
  const topo = $("#topo");
  const progresso = $("#progresso");
  let ultimoY = scrollY;
  function aoRolarTopo() {
    const y = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    progresso.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    if (pagina === "sistema" && innerWidth > 1080) return; // no computador, na página do sistema o topo fica sempre à mostra
    if (y > 140 && y > ultimoY + 4) topo.classList.add("is-escondido");
    else if (y < ultimoY - 4 || y < 140) topo.classList.remove("is-escondido");
    ultimoY = y;
  }
  $("#menu-btn").addEventListener("click", () => topo.classList.toggle("menu-aberto"));
  $$("#menu a").forEach((a) => a.addEventListener("click", () => topo.classList.remove("menu-aberto")));
  function menuAtivo() {
    if (pagina !== "inicio") return;
    const secoes = [["processo", $("#processo")], ["contato", $("#contato")]];
    let ativo = "inicio";
    for (const [id, s] of secoes) if (s && s.getBoundingClientRect().top < innerHeight * 0.45) ativo = id;
    $$("#menu a").forEach((a) => a.classList.toggle("is-ativo", a.dataset.id === ativo));
  }

  /* ------------------------------------------------ aparecer ao rolar */
  const obs = new IntersectionObserver((itens) => {
    for (const it of itens) {
      if (!it.isIntersecting) continue;
      it.target.classList.add("is-in");
      obs.unobserve(it.target);
    }
  }, { rootMargin: "0px 0px -10% 0px", threshold: 0.06 });
  function observarRevela(raiz = document) {
    $$("[data-revela], .titulo, .contato__grande, .passo", raiz).forEach((n) => {
      if (n.closest("#inicio, .topo-pagina")) return;
      obs.observe(n);
    });
  }
  observarRevela();
  window.G.observarRevela = observarRevela;

  /* ------------------------------------------------ troca de palavras */
  const troca = $("#troca");
  if (troca) {
    const palavras = $$("span", troca);
    let i = 0;
    setInterval(() => {
      if (document.hidden) return;
      const velho = palavras[i];
      i = (i + 1) % palavras.length;
      velho.classList.remove("is-atual");
      velho.classList.add("is-saindo");
      palavras[i].classList.remove("is-saindo");
      palavras[i].classList.add("is-atual");
      setTimeout(() => velho.classList.remove("is-saindo"), 900);
    }, 2400);
  }

  /* ------------------------------------------------ canvas: esfera de pontos */
  (function esfera() {
    const cv = $("#hero-canvas");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    let w = 0, h = 0, dpr = 1, pts = [], visivel = true;
    const m = { x: -9999, y: -9999, rx: 0, ry: 0 };
    const centroX = +(cv.dataset.x || 0.7);
    function monta() {
      dpr = Math.min(2, devicePixelRatio || 1);
      w = cv.clientWidth;
      h = cv.clientHeight;
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = w < 700 ? 520 : +(cv.dataset.pontos || 1150);
      pts = [];
      const ouro = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < n; i++) {
        const y = 1 - (i / (n - 1)) * 2;
        const raio = Math.sqrt(1 - y * y);
        const th = ouro * i;
        pts.push({ x: Math.cos(th) * raio, y, z: Math.sin(th) * raio, s: Math.random(), ox: 0, oy: 0 });
      }
    }
    cv.parentElement.addEventListener("mousemove", (e) => {
      const r = cv.getBoundingClientRect();
      m.x = e.clientX - r.left;
      m.y = e.clientY - r.top;
    });
    cv.parentElement.addEventListener("mouseleave", () => { m.x = m.y = -9999; });
    new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(cv);
    addEventListener("resize", monta);
    monta();
    let t = 0;
    function quadro() {
      requestAnimationFrame(quadro);
      if (!visivel || document.hidden) return;
      t += reduz ? 0 : 0.0022;
      ctx.clearRect(0, 0, w, h);
      const cx = w < 900 ? w * 0.5 : w * centroX;
      const cy = h * 0.5;
      const R = Math.min(w < 900 ? w * 0.42 : w * (+(cv.dataset.r || 0.26)), h * 0.42);
      const alvoX = m.x > -1000 ? (m.y - cy) / h * 0.9 : 0;
      const alvoY = m.x > -1000 ? (m.x - cx) / w * 1.4 : 0;
      m.rx = lerp(m.rx, alvoX, 0.04);
      m.ry = lerp(m.ry, alvoY, 0.04);
      const ay = t * 6 + m.ry, ax = 0.35 + m.rx;
      const cyy = Math.cos(ay), syy = Math.sin(ay), cxx = Math.cos(ax), sxx = Math.sin(ax);
      const perto = [];
      for (const p of pts) {
        const pulso = 1 + Math.sin(t * 40 + p.s * 12) * 0.018;
        const x = p.x * pulso, y = p.y * pulso, z = p.z * pulso;
        const x1 = x * cyy - z * syy;
        const z1 = x * syy + z * cyy;
        const y1 = y * cxx - z1 * sxx;
        const z2 = y * sxx + z1 * cxx;
        const persp = 2.6 / (2.6 + z2);
        let sx = cx + x1 * R * persp;
        let sy = cy + y1 * R * persp;
        const dx = sx - m.x, dy = sy - m.y;
        const d2 = dx * dx + dy * dy;
        let ox = 0, oy = 0;
        if (d2 < 16000) {
          const d = Math.sqrt(d2) || 1;
          const f = (1 - d / 126) * 26;
          ox = (dx / d) * f;
          oy = (dy / d) * f;
          if (z2 < 0.2) perto.push([sx + ox, sy + oy, d]);
        }
        p.ox = lerp(p.ox, ox, 0.15);
        p.oy = lerp(p.oy, oy, 0.15);
        sx += p.ox;
        sy += p.oy;
        const prof = (1 - z2) / 2;
        const tam = 0.5 + prof * 1.9;
        const hue = 250 - (p.y + 1) * 60 + Math.sin(t * 8 + p.s) * 10;
        ctx.fillStyle = `hsla(${hue}, 95%, ${55 + prof * 20}%, ${0.15 + prof * 0.85})`;
        ctx.beginPath();
        ctx.arc(sx, sy, tam, 0, 6.283);
        ctx.fill();
      }
      if (perto.length) {
        ctx.lineWidth = 0.6;
        for (const [px, py, d] of perto) {
          ctx.strokeStyle = `rgba(198,255,74,${(1 - d / 126) * 0.55})`;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(px, py);
          ctx.stroke();
        }
      }
    }
    quadro();
  })();

  /* ------------------------------------------------ tags que flutuam no topo */
  $$(".hero__tag").forEach((tag, i) => {
    tag.animate(
      [{ transform: "translate(0,0)" }, { transform: `translate(${(i % 2 ? -1 : 1) * 14}px, ${-18 - i * 3}px)` }],
      { duration: 3800 + i * 500, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }
    );
  });

  /* ------------------------------------------------ botões magnéticos */
  if (!toque) {
    document.addEventListener("mousemove", (e) => {
      const b = e.target.closest(".magnetic");
      $$(".magnetic.is-mag").forEach((x) => {
        if (x !== b) { x.classList.remove("is-mag"); x.style.setProperty("--bx", "0px"); x.style.setProperty("--by", "0px"); }
      });
      if (!b) return;
      const r = b.getBoundingClientRect();
      b.classList.add("is-mag");
      b.style.setProperty("--bx", ((e.clientX - r.left - r.width / 2) * 0.28).toFixed(1) + "px");
      b.style.setProperty("--by", ((e.clientY - r.top - r.height / 2) * 0.35).toFixed(1) + "px");
    }, { passive: true });
  }

  /* ------------------------------------------------ cartões com inclinação e luz */
  function ligaCartoes(raiz = document) {
    if (toque) return;
    $$(".cartao, .porta", raiz).forEach((c) => {
      c.addEventListener("mousemove", (e) => {
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        c.style.setProperty("--ry", ((px - 0.5) * 7).toFixed(2) + "deg");
        c.style.setProperty("--rx", ((0.5 - py) * 7).toFixed(2) + "deg");
        c.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
        c.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
      });
      c.addEventListener("mouseleave", () => { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
    });
  }
  ligaCartoes();
  window.G.ligaCartoes = ligaCartoes;

  /* ------------------------------------------------ contadores */
  const obsConta = new IntersectionObserver((itens) => {
    for (const it of itens) {
      if (!it.isIntersecting) continue;
      obsConta.unobserve(it.target);
      const fim = +it.target.dataset.conta;
      const t0 = performance.now();
      (function passo(now) {
        const p = clamp((now - t0) / 1600, 0, 1);
        it.target.textContent = Math.round(fim * (1 - Math.pow(1 - p, 4)));
        if (p < 1) requestAnimationFrame(passo);
        else if (fim === 0) it.target.innerHTML = "0<sup>✓</sup>";
      })(t0);
    }
  }, { threshold: 0.6 });
  $$("[data-conta]").forEach((n) => obsConta.observe(n));

  /* ------------------------------------------------ manifesto: palavras acendem com a rolagem */
  const man = $("#manifesto");
  const palavrasMan = [];
  if (man) {
    const texto = man.textContent.trim();
    man.textContent = "";
    texto.split(/\s+/).forEach((p, i, arr) => {
      const destaque = /^\*.*\*[.,]?$/.test(p);
      const s = el("span", { class: "palavra" + (destaque ? " is-destaque" : "") }, p.replace(/\*/g, ""));
      man.append(s, i < arr.length - 1 ? " " : "");
      palavrasMan.push(s);
    });
  }
  function aoRolarManifesto() {
    if (!man) return;
    const r = man.getBoundingClientRect();
    const p = clamp((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35), 0, 1);
    const n = Math.floor(p * palavrasMan.length * 1.05);
    palavrasMan.forEach((s, i) => s.classList.toggle("is-acesa", i < n));
  }

  /* ------------------------------------------------ rolagem lateral (página de sites) */
  const hor = $("#horizontal");
  const trilho = $("#trilho");
  let horAtivo = false, horDist = 0;
  function medeHorizontal() {
    if (!hor || !trilho) return;
    horAtivo = innerWidth > 900 && trilho.children.length > 0;
    if (!horAtivo) { hor.style.height = ""; trilho.style.transform = ""; return; }
    horDist = Math.max(0, trilho.scrollWidth - innerWidth);
    hor.style.height = horDist + innerHeight + "px";
  }
  function aoRolarHorizontal() {
    if (!horAtivo) return;
    const r = hor.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, hor.offsetHeight - innerHeight), 0, 1);
    trilho.style.transform = `translate3d(${-p * horDist}px,0,0)`;
    const paineis = trilho.querySelectorAll(".painel");
    const n = paineis.length;
    const atual = $("#painel-atual");
    if (atual) atual.textContent = String(Math.min(n, Math.round(p * (n - 1)) + 1)).padStart(2, "0");
    $("#painel-trilha")?.style.setProperty("transform", `scaleX(${p})`);
    paineis.forEach((pn, i) => {
      const centro = i / Math.max(1, n - 1);
      const d = clamp(1 - Math.abs(p - centro) * (n - 1) * 0.8, 0, 1);
      pn.style.setProperty("--foco", d.toFixed(3));
    });
  }
  window.G.medeHorizontal = medeHorizontal;

  /* ------------------------------------------------ linha do processo */
  function aoRolarProcesso() {
    const ps = $("#passos");
    if (!ps) return;
    const r = ps.getBoundingClientRect();
    const p = clamp((innerHeight * 0.6 - r.top) / r.height, 0, 1);
    $("#passos-linha").style.transform = `scaleY(${p})`;
  }

  /* ------------------------------------------------ faixa acelera com a rolagem */
  const faixa = $("#faixa");
  if (faixa) {
    faixa.append(faixa.firstElementChild.cloneNode(true));
    let velo = 0, ultimoScroll = scrollY;
    (function faixaLoop() {
      const dy = scrollY - ultimoScroll;
      ultimoScroll = scrollY;
      velo = lerp(velo, dy, 0.1);
      const anim = faixa.getAnimations()[0];
      if (anim) anim.playbackRate = 1 + Math.min(6, Math.abs(velo) * 0.15);
      faixa.style.transform = `skewX(${clamp(-velo * 0.25, -10, 10)}deg)`;
      requestAnimationFrame(faixaLoop);
    })();
  }

  /* ------------------------------------------------ rolagem: tudo junto num quadro */
  let pedido = false;
  function aoRolar() {
    if (pedido) return;
    pedido = true;
    requestAnimationFrame(() => {
      pedido = false;
      aoRolarTopo();
      menuAtivo();
      aoRolarManifesto();
      aoRolarHorizontal();
      aoRolarProcesso();
    });
  }
  addEventListener("scroll", aoRolar, { passive: true });
  addEventListener("resize", () => { medeHorizontal(); aoRolar(); });
  window.G.aoRolar = aoRolar;

  /* ------------------------------------------------ contato: mensagem que se monta */
  const bolha = $("#briefing-bolha");
  if (bolha) {
    const escolhas = { tipo: [], quem: [] };
    const montaMensagem = () => {
      const tipo = escolhas.tipo;
      const quem = escolhas.quem[0];
      const rotina = $("#briefing-texto").value.trim();
      let txt = "Oi, Gustavo! Vi o seu portfólio.";
      if (tipo.length) {
        const lista = tipo.length > 1 ? tipo.slice(0, -1).join(", ") + " e " + tipo.at(-1) : tipo[0];
        txt += `\nPreciso de ${lista}${quem ? " " + quem : ""}.`;
      } else if (quem) txt += `\nTenho um projeto ${quem}.`;
      if (rotina) txt += `\n\nHoje funciona assim: ${rotina}`;
      if (!tipo.length && !quem && !rotina) txt += "\nQuero conversar sobre um projeto.";
      return txt;
    };
    let digitando = 0;
    const atualizaBolha = () => {
      const alvoTxt = montaMensagem();
      cancelAnimationFrame(digitando);
      let atualTxt = bolha.textContent;
      let comum = 0;
      while (comum < atualTxt.length && atualTxt[comum] === alvoTxt[comum]) comum++;
      atualTxt = atualTxt.slice(0, comum);
      $("#briefing-status").textContent = "digitando…";
      (function digita() {
        if (atualTxt.length < alvoTxt.length) {
          atualTxt = alvoTxt.slice(0, atualTxt.length + 3);
          bolha.textContent = atualTxt;
          digitando = requestAnimationFrame(digita);
        } else {
          bolha.textContent = alvoTxt;
          $("#briefing-status").textContent = "online · responde rápido";
        }
      })();
      const c = window.CONTATO || {};
      $("#btn-whats").href = c.whatsapp ? `https://wa.me/${c.whatsapp}?text=${encodeURIComponent(alvoTxt)}` : "#";
      $("#btn-email").href = c.email ? `mailto:${c.email}?subject=${encodeURIComponent("Projeto pelo portfólio")}&body=${encodeURIComponent(alvoTxt)}` : "#";
    };
    $$(".opcoes").forEach((grupo) => {
      grupo.addEventListener("click", (e) => {
        const b = e.target.closest(".opcao");
        if (!b) return;
        if (grupo.hasAttribute("data-unico")) {
          const ligado = b.classList.contains("is-on");
          $$(".opcao", grupo).forEach((x) => x.classList.remove("is-on"));
          if (!ligado) b.classList.add("is-on");
        } else b.classList.toggle("is-on");
        escolhas[grupo.dataset.grupo] = $$(".opcao.is-on", grupo).map((x) => x.dataset.v);
        atualizaBolha();
      });
    });
    $("#briefing-texto").addEventListener("input", atualizaBolha);
    ["#btn-whats", "#btn-email"].forEach((sel) => {
      $(sel).addEventListener("click", (e) => {
        if ($(sel).getAttribute("href") === "#") {
          e.preventDefault();
          toast("Esse contato ainda não foi configurado. Por enquanto, me chame pelo GitHub.");
        }
      });
    });
    atualizaBolha();
  }

  /* ------------------------------------------------ início */
  addEventListener("load", () => { medeHorizontal(); aoRolar(); });
  document.addEventListener("DOMContentLoaded", () => { medeHorizontal(); aoRolar(); });
})();
