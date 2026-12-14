/* Página de um sistema: monta cabeçalho, lateral e a demonstração. */
(function () {
  "use strict";
  const { $, el } = window.G;
  const id = document.body.dataset.demo;
  const lista = window.SISTEMAS || [];
  const i = lista.findIndex((s) => s.id === id);
  const s = lista[i];
  if (!s) return;
  const ant = lista[(i - 1 + lista.length) % lista.length];
  const prox = lista[(i + 1) % lista.length];

  document.documentElement.style.setProperty("--c", s.cor);
  document.title = `${s.nome} · demonstração · Gustavo`;
  $("#ps-tipo").textContent = s.tipo;
  $("#ps-nome").textContent = s.nome;
  $("#ps-resumo").textContent = s.resumo;
  $("#ps-num").textContent = `${String(i + 1).padStart(2, "0")} / ${String(lista.length).padStart(2, "0")}`;
  $("#ps-chips").replaceChildren(...s.chips.map((c) => el("span", { class: "chip" }, c)));
  $("#ps-real").replaceChildren(...s.real.map((t) => el("li", {}, t)));
  const navega = (a, alvo, txt) => { a.href = alvo.pagina; a.dataset.rotulo = alvo.nome; a.replaceChildren(el("small", {}, txt), el("b", {}, alvo.nome)); };
  navega($("#ps-ant"), ant, "← anterior");
  navega($("#ps-prox"), prox, "próximo →");

  Demos.montarPagina(id, $("#palco"), $("#roteiro"));
})();
