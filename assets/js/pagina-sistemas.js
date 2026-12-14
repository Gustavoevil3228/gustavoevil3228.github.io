/* Página "Sistemas": um cartão por sistema, cada um levando para a página dele. */
(function () {
  "use strict";
  const { $, el } = window.G;
  const bento = $("#bento");
  if (!bento) return;
  const seta = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  (window.SISTEMAS || []).forEach((s, i) => {
    bento.append(el("a", {
      class: "cartao" + (s.largo ? " cartao--largo" : ""),
      href: s.pagina,
      style: { "--c": s.cor, "--i": i },
      "data-revela": "",
      "data-cursor": "testar",
      "data-rotulo": s.nome,
    },
      el("div", { class: "cartao__topo" }, el("span", { class: "cartao__tipo" }, s.tipo), el("span", { class: "cartao__seta", html: seta })),
      el("h3", {}, s.nome),
      el("p", {}, s.resumo),
      el("div", { class: "cartao__onde" }, s.chips.map((c) => el("span", { class: "chip" }, c))),
      el("div", { class: "cartao__previa" }, el("div", { class: "pv " + s.previa, "aria-hidden": "true" })),
      el("span", { class: "cartao__testar" }, `Abrir o ${s.nome} →`),
    ));
  });
  G.previas?.(bento);
  G.ligaCartoes?.(bento);
  G.observarRevela?.(bento);
})();
