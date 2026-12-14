/* =========================================================================
   Vitrines dos sites: navegador com espiada ao vivo + uma "isca" interativa
   ========================================================================= */
(function () {
  "use strict";
  const { $, $$, el, toast, clamp } = window.G;

  const SITES = [
    {
      id: "inplak",
      vivo: false,
      nome: "Grupo Inplak",
      tipo: "Comunicação visual · fachadas",
      url: "https://inplaklayouts-alt.github.io/site-da-inplak/",
      logo: "assets/img/marcas/inplak.webp",
      cor: "#69C202",
      corTexto: "#0b1a05",
      texto: "O site de uma empresa que cria, fabrica e instala fachadas, totens e mobiliário para supermercados.",
      itens: [
        "Simulador de fachada: escolha a loja, escreva o nome, teste cores e veja de dia e à noite",
        "Folder virtual que vira a página como uma revista",
        "Projetos, cases e blog, com pedido de orçamento direto no WhatsApp",
      ],
      isca: iscaFachada,
    },
    {
      id: "provarejo",
      vivo: false,
      nome: "Provarejo Engenharia",
      tipo: "Engenharia para o varejo",
      url: "https://inplaklayouts-alt.github.io/site-da-provarejo/",
      logo: "assets/img/marcas/provarejo.png",
      cor: "#ff6a13",
      corTexto: "#1a0c03",
      texto: "Construção e reforma de lojas e supermercados, com cara de canteiro de obras do jeito certo.",
      itens: [
        "Planejador de obra: escolha o tipo, a área e veja um cronograma estimado",
        "Placa de obra que mostra a situação de cada etapa",
        "Obras e cases separados por tipo de serviço",
      ],
      isca: iscaObra,
    },
    {
      id: "mobile",
      vivo: false,
      nome: "Mobile Expositores",
      tipo: "Expositores e mobiliário",
      url: "https://inplaklayouts-alt.github.io/site-da-mobile/",
      logo: "assets/img/marcas/mobile.png",
      cor: "#4caf50",
      corTexto: "#06150a",
      texto: "Expositores, balcões e móveis para o varejo, aprovados em 3D antes de cortar a primeira chapa.",
      itens: [
        "Expositor em 3D que gira na mão e abre em vista explodida",
        "Configurador: monte o seu expositor e peça o orçamento",
        "Do projeto 3D à fábrica, com caderno técnico",
      ],
      isca: iscaExpositor,
    },
    {
      id: "poramor",
      nome: "Por Amor Pet Shop",
      tipo: "Pet shop · projeto da turma",
      url: "https://gustavoevil3228.github.io/site-por-amor/",
      logo: "assets/img/marcas/poramor.png",
      cor: "#a9c3ff",
      corTexto: "#0d2d80",
      texto: "O site de um pet shop feito por uma turma: time, projetos, calendário e um guia de adoção responsável.",
      itens: [
        "Quiz \"Qual pet combina com você?\" com 6 perguntas",
        "Calculadora da idade do pet em anos humanos",
        "Time, projetos e eventos gerados a partir de arquivos de dados",
      ],
      isca: iscaQuiz,
    },
  ];

  const seta = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  const cadeado = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

  /* ------------------------------------------------------------ painel */
  function montaPainel(s, i) {
    const vivo = s.vivo !== false;
    const dica = vivo
      ? (G.toque ? "toque para ver o site ao vivo" : "passe o mouse para espiar · clique para ver ao vivo")
      : (G.toque ? "toque para ver a página inteira" : "passe o mouse para espiar · clique para ver a página inteira");
    const tela = el("div", { class: "nav-falso__tela" },
      el("img", { src: `assets/img/sites/${s.id}.jpg`, alt: `Página inicial do site ${s.nome}`, loading: "lazy" }),
      el("div", { class: "nav-falso__lanterna" }, el("span", {}, dica)),
    );
    const rotuloAbrir = vivo ? "▶ Ver ao vivo aqui" : "▶ Ver a página inteira";
    const btnVivo = el("button", { class: "nav-falso__vivo-btn", type: "button" }, rotuloAbrir);
    const nav = el("div", { class: "nav-falso" },
      el("div", { class: "nav-falso__barra" },
        el("div", { class: "nav-falso__bolas" }, el("i"), el("i"), el("i")),
        el("div", { class: "nav-falso__url", html: cadeado + s.url.replace("https://", "") }),
        el("span", { class: "nav-falso__ao-vivo" }, vivo ? "ao vivo" : "prévia"),
      ),
      tela,
      btnVivo,
    );
    ligaNavegador(nav, tela, btnVivo, s, vivo, rotuloAbrir);

    const isca = el("div", { class: "isca" });
    const painel = el("article", { class: "painel", id: "site-" + s.id, style: { "--c": s.cor, "--ci": s.corTexto } },
      el("div", { class: "painel__info" },
        el("div", { class: "painel__num" }, el("b", {}, String(i + 1).padStart(2, "0")), "—", s.tipo),
        el("img", { class: "painel__logo", src: s.logo, alt: s.nome, loading: "lazy" }),
        el("h3", {}, s.nome),
        el("p", {}, s.texto),
        el("ul", { class: "painel__lista" }, s.itens.map((t) => el("li", {}, t))),
        el("div", { class: "painel__acoes" },
          el("a", { class: "btn btn--cheio btn--pequeno magnetic", href: s.url, target: "_blank", rel: "noopener", "data-cursor": "abrir", html: "Abrir o site " + seta }),
        ),
      ),
      el("div", { class: "painel__palco" }, nav, isca),
    );
    s.isca(isca, s);
    return painel;
  }

  /* navegador: lanterna com o mouse e, ao clicar, o site ao vivo dentro dele.
     Os sites que se protegem contra aparecer dentro de outro site (Inplak, Provarejo e Mobile)
     mostram a página inteira rolando sozinha, numa foto feita do site de verdade. */
  function ligaNavegador(nav, tela, btn, s, vivo, rotuloAbrir) {
    let aberto = null, carregando = null, mexendo = false, visivel = false, iframe = null;
    tela.addEventListener("mousemove", (e) => {
      mexendo = true;
      const r = tela.getBoundingClientRect();
      tela.style.setProperty("--mx", e.clientX - r.left + "px");
      tela.style.setProperty("--my", e.clientY - r.top + "px");
    });
    tela.addEventListener("mouseleave", () => { mexendo = false; });
    // sem o mouse em cima, a lanterna passeia sozinha para chamar atenção
    new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(tela);
    const fase = Math.random() * 6;
    (function passeia(t) {
      requestAnimationFrame(passeia);
      if (mexendo || aberto || !visivel || G.reduz) return;
      const k = t / 1000 + fase;
      tela.style.setProperty("--mx", (50 + Math.sin(k * 0.7) * 32).toFixed(1) + "%");
      tela.style.setProperty("--my", (45 + Math.sin(k * 1.1) * 24).toFixed(1) + "%");
    })(0);
    tela.setAttribute("data-cursor", "vivo");
    const ajusta = () => {
      if (!iframe) return;
      const esc = tela.clientWidth / 1440;
      iframe.style.transform = `scale(${esc})`;
      iframe.style.height = tela.clientHeight / esc + "px";
    };
    new ResizeObserver(ajusta).observe(tela);

    function abreVivo() {
      carregando = el("div", { class: "nav-falso__carregando" }, el("div", {}, el("i"), "carregando o site de verdade…"));
      // sandbox sem "allow-top-navigation": o site de dentro nunca tira a pessoa do portfólio
      iframe = el("iframe", { src: s.url, title: "Site " + s.nome + " ao vivo", referrerpolicy: "no-referrer", sandbox: "allow-scripts allow-same-origin allow-forms allow-popups" });
      iframe.addEventListener("load", () => setTimeout(() => carregando?.classList.add("is-pronto"), 700));
      tela.append(iframe, carregando);
      ajusta();
      return iframe;
    }
    function abreRolo() {
      const img = el("img", { src: `assets/img/sites/${s.id}-inteiro.jpg`, alt: `Página inteira do site ${s.nome}` });
      const rolo = el("div", { class: "nav-falso__rolo", tabindex: "0" }, img);
      carregando = el("div", { class: "nav-falso__carregando" }, el("div", {}, el("i"), "abrindo a página inteira…"));
      tela.append(rolo, carregando);
      let parado = false, ultimo = 0, pos = 0;
      const para = () => { parado = true; };
      const segue = () => { parado = false; pos = rolo.scrollTop; };
      rolo.addEventListener("mouseenter", para);
      rolo.addEventListener("mouseleave", segue);
      rolo.addEventListener("touchstart", para, { passive: true });
      rolo.addEventListener("wheel", () => { pos = rolo.scrollTop; }, { passive: true });
      img.addEventListener("load", () => {
        carregando?.classList.add("is-pronto");
        (function anda(t) {
          if (!rolo.isConnected) return;
          requestAnimationFrame(anda);
          const dt = ultimo ? Math.min(50, t - ultimo) : 16;
          ultimo = t;
          if (parado || G.reduz) return;
          const max = rolo.scrollHeight - rolo.clientHeight;
          pos += dt * 0.09;
          if (pos >= max) pos = 0;
          rolo.scrollTop = pos;
        })(0);
      });
      return rolo;
    }
    function abre() {
      if (aberto) return;
      nav.classList.add("is-aberto", "is-vivo");
      aberto = vivo ? abreVivo() : abreRolo();
      tela.removeAttribute("data-cursor");
      btn.textContent = vivo ? "✕ Fechar ao vivo" : "✕ Fechar prévia";
    }
    function fecha() {
      aberto?.remove();
      carregando?.remove();
      aberto = null;
      iframe = null;
      carregando = null;
      nav.classList.remove("is-aberto", "is-vivo");
      tela.setAttribute("data-cursor", "vivo");
      btn.textContent = rotuloAbrir;
    }
    tela.addEventListener("click", () => { if (!aberto) abre(); });
    btn.addEventListener("click", (e) => { e.stopPropagation(); aberto ? fecha() : abre(); });
  }

  function cabecalhoIsca(rotulo, titulo, texto) {
    return el("div", {},
      el("div", { class: "isca__rotulo" }, rotulo),
      el("p", { class: "isca__titulo" }, titulo),
      texto ? el("p", { class: "isca__texto" }, texto) : null,
    );
  }
  function linkIsca(s, txt, caminho = "", escondido = false) {
    return el("a", { class: "isca__link", href: s.url + caminho, target: "_blank", rel: "noopener", hidden: escondido, "data-cursor": "abrir" }, txt + " →");
  }

  /* ------------------------------------------------------------ 1. fachada (Inplak) */
  function iscaFachada(box, s) {
    const svg = `
      <svg viewBox="0 0 320 150" class="fachada" role="img" aria-label="Fachada de loja simulada">
        <defs>
          <linearGradient id="ceu-dia" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8ec9ff"/><stop offset="1" stop-color="#dff1ff"/></linearGradient>
          <linearGradient id="ceu-noite" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#060b1f"/><stop offset="1" stop-color="#1b2550"/></linearGradient>
          <linearGradient id="vidro" x1="0" x2="1"><stop offset="0" stop-color="#9fd3ff" stop-opacity=".9"/><stop offset="1" stop-color="#3a6ea5" stop-opacity=".9"/></linearGradient>
          <filter id="brilho" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        <rect class="f-ceu" width="320" height="150" fill="url(#ceu-dia)"/>
        <g class="f-estrelas" opacity="0">${Array.from({ length: 18 }, () => `<circle cx="${(Math.random() * 320).toFixed(0)}" cy="${(Math.random() * 40).toFixed(0)}" r="${(Math.random() * 0.9 + 0.3).toFixed(1)}" fill="#fff"/>`).join("")}</g>
        <rect y="128" width="320" height="22" fill="#5d6470"/>
        <rect y="126" width="320" height="3" fill="#8b919b"/>
        <rect class="f-corpo" x="40" y="44" width="240" height="84" fill="#013E69"/>
        <rect class="f-faixa" x="40" y="44" width="240" height="30" fill="#012640"/>
        <rect x="40" y="74" width="240" height="3" fill="#ffffff" opacity=".25"/>
        <text class="f-nome" x="160" y="65" text-anchor="middle" font-family="Space Grotesk, Arial" font-weight="700" font-size="17" fill="#ffffff" letter-spacing="1">SUA LOJA</text>
        <rect x="70" y="86" width="60" height="42" fill="url(#vidro)"/>
        <rect x="140" y="86" width="40" height="42" fill="url(#vidro)"/><rect x="159" y="86" width="2" height="42" fill="#1b2a3a"/>
        <rect x="190" y="86" width="60" height="42" fill="url(#vidro)"/>
        <rect class="f-luz" x="70" y="86" width="180" height="42" fill="#ffe9a8" opacity="0"/>
        <g class="f-totem"><rect x="292" y="50" width="16" height="78" fill="#2b2f36"/><rect class="f-totem-cor" x="290" y="52" width="20" height="40" rx="2" fill="#69C202"/></g>
      </svg>`;
    const cores = [["#013E69", "#012640"], ["#b4232d", "#7d1820"], ["#1f7a3a", "#145028"], ["#ff6a13", "#b3480a"], ["#2b2f36", "#15171b"]];
    const controles = el("div", { class: "fachada__ctrl" });
    const nome = el("input", { class: "fachada__nome", maxlength: "14", value: "SUA LOJA", "aria-label": "Nome da loja" });
    const corBox = el("div", { class: "fachada__cores" });
    cores.forEach(([c, c2], i) => corBox.append(el("button", { class: "fachada__cor" + (i ? "" : " is-on"), style: { background: c }, "aria-label": "Cor " + (i + 1), "data-c": c, "data-c2": c2 })));
    const noite = el("button", { class: "fachada__noite", type: "button" }, "☾ Ver à noite");
    controles.append(nome, corBox, noite);
    const palco = el("div", { class: "fachada__palco", html: svg });
    const link = linkIsca(s, "O simulador completo tem letreiros e acabamentos");
    box.classList.add("isca--fachada");
    box.append(palco, el("div", {}, cabecalhoIsca("Simulador de fachada", "Escreva o nome da sua loja.", null), controles, link));
    const q = (sel) => palco.querySelector(sel);
    nome.addEventListener("input", () => { q(".f-nome").textContent = (nome.value || " ").toUpperCase(); });
    corBox.addEventListener("click", (e) => {
      const b = e.target.closest(".fachada__cor");
      if (!b) return;
      $$(".fachada__cor", corBox).forEach((x) => x.classList.toggle("is-on", x === b));
      q(".f-corpo").setAttribute("fill", b.dataset.c);
      q(".f-faixa").setAttribute("fill", b.dataset.c2);
    });
    let ehNoite = false;
    noite.addEventListener("click", () => {
      ehNoite = !ehNoite;
      palco.classList.toggle("is-noite", ehNoite);
      q(".f-ceu").setAttribute("fill", ehNoite ? "url(#ceu-noite)" : "url(#ceu-dia)");
      q(".f-estrelas").setAttribute("opacity", ehNoite ? "1" : "0");
      q(".f-luz").setAttribute("opacity", ehNoite ? ".35" : "0");
      q(".f-nome").setAttribute("filter", ehNoite ? "url(#brilho)" : "");
      q(".f-totem-cor").setAttribute("filter", ehNoite ? "url(#brilho)" : "");
      noite.textContent = ehNoite ? "☀ Ver de dia" : "☾ Ver à noite";
    });
  }

  /* ------------------------------------------------------------ 2. obra (Provarejo) */
  function iscaObra(box, s) {
    const etapas = ["Projeto", "Aprovação", "Execução", "Entrega"];
    const frases = [
      "A planta da sua loja, linha por linha.",
      "Documentos e ART aprovados. Carimbado!",
      "Estrutura subindo, com a loja podendo ficar aberta.",
      "Loja pronta para abrir as portas.",
    ];
    const svg = `
      <svg viewBox="0 0 220 120" class="obra" aria-hidden="true">
        <rect width="220" height="120" fill="#14161c"/>
        <g class="o-grade" stroke="#ff6a13" stroke-opacity=".14">${Array.from({ length: 12 }, (_, i) => `<line x1="${i * 20}" y1="0" x2="${i * 20}" y2="120"/>`).join("")}${Array.from({ length: 7 }, (_, i) => `<line x1="0" y1="${i * 20}" x2="220" y2="${i * 20}"/>`).join("")}</g>
        <g class="o-planta" fill="none" stroke="#7fb8ff" stroke-width="1.2" stroke-dasharray="4 3"><rect x="40" y="38" width="140" height="68"/><line x1="40" y1="58" x2="180" y2="58"/><rect x="95" y="76" width="30" height="30"/></g>
        <g class="o-carimbo"><rect x="128" y="10" width="78" height="26" rx="4" fill="none" stroke="#3ddc84" stroke-width="2.5"/><text x="167" y="28" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="#3ddc84">APROVADO</text></g>
        <g class="o-estrutura"><rect x="40" y="58" width="140" height="48" fill="#3a3f4a"/><rect x="40" y="38" width="140" height="20" fill="#4a5160"/>
          <g stroke="#ffb27a" stroke-width="1.4">${Array.from({ length: 8 }, (_, i) => `<line x1="${40 + i * 20}" y1="30" x2="${40 + i * 20}" y2="106"/>`).join("")}<line x1="36" y1="48" x2="184" y2="48"/><line x1="36" y1="78" x2="184" y2="78"/></g>
          <g class="o-grua"><line x1="196" y1="106" x2="196" y2="8" stroke="#ffcc00" stroke-width="3"/><line x1="150" y1="10" x2="214" y2="10" stroke="#ffcc00" stroke-width="3"/><line class="o-cabo" x1="160" y1="10" x2="160" y2="34" stroke="#ddd"/><rect class="o-carga" x="154" y="34" width="12" height="8" fill="#ff6a13"/></g></g>
        <g class="o-loja"><rect x="40" y="44" width="140" height="62" fill="#f4f1ea"/><rect x="40" y="44" width="140" height="18" fill="#ff6a13"/><text x="110" y="57" text-anchor="middle" font-family="Space Grotesk, Arial" font-weight="700" font-size="10" fill="#fff">SUA LOJA</text>
          <rect x="58" y="72" width="40" height="34" fill="#8cc6ff"/><rect x="122" y="72" width="40" height="34" fill="#8cc6ff"/><rect x="102" y="76" width="16" height="30" fill="#4a5160"/>
          <g class="o-confete">${Array.from({ length: 16 }, (_, i) => `<rect x="${20 + Math.random() * 180}" y="-6" width="3" height="5" fill="${["#ff6a13", "#ffcc00", "#3ddc84", "#7fb8ff"][i % 4]}" style="--d:${(Math.random() * 1.2).toFixed(2)}s"/>`).join("")}</g></g>
        <rect y="106" width="220" height="14" fill="#2a2d35"/>
      </svg>`;
    const placa = el("div", { class: "placa" },
      el("div", { class: "placa__topo" }, "PLACA DE OBRA"),
      el("div", { class: "placa__linha" }, el("small", {}, "SITUAÇÃO"), el("b", { class: "placa__sit" }, "Projeto")),
      el("div", { class: "placa__barras" }, etapas.map((e) => el("i", { title: e }))),
    );
    const range = el("input", { type: "range", min: "0", max: "3", step: "1", value: "0", class: "obra__range", "aria-label": "Etapa da obra" });
    const legenda = el("div", { class: "obra__etapas" }, etapas.map((e) => el("span", {}, e)));
    const frase = el("p", { class: "isca__texto obra__frase" }, frases[0]);
    const link = linkIsca(s, "Planeje a sua obra no site", "", false);
    box.classList.add("isca--obra");
    box.append(
      el("div", { class: "obra__palco", html: svg }, placa),
      el("div", {}, el("div", { class: "isca__rotulo" }, "Arraste a obra"), el("p", { class: "isca__titulo" }, "Do projeto à inauguração."), range, legenda, frase, link),
    );
    const palco = box.querySelector(".obra__palco");
    function muda() {
      const v = +range.value;
      palco.dataset.etapa = v;
      placa.querySelector(".placa__sit").textContent = etapas[v];
      placa.querySelectorAll(".placa__barras i").forEach((b, i) => b.classList.toggle("is-on", i <= v));
      legenda.querySelectorAll("span").forEach((b, i) => b.classList.toggle("is-on", i === v));
      frase.textContent = frases[v];
    }
    range.addEventListener("input", muda);
    muda();
  }

  /* ------------------------------------------------------------ 3. expositor 3D (Mobile) */
  function iscaExpositor(box, s) {
    function cuboide(cls, w, h, d, tipo) {
      const c = el("div", { class: "cub " + cls, style: { width: w + "px", height: h + "px" } });
      const faces = [
        ["fr", w, h, `translateZ(${d / 2}px)`],
        ["tr", w, h, `rotateY(180deg) translateZ(${d / 2}px)`],
        ["dir", d, h, `rotateY(90deg) translateZ(${w / 2}px)`],
        ["esq", d, h, `rotateY(-90deg) translateZ(${w / 2}px)`],
        ["cima", w, d, `rotateX(90deg) translateZ(${h / 2}px)`],
        ["baixo", w, d, `rotateX(-90deg) translateZ(${h / 2}px)`],
      ];
      for (const [n, fw, fh, tf] of faces) {
        c.append(el("i", { class: `face face--${n} face--${tipo}`, style: { width: fw + "px", height: fh + "px", marginLeft: -fw / 2 + "px", marginTop: -fh / 2 + "px", transform: tf } }));
      }
      return c;
    }
    const cena = el("div", { class: "expo__cena", "data-cursor": "arraste" });
    const obj = el("div", { class: "expo" },
      cuboide("p-tampo", 150, 8, 80, "fruta"),
      cuboide("p-bandeja", 140, 6, 72, "inox"),
      cuboide("p-lat-esq", 8, 60, 76, "madeira"),
      cuboide("p-lat-dir", 8, 60, 76, "madeira"),
      cuboide("p-base", 140, 8, 76, "madeira"),
      cuboide("p-gav-1", 64, 22, 8, "madeira"),
      cuboide("p-gav-2", 64, 22, 8, "madeira"),
      cuboide("p-perna-1", 6, 70, 6, "ferro"),
      cuboide("p-perna-2", 6, 70, 6, "ferro"),
    );
    cena.append(obj, el("div", { class: "expo__sombra" }));
    const btn = el("button", { class: "expo__btn", type: "button" }, "✺ Vista explodida");
    box.classList.add("isca--expo");
    box.append(cena, el("div", {}, cabecalhoIsca("Expositor em 3D", "Gire com o mouse. Depois, desmonte.", "Peças de madeira, inox e ferro, do jeito que a fábrica monta."), btn, linkIsca(s, "Monte o seu no configurador 3D")));
    let ry = -32, rx = -18, arrastando = false, x0 = 0, y0 = 0, auto = true;
    const aplica = () => { obj.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; };
    cena.addEventListener("pointerdown", (e) => { arrastando = true; auto = false; x0 = e.clientX; y0 = e.clientY; cena.setPointerCapture(e.pointerId); });
    cena.addEventListener("pointermove", (e) => {
      if (!arrastando) return;
      ry += (e.clientX - x0) * 0.6;
      rx = clamp(rx - (e.clientY - y0) * 0.4, -60, 10);
      x0 = e.clientX; y0 = e.clientY;
      aplica();
    });
    cena.addEventListener("pointerup", () => { arrastando = false; });
    btn.addEventListener("click", () => {
      const aberto = obj.classList.toggle("is-explodido");
      btn.textContent = aberto ? "⊞ Montar de novo" : "✺ Vista explodida";
    });
    (function gira() {
      if (auto && !G.reduz) { ry += 0.25; aplica(); }
      requestAnimationFrame(gira);
    })();
    aplica();
  }

  /* ------------------------------------------------------------ 4. quiz (Por Amor) */
  function iscaQuiz(box, s) {
    // As duas primeiras perguntas do quiz de verdade (data/quiz.json do site).
    const perguntas = [
      { p: "Como é a sua casa?", r: [
        ["Apartamento pequeno", { independente: 2, brincalhao: 1, companheiro: 1 }],
        ["Apartamento grande ou casa sem quintal", { companheiro: 2, brincalhao: 1 }],
        ["Casa com quintal", { aventureiro: 3, companheiro: 1 }],
      ] },
      { p: "Quanto tempo você passa em casa?", r: [
        ["Pouco: fico fora quase o dia todo", { independente: 3 }],
        ["Tenho as manhãs ou as noites livres", { companheiro: 1, aventureiro: 1, independente: 1 }],
        ["Bastante: estudo ou trabalho de casa", { brincalhao: 2, companheiro: 2 }],
      ] },
    ];
    const nomes = { aventureiro: ["🐕", "Cão aventureiro"], companheiro: ["🐶", "Cão companheiro"], independente: ["🐈", "Gato independente"], brincalhao: ["🐱", "Gato brincalhão"] };
    const pontos = {};
    let n = 0;
    const area = el("div", { class: "quiz" });
    const pata = el("div", { class: "quiz__pata", "aria-hidden": "true" }, "🐾");
    box.classList.add("isca--quiz");
    box.append(pata, area);
    function mostra() {
      area.replaceChildren();
      if (n < perguntas.length) {
        const q = perguntas[n];
        area.append(
          el("div", { class: "isca__rotulo" }, `Qual pet combina com você? · ${n + 1} de 6`),
          el("p", { class: "isca__titulo" }, q.p),
          el("div", { class: "quiz__opcoes" }, q.r.map(([t, pts]) => el("button", {
            class: "quiz__op", type: "button", onclick: () => {
              for (const [k, v] of Object.entries(pts)) pontos[k] = (pontos[k] || 0) + v;
              n++;
              area.classList.add("is-troca");
              setTimeout(() => { area.classList.remove("is-troca"); mostra(); }, 260);
            },
          }, t))),
        );
        return;
      }
      const lider = Object.entries(pontos).sort((a, b) => b[1] - a[1])[0][0];
      const [emoji, titulo] = nomes[lider];
      pata.textContent = emoji;
      pata.classList.add("is-lider");
      area.append(
        el("div", { class: "isca__rotulo" }, "Parcial · 2 de 6"),
        el("p", { class: "isca__titulo" }, `Até agora, ${titulo.toLowerCase()} está na frente…`),
        el("p", { class: "isca__texto" }, "Mas ainda faltam 4 perguntas, e elas mudam tudo. O resultado de verdade está no site."),
        linkIsca(s, "Terminar o quiz no site", "diversao.html"),
      );
    }
    mostra();
  }

  /* ------------------------------------------------------------ monta tudo */
  const trilho = $("#trilho");
  if (trilho) {
    SITES.forEach((s, i) => trilho.append(montaPainel(s, i)));
    const total = document.getElementById("painel-total");
    if (total) total.textContent = String(SITES.length).padStart(2, "0");
    window.G.medeHorizontal?.();
    window.G.aoRolar?.();
  }
  window.SITES = SITES;
})();
