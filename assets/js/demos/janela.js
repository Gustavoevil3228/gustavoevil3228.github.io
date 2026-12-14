/* =========================================================================
   Moldura das demonstrações: cada sistema roda na sua própria página,
   dentro de uma moldura de programa do Windows, de navegador ou de celular.
   ========================================================================= */
(function () {
  "use strict";
  const { $$, el, toast } = window.G;
  const registro = {};

  /* -------------------------------------------- utilidades das demos */
  G.loja = function (chave, padrao) {
    const k = "gdemo:" + chave;
    const copia = () => JSON.parse(JSON.stringify(typeof padrao === "function" ? padrao() : padrao));
    return {
      get() {
        try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : copia(); } catch { return copia(); }
      },
      set(v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem espaço: segue só na memória */ } },
      reset() { try { localStorage.removeItem(k); } catch { /* nada */ } return copia(); },
    };
  };
  G.espera = (ms) => new Promise((r) => setTimeout(r, ms));
  G.moeda = (v) => (+v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  G.data = (d) => new Date(d).toLocaleDateString("pt-BR");
  G.hoje = () => new Date().toISOString().slice(0, 10);
  G.escapa = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  window.Demos = { registrar(id, def) { registro[id] = def; } };

  /* -------------------------------------------- moldura */
  function moldura(def) {
    const tipo = def.moldura || "win";
    const corpo = el("div", { class: "janela__corpo" });
    if (tipo === "celular") {
      const caixa = el("div", { class: "janela janela--celular" },
        el("div", { class: "celular" }, el("div", { class: "celular__ilha" }), el("div", { class: "celular__tela" }, corpo)));
      return { caixa, corpo, tipo };
    }
    const barra = tipo === "navegador"
      ? el("div", { class: "janela__barra janela__barra--nav" },
          el("div", { class: "nav-falso__bolas" }, el("a", { class: "bola-fechar", href: "sistemas.html", "aria-label": "Fechar", "data-rotulo": "Sistemas" }), el("button", { class: "bola-max janela__max", "aria-label": "Tela cheia" }), el("i")),
          el("div", { class: "janela__aba" }, el("span", { class: "janela__aba-ico", html: def.icone || "◆" }), def.titulo),
          el("div", { class: "janela__url" }, def.url || ""),
          el("button", { class: "janela__tela-cheia janela__max", title: "Tela cheia" }, "⛶"))
      : el("div", { class: "janela__barra janela__barra--win" },
          el("span", { class: "janela__ico", html: def.icone || "▣" }),
          el("span", { class: "janela__titulo" }, def.titulo),
          el("div", { class: "janela__ctrl" },
            el("span", { "aria-hidden": "true" }, "—"),
            el("button", { class: "janela__max", "aria-label": "Tela cheia", title: "Tela cheia" }, "▢"),
            el("a", { class: "janela__x janela__x--win", href: "sistemas.html", "aria-label": "Fechar", "data-rotulo": "Sistemas" }, "✕")));
    const caixa = el("div", { class: "janela janela--" + tipo }, barra, corpo);
    return { caixa, corpo, tipo };
  }

  function roteiro(def, api, recomeca) {
    if (!def.roteiro?.length) return null;
    const lista = el("ol", { class: "roteiro__lista" }, def.roteiro.map((t) => el("li", {}, t)));
    const box = el("div", { class: "roteiro" },
      el("div", { class: "roteiro__topo" }, el("b", {}, "Experimente"), el("span", { class: "roteiro__conta" }, `0/${def.roteiro.length}`)),
      lista,
      el("button", { class: "roteiro__reset", onclick: recomeca }, "↺ Voltar os dados de exemplo"),
    );
    return box;
  }

  /* -------------------------------------------- monta um sistema na página */
  function montarPagina(id, palco, guiaBox) {
    const def = registro[id];
    if (!def) { palco.textContent = "Demonstração não encontrada."; return; }
    const { caixa, corpo } = moldura(def);
    palco.append(caixa);
    palco.style.setProperty("--c", def.cor || "#c6ff4a");
    let guia = null;
    const api = {
      corpo,
      toast,
      fechar() { location.href = "sistemas.html"; },
      feito(n) {
        const lis = guia?.querySelectorAll("li");
        const li = lis?.[n];
        if (!li || li.classList.contains("is-feito")) return;
        li.classList.add("is-feito");
        const feitos = guia.querySelectorAll("li.is-feito").length;
        guia.querySelector(".roteiro__conta").textContent = `${feitos}/${lis.length}`;
        if (feitos === lis.length) toast("Você testou tudo do roteiro. 👏");
      },
    };
    const recomeca = () => {
      try { def.desmontar?.(); } catch { /* nada */ }
      def.resetar?.();
      corpo.replaceChildren();
      corpo.className = "janela__corpo";
      guia?.querySelectorAll("li").forEach((li) => li.classList.remove("is-feito"));
      if (guia) guia.querySelector(".roteiro__conta").textContent = `0/${def.roteiro.length}`;
      def.montar(corpo, api);
      toast("Dados de exemplo restaurados.");
    };
    guia = roteiro(def, api, recomeca);
    if (guia && guiaBox) guiaBox.append(guia);

    // tela cheia: a moldura ocupa a janela inteira do navegador
    const alterna = (ligar) => {
      const on = ligar ?? !palco.classList.contains("is-tela-cheia");
      palco.classList.toggle("is-tela-cheia", on);
      document.body.classList.toggle("janela-aberta", on);
      if (on) toast("Tela cheia. Aperte Esc para voltar.");
    };
    $$(".janela__max", caixa).forEach((b) => b.addEventListener("click", () => alterna()));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && palco.classList.contains("is-tela-cheia")) alterna(false); });
    document.getElementById("btn-tela-cheia")?.addEventListener("click", () => alterna(true));

    def.montar(corpo, api);
  }
  window.Demos.montarPagina = montarPagina;

  /* -------------------------------------------- prévias animadas dos cartões */
  const PREVIAS = {
    "pv-nd": `
      <div class="pvnd__pdf"><i></i><i></i><i></i><i class="curta"></i><i></i><i class="curta"></i><span class="pvnd__scan"></span></div>
      <div class="pvnd__campos">
        <div><small>Nº da nota</small><b>000 101</b></div>
        <div><small>Valor</small><b>R$ 2.084,56</b></div>
        <div class="amarelo"><small>Placa</small><b>ABC1D23</b></div>
        <div><small>CNPJ</small><b>22.333.444/0001-81</b></div>
        <span class="pvnd__ok">ND gerada ✓</span>
      </div>`,
    "pv-prest": `
      <div class="pvp__tabela">${Array.from({ length: 7 }, (_, i) => `<div class="pvp__l" style="--i:${i}"><i></i><i></i><i></i><i></i></div>`).join("")}</div>
      <div class="pvp__mail"><span>✉</span><b>Pagamento aprovado</b><small>para o prestador</small></div>`,
    "pv-cons": `
      <div class="pvc__folhas">${Array.from({ length: 6 }, (_, i) => `<span style="--i:${i}"></span>`).join("")}</div>
      <div class="pvc__base"><b>base consolidada</b>${Array.from({ length: 6 }, () => "<i></i>").join("")}</div>`,
    "pv-hpa": `
      <div class="pvh__cel"><div class="pvh__topo"><span>🐾 Hub</span><span class="pvh__sino">🔔<b>3</b></span></div>
      ${["Chamado resolvido pela T.I.", "Aviso do RH", "Nova sugestão 👍 12", "Próxima aula: sexta"].map((t, i) => `<div class="pvh__item" style="--i:${i}">${t}</div>`).join("")}</div>`,
    "pv-ihub": `
      <div class="pvi__cols">${["Comercial", "Produção", "Expedição", "Entregue"].map((t) => `<div class="pvi__col"><small>${t}</small></div>`).join("")}</div>
      <div class="pvi__card c1">PRJ-0142</div><div class="pvi__card c2">PRJ-0139</div><div class="pvi__card c3">PRJ-0145</div>`,
  };
  G.previas = function (raiz = document) {
    $$(".pv", raiz).forEach((pv) => {
      const tipo = [...pv.classList].find((c) => PREVIAS[c]);
      if (tipo && !pv.childElementCount) pv.innerHTML = PREVIAS[tipo];
    });
  };
  G.previas();
})();
