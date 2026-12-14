/* =========================================================================
   Demo: Consolidador de Dados V2
   Junta planilhas de layouts diferentes numa base só (DuckDB), sem duplicar,
   e cruza com a planilha de controle de pagamentos.
   ========================================================================= */
(function () {
  "use strict";
  const { el, toast } = window.G;
  const moeda = G.moeda;

  const PRESTADORES = [
    ["ALFA SERVIÇOS AUTOMOTIVOS", "12.345.678/0001-90"],
    ["BETA INSPEÇÕES LTDA", "23.456.789/0001-01"],
    ["GAMA VISTORIA VEICULAR", "34.567.890/0001-12"],
    ["DELTA AVALIAÇÕES", "45.678.901/0001-23"],
    ["ÉPSILON PERÍCIAS", "56.789.012/0001-34"],
    ["ZETA REGULAÇÃO", "67.890.123/0001-45"],
  ];
  // gerador previsível, para a demo sempre mostrar os mesmos números
  function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

  function dataDias(offset) {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - offset);
    return d.toISOString().slice(0, 10);
  }

  function arquivosExemplo() {
    const r = rng(42);
    const linhas = (pi, n, base) => Array.from({ length: n }, (_, i) => ({
      data: dataDias(Math.floor(r() * 20) + 1),
      sinistro: String(base + i * 37),
      prestador: PRESTADORES[pi][0],
      cnpj: PRESTADORES[pi][1],
      valor: Math.round((90 + r() * 400) * 100) / 100,
    }));
    const alfa = linhas(0, 14, 50856000);
    const delta = linhas(3, 9, 50871000);
    delta.push(...alfa.slice(2, 5).map((l) => ({ ...l }))); // linhas repetidas de outro arquivo
    return [
      { nome: "pagamentos_alfa_jan.xlsx", formato: "xlsx", cab: 1, colunas: ["Data", "Sinistro", "Prestador", "CNPJ", "Valor"], linhas: alfa, versao: 1 },
      { nome: "BETA - relatorio quinzenal.xlsx", formato: "xlsx", cab: 5, colunas: ["DT. SERVIÇO", "Nº SINISTRO", "EMPRESA", "DOC", "VLR TOTAL"], ia: true, linhas: linhas(1, 11, 50862000), versao: 1 },
      { nome: "gama_controle.csv", formato: "csv", cab: 1, colunas: ["data;sinistro;razao;cnpj;valor_rs"], separador: ";", linhas: linhas(2, 8, 50866000), versao: 1 },
      { nome: "delta_planilha_mensal.xlsx", formato: "xlsx", cab: 2, colunas: ["DATA", "SINISTRO", "PRESTADOR", "CNPJ", "VALOR"], linhas: delta, versao: 1 },
      { nome: "epsilon_antigo.xls", formato: "xls", cab: 3, colunas: ["Dt", "Sin.", "Nome", "CNPJ/CPF", "Total R$"], ia: true, totalNoFim: true, linhas: linhas(4, 7, 50875000), versao: 1 },
      { nome: "zeta_vistorias.xlsx", formato: "xlsx", cab: 1, colunas: ["Data", "Sinistro", "Prestador", "CNPJ", "Valor"], linhas: linhas(5, 10, 50880000), versao: 1 },
    ];
  }

  let timers = [];

  function montar(corpo, api) {
    const st = {
      arquivos: arquivosExemplo(),
      base: [],            // linhas consolidadas
      chaves: new Set(),   // sinistro|cnpj|valor para não duplicar
      snapshots: {},       // nome -> versão já processada
      datas: new Set(),
      controle: null,
      auditoria: null,
      pasta: null,
      debug: false,
      aba: "log",
      selecionados: new Set(),
    };
    corpo.classList.add("d-cons");
    corpo.innerHTML = `
      <header class="cs-cab"><div><h2>CONSOLIDADOR DE DADOS</h2><small>PROCESSAMENTO INCREMENTAL &nbsp;|&nbsp; DUCKDB &nbsp;|&nbsp; AUDITORIA</small></div>
        <div class="cs-cab__info"><span>consolidação ativa: <b>PADRÃO</b></span><span class="cs-db">consolidado.duckdb · <b class="cs-qtd">0</b> linhas</span></div></header>
      <div class="cs-corpo">
        <aside class="cs-lado d-rolagem">
          <div class="cs-card"><h4>OPERAÇÃO AUTOMÁTICA</h4>
            <button class="cs-bt" data-a="pasta">SELECIONAR PASTA</button>
            <div class="cs-pasta">nenhuma pasta escolhida</div>
            <button class="cs-bt cs-bt--forte" data-a="auto">EXECUTAR AUTOMÁTICO</button>
            <div class="cs-linha2"><button class="cs-bt cs-bt--peq" data-a="zerasnap">ZERAR SNAPSHOTS</button><button class="cs-bt cs-bt--peq" data-a="zerahist">ZERAR HISTÓRICO</button></div>
            <button class="cs-bt cs-bt--peq cs-bt--fantasma" data-a="alterar">✎ simular: alguém editou um arquivo</button>
          </div>
          <div class="cs-card"><h4>OPERAÇÃO MANUAL</h4>
            <button class="cs-bt" data-a="arquivos">SELECIONAR ARQUIVOS</button>
            <div class="cs-sel"></div>
            <button class="cs-bt" data-a="processar">PROCESSAR SELEÇÃO</button>
            <div class="cs-linha2"><button class="cs-bt cs-bt--peq" data-a="exportar">EXPORTAR CONSOLIDADO</button><button class="cs-bt cs-bt--peq cs-debug" data-a="debug">MODO DEBUG</button></div>
          </div>
          <div class="cs-card"><h4>FILTRO DA PLANILHA DE PAGAMENTOS</h4>
            <button class="cs-bt" data-a="controle">SELECIONAR CONTROLE</button>
            <div class="cs-controle">—</div>
            <small class="cs-rot">DATAS SELECIONADAS</small>
            <div class="cs-datas">nenhuma</div>
            <div class="cs-linha2"><button class="cs-bt cs-bt--peq" data-a="calendario">ABRIR CALENDÁRIO</button><button class="cs-bt cs-bt--peq cs-bt--forte" data-a="datas">PROCESSAR DATAS</button></div>
          </div>
          <button class="cs-bt cs-bt--peq cs-bt--fantasma" data-a="nova">NOVA CONSOLIDAÇÃO</button>
        </aside>
        <section class="cs-dir">
          <nav class="cs-abas"><button data-aba="log" class="is-on">STATUS E LOG DE EXECUÇÃO</button><button data-aba="base">BASE CONSOLIDADA</button><button data-aba="auditoria">AUDITORIA</button></nav>
          <div class="cs-painel"></div>
        </section>
      </div>`;
    const painel = corpo.querySelector(".cs-painel");
    const logEl = el("div", { class: "cs-log d-rolagem" });
    const $ = (s) => corpo.querySelector(s);

    function hora() { return new Date().toLocaleTimeString("pt-BR"); }
    function log(tag, txt, tipo = "") {
      const l = el("div", { class: "cs-log__l " + tipo }, el("span", { class: "cs-log__h" }, hora()), el("span", { class: "cs-log__tag" }, `[${tag}]`), " " + txt);
      logEl.append(l);
      logEl.scrollTop = logEl.scrollHeight;
    }
    function atualizaQtd() { $(".cs-qtd").textContent = st.base.length.toLocaleString("pt-BR"); }

    function trocaAba(a) {
      st.aba = a;
      corpo.querySelectorAll(".cs-abas button").forEach((b) => b.classList.toggle("is-on", b.dataset.aba === a));
      painel.replaceChildren();
      if (a === "log") painel.append(logEl);
      else if (a === "base") desenhaBase();
      else desenhaAuditoria();
    }

    /* ------------------------------------------------ pergunta inicial (30 s) */
    function perguntaModo() {
      let s = 30;
      const cont = el("b", {}, s);
      const fundo = el("div", { class: "cs-modal-fundo" });
      const fecha = (auto) => {
        clearInterval(t);
        fundo.remove();
        log("MODO", auto ? "Modo automático escolhido." : "Modo manual escolhido.", "ok");
        if (auto) { escolhePasta(); toast("Modo automático: agora clique em EXECUTAR AUTOMÁTICO."); }
        else toast("Modo manual: escolha os arquivos e processe a seleção.");
      };
      const t = setInterval(() => {
        s--; cont.textContent = s;
        fundo.querySelector(".cs-modal__barra i").style.width = (s / 30) * 100 + "%";
        if (s <= 0) { log("MODO", "Sem resposta em 30 s: modo automático iniciado.", "alerta"); fecha(true); }
      }, 1000);
      timers.push(t);
      fundo.append(el("div", { class: "cs-modal" },
        el("small", {}, "CONSOLIDADOR V2"),
        el("h3", {}, "A CONSOLIDAÇÃO SERÁ AUTOMÁTICA?"),
        el("p", {}, "Sem resposta, o modo automático inicia em ", cont, " segundos."),
        el("div", { class: "cs-modal__barra" }, el("i")),
        el("div", { class: "cs-modal__bts" },
          el("button", { class: "cs-bt cs-bt--forte", onclick: () => fecha(true) }, "PADRÃO: MODO AUTOMÁTICO"),
          el("button", { class: "cs-bt", onclick: () => fecha(false) }, "NÃO, USAR MODO MANUAL")),
      ));
      corpo.append(fundo);
    }

    /* ------------------------------------------------ processamento */
    function escolhePasta() {
      st.pasta = "C:\\Pagamentos\\Entradas";
      $(".cs-pasta").innerHTML = `<b>${st.pasta}</b><br>${st.arquivos.length} arquivos (.xlsx, .xls, .csv)`;
      log("PASTA", `Pasta escolhida: ${st.pasta} (${st.arquivos.length} arquivos).`);
    }

    async function processa(lista, rotulo) {
      trocaAba("log");
      travar(true);
      log("INÍCIO", `${rotulo}: ${lista.length} arquivo(s).`, "forte");
      let novos = 0, dup = 0, pulados = 0, ignorados = 0;
      for (const a of lista) {
        if (st.snapshots[a.nome] === a.versao) {
          log("SNAPSHOT", `${a.nome}: sem mudança desde a última execução. Pulado.`, "cinza");
          pulados++;
          await G.espera(140);
          continue;
        }
        log("LEITURA", `${a.nome} (${a.formato.toUpperCase()}${a.separador ? `, separador "${a.separador}"` : ""})`);
        await G.espera(260);
        log("ESTRUTURA", a.cab > 1 ? `Cabeçalho encontrado na linha ${a.cab} (as ${a.cab - 1} primeiras são título).` : "Cabeçalho na linha 1.");
        await G.espera(220);
        if (a.ia) {
          log("IA", `Colunas com nomes diferentes: ${a.colunas.join(", ")}`, "ia");
          await G.espera(420);
          log("IA", "Reconhecido → DATA, SINISTRO, PRESTADOR, CNPJ, VALOR (modelo local, sem internet).", "ia");
        }
        if (a.totalNoFim) { log("ESTRUTURA", "Linha de TOTAL no fim da planilha ignorada.", "cinza"); ignorados++; }
        await G.espera(180);
        let n = 0, d = 0, antes = 0;
        const chave = (l) => `${l.sinistro}|${l.cnpj}|${l.valor.toFixed(2)}`;
        // arquivo que mudou desde a última execução: sai a versão antiga dele, entra a nova
        if (st.snapshots[a.nome] !== undefined) {
          const velhas = st.base.filter((l) => l.origem === a.nome);
          antes = velhas.length;
          velhas.forEach((l) => st.chaves.delete(chave(l)));
          st.base = st.base.filter((l) => l.origem !== a.nome);
          log("INCREMENTAL", `${a.nome} mudou: troca as ${antes} linhas antigas pela versão nova.`, "alerta");
        }
        for (const l of a.linhas) {
          const k = chave(l);
          if (st.chaves.has(k)) { d++; continue; }
          st.chaves.add(k);
          st.base.push({ ...l, origem: a.nome });
          n++;
        }
        n -= antes;
        if (st.debug) log("DEBUG", `normalização: CNPJ com máscara, datas em ISO, valores com ponto decimal; ${a.linhas.length} lidas.`, "cinza");
        log("NORMALIZAÇÃO", `${a.linhas.length} linhas padronizadas.`);
        if (d) log("DEDUP", `${d} linha(s) já estavam na base. Não entraram de novo.`, "alerta");
        log("DUCKDB", `+${n} linha(s) gravadas.`, "ok");
        st.snapshots[a.nome] = a.versao;
        novos += n; dup += d;
        atualizaQtd();
        await G.espera(160);
      }
      log("FIM", `${novos} novas · ${dup} duplicadas evitadas · ${pulados} arquivo(s) pulados${ignorados ? ` · ${ignorados} linha(s) de total ignoradas` : ""}. Base: ${st.base.length} linhas.`, "forte");
      travar(false);
      return { novos, dup, pulados };
    }

    function travar(sim) { corpo.querySelectorAll(".cs-lado button").forEach((b) => (b.disabled = sim)); }

    /* ------------------------------------------------ base consolidada */
    function desenhaBase() {
      const busca = el("input", { class: "cs-busca", placeholder: "Buscar sinistro, prestador ou CNPJ…" });
      const tab = el("div", { class: "cs-tab-box d-rolagem" });
      const resumo = el("div", { class: "cs-resumo" });
      const filtra = () => {
        const q = busca.value.trim().toLowerCase();
        const linhas = st.base.filter((l) => !q || `${l.sinistro} ${l.prestador} ${l.cnpj}`.toLowerCase().includes(q));
        const total = linhas.reduce((s, l) => s + l.valor, 0);
        resumo.innerHTML = `<span><b>${linhas.length}</b> linhas</span><span>Total <b>${moeda(total)}</b></span><span><b>${new Set(linhas.map((l) => l.cnpj)).size}</b> prestadores</span>`;
        tab.replaceChildren(el("table", { class: "cs-tab" },
          el("tr", {}, ["DATA", "SINISTRO", "PRESTADOR", "CNPJ", "VALOR", "ORIGEM"].map((c) => el("th", {}, c))),
          linhas.slice(0, 300).map((l) => el("tr", {}, el("td", {}, G.data(l.data + "T12:00")), el("td", { class: "mono" }, l.sinistro), el("td", {}, l.prestador), el("td", { class: "mono" }, l.cnpj), el("td", { class: "num" }, moeda(l.valor)), el("td", { class: "cs-origem" }, l.origem)))));
      };
      busca.addEventListener("input", filtra);
      if (!st.base.length) painel.append(el("div", { class: "cs-vazio" }, "A base está vazia. Rode o automático ou processe uma seleção."));
      else { painel.append(el("div", { class: "cs-base-topo" }, busca, resumo), tab); filtra(); api.feito(2); }
    }

    /* ------------------------------------------------ calendário de várias datas */
    function abreCalendario() {
      const hoje = new Date(); hoje.setHours(12, 0, 0, 0);
      let mes = new Date(hoje.getFullYear(), hoje.getMonth(), 1, 12);
      const temDado = new Set(st.base.map((l) => l.data));
      const fundo = el("div", { class: "cs-modal-fundo" });
      const grade = el("div", { class: "cs-cal__grade" });
      const titulo = el("b");
      function desenhaMes() {
        titulo.textContent = mes.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).toUpperCase();
        grade.replaceChildren(...["D", "S", "T", "Q", "Q", "S", "S"].map((d) => el("span", { class: "cs-cal__dia-sem" }, d)));
        const ini = new Date(mes); const off = ini.getDay();
        for (let i = 0; i < off; i++) grade.append(el("span"));
        const dias = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
        for (let d = 1; d <= dias; d++) {
          const iso = new Date(mes.getFullYear(), mes.getMonth(), d, 12).toISOString().slice(0, 10);
          const b = el("button", { class: "cs-cal__dia" + (st.datas.has(iso) ? " is-on" : "") + (temDado.has(iso) ? " tem" : "") }, d);
          b.addEventListener("click", () => { st.datas.has(iso) ? st.datas.delete(iso) : st.datas.add(iso); b.classList.toggle("is-on"); });
          grade.append(b);
        }
      }
      const nav = (n) => { mes = new Date(mes.getFullYear(), mes.getMonth() + n, 1, 12); desenhaMes(); };
      fundo.append(el("div", { class: "cs-modal cs-cal" },
        el("div", { class: "cs-cal__topo" }, el("button", { class: "cs-bt cs-bt--peq", onclick: () => nav(-1) }, "◀"), titulo, el("button", { class: "cs-bt cs-bt--peq", onclick: () => nav(1) }, "▶")),
        grade,
        el("p", { class: "cs-cal__leg" }, el("i"), "dias com pagamentos na base · clique para marcar vários"),
        el("div", { class: "cs-modal__bts" },
          el("button", { class: "cs-bt", onclick: () => { const ult = [...temDado].sort().slice(-5); ult.forEach((d) => st.datas.add(d)); desenhaMes(); } }, "MARCAR OS 5 ÚLTIMOS DIAS COM DADOS"),
          el("button", { class: "cs-bt cs-bt--forte", onclick: () => { fundo.remove(); mostraDatas(); } }, "CONFIRMAR"),
        ),
      ));
      desenhaMes();
      corpo.append(fundo);
    }
    function mostraDatas() {
      const ds = [...st.datas].sort();
      $(".cs-datas").textContent = ds.length ? ds.map((d) => G.data(d + "T12:00").slice(0, 5)).join(", ") : "nenhuma";
      if (ds.length) api.feito(3);
    }

    /* ------------------------------------------------ cruzamento com o controle de pagamentos */
    function geraControle() {
      // A planilha de controle tem os pagamentos que o financeiro lançou.
      const r = rng(7);
      const linhas = st.base.map((l) => {
        const sorte = r();
        if (sorte < 0.08) return { ...l, valor: Math.round((l.valor + 10 + r() * 30) * 100) / 100, origem: "controle" };
        return { ...l, origem: "controle" };
      });
      for (let i = 0; i < 3; i++) linhas.push({ data: st.base[i * 5]?.data || G.hoje(), sinistro: String(50899000 + i), prestador: PRESTADORES[i][0], cnpj: PRESTADORES[i][1], valor: 210 + i * 40, origem: "controle" });
      return linhas;
    }
    async function processaDatas() {
      if (!st.base.length) return toast("Primeiro consolide os arquivos (EXECUTAR AUTOMÁTICO).");
      if (!st.controle) return toast("Escolha a planilha de controle (SELECIONAR CONTROLE).");
      if (!st.datas.size) return toast("Escolha as datas no calendário.");
      trocaAba("log");
      travar(true);
      const pag = st.controle.filter((l) => st.datas.has(l.data));
      log("FILTRO", `${pag.length} pagamento(s) no controle para ${st.datas.size} data(s).`, "forte");
      await G.espera(400);
      const res = pag.map((p) => {
        const achou = st.base.find((b) => b.sinistro === p.sinistro && b.cnpj === p.cnpj);
        if (!achou) return { ...p, situ: "nao", msg: "não está na base consolidada" };
        if (Math.abs(achou.valor - p.valor) > 0.009) return { ...p, situ: "div", msg: `valor na base ${moeda(achou.valor)} · diferença ${moeda(p.valor - achou.valor)}`, base: achou.valor };
        return { ...p, situ: "ok", msg: "confere" };
      });
      log("RECONCILIAÇÃO", `${res.filter((x) => x.situ === "ok").length} conferem · ${res.filter((x) => x.situ === "div").length} com valor diferente · ${res.filter((x) => x.situ === "nao").length} sem lançamento na base.`, "ok");
      st.auditoria = res;
      travar(false);
      await G.espera(500);
      trocaAba("auditoria");
      api.feito(4);
    }
    function desenhaAuditoria() {
      if (!st.auditoria) { painel.append(el("div", { class: "cs-vazio" }, "Escolha o controle de pagamentos, marque as datas e clique em PROCESSAR DATAS.")); return; }
      const a = st.auditoria;
      const soma = (f) => a.filter(f).reduce((s, l) => s + l.valor, 0);
      painel.append(
        el("div", { class: "cs-kpis" },
          el("div", { class: "ok" }, el("small", {}, "CONFEREM"), el("b", {}, a.filter((x) => x.situ === "ok").length), el("span", {}, moeda(soma((x) => x.situ === "ok")))),
          el("div", { class: "div" }, el("small", {}, "VALOR DIFERENTE"), el("b", {}, a.filter((x) => x.situ === "div").length), el("span", {}, moeda(soma((x) => x.situ === "div")))),
          el("div", { class: "nao" }, el("small", {}, "FORA DA BASE"), el("b", {}, a.filter((x) => x.situ === "nao").length), el("span", {}, moeda(soma((x) => x.situ === "nao")))),
          el("button", { class: "cs-bt cs-bt--peq", onclick: () => exporta("auditoria") }, "EXPORTAR AUDITORIA"),
        ),
        el("div", { class: "cs-tab-box d-rolagem" }, el("table", { class: "cs-tab" },
          el("tr", {}, ["", "DATA", "SINISTRO", "PRESTADOR", "VALOR NO CONTROLE", "SITUAÇÃO"].map((c) => el("th", {}, c))),
          a.sort((x, y) => (x.situ === "ok") - (y.situ === "ok")).map((l) => el("tr", { class: "cs-" + l.situ },
            el("td", {}, l.situ === "ok" ? "✓" : l.situ === "div" ? "≠" : "✗"), el("td", {}, G.data(l.data + "T12:00")), el("td", { class: "mono" }, l.sinistro), el("td", {}, l.prestador), el("td", { class: "num" }, moeda(l.valor)), el("td", {}, l.msg))))),
      );
    }

    /* ------------------------------------------------ exportar (download de verdade) */
    function exporta(qual) {
      const linhas = qual === "auditoria" ? st.auditoria : st.base;
      if (!linhas?.length) return toast("Nada para exportar ainda.");
      const cab = qual === "auditoria" ? ["DATA", "SINISTRO", "PRESTADOR", "CNPJ", "VALOR", "SITUACAO", "DETALHE"] : ["DATA", "SINISTRO", "PRESTADOR", "CNPJ", "VALOR", "ORIGEM"];
      const fmt = (v) => String(v).includes(";") ? `"${v}"` : v;
      const corpoCsv = linhas.map((l) => (qual === "auditoria"
        ? [G.data(l.data + "T12:00"), l.sinistro, l.prestador, l.cnpj, l.valor.toFixed(2).replace(".", ","), l.situ, l.msg]
        : [G.data(l.data + "T12:00"), l.sinistro, l.prestador, l.cnpj, l.valor.toFixed(2).replace(".", ","), l.origem]).map(fmt).join(";"));
      const csv = "\ufeff" + [cab.join(";"), ...corpoCsv].join("\r\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const a = el("a", { href: url, download: qual === "auditoria" ? "auditoria_pagamentos_DEMO.csv" : "consolidado_DEMO.csv" });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      log("EXPORTAÇÃO", `${linhas.length} linha(s) exportadas para ${a.download}.`, "ok");
      toast("Arquivo CSV baixado (abre no Excel).");
      api.feito(5);
    }

    /* ------------------------------------------------ botões */
    corpo.querySelector(".cs-lado").addEventListener("click", async (e) => {
      const b = e.target.closest("button");
      if (!b || b.disabled) return;
      const a = b.dataset.a;
      if (a === "pasta") escolhePasta();
      else if (a === "auto") {
        if (!st.pasta) escolhePasta();
        const r = await processa(st.arquivos, "Execução automática");
        api.feito(0);
        if (r.pulados) api.feito(1);
      } else if (a === "zerasnap") { st.snapshots = {}; log("SNAPSHOT", "Snapshots zerados: na próxima execução, todos os arquivos serão relidos (sem duplicar).", "alerta"); trocaAba("log"); }
      else if (a === "zerahist") { logEl.replaceChildren(); log("HISTÓRICO", "Histórico de processamento zerado."); trocaAba("log"); }
      else if (a === "alterar") {
        const arq = st.arquivos[5];
        arq.versao++;
        arq.linhas.push({ data: dataDias(1), sinistro: String(50889999 + arq.versao), prestador: PRESTADORES[5][0], cnpj: PRESTADORES[5][1], valor: 333.33 });
        log("ARQUIVO", `${arq.nome} foi alterado (1 linha nova). Rode o automático: só ele será relido.`, "alerta");
        trocaAba("log");
      } else if (a === "arquivos") {
        const sel = $(".cs-sel");
        sel.replaceChildren(...st.arquivos.map((f) => {
          const cb = el("input", { type: "checkbox", checked: st.selecionados.has(f.nome) });
          cb.addEventListener("change", () => { cb.checked ? st.selecionados.add(f.nome) : st.selecionados.delete(f.nome); });
          return el("label", { class: "cs-sel__l" }, cb, f.nome);
        }));
      } else if (a === "processar") {
        const lista = st.arquivos.filter((f) => st.selecionados.has(f.nome));
        if (!lista.length) return toast("Clique em SELECIONAR ARQUIVOS e marque alguns.");
        await processa(lista, "Processamento manual");
        api.feito(0);
      } else if (a === "exportar") exporta("base");
      else if (a === "debug") { st.debug = !st.debug; b.classList.toggle("is-on", st.debug); log("DEBUG", st.debug ? "Modo debug ligado: o log mostra mais detalhes." : "Modo debug desligado."); }
      else if (a === "controle") {
        if (!st.base.length) return toast("Consolide os arquivos antes: o controle é cruzado com a base.");
        st.controle = geraControle();
        $(".cs-controle").innerHTML = `<b>Controle pagamento PJ's - 2026.xlsb</b><br>${st.controle.length} lançamentos`;
        log("CONTROLE", `Planilha de controle carregada: ${st.controle.length} lançamentos.`);
      } else if (a === "calendario") abreCalendario();
      else if (a === "datas") processaDatas();
      else if (a === "nova") {
        if (!confirm("Começar uma nova consolidação? A atual fica guardada no histórico.")) return;
        st.base = []; st.chaves.clear(); st.snapshots = {}; st.auditoria = null; st.datas.clear(); st.controle = null;
        $(".cs-controle").textContent = "—"; mostraDatas(); atualizaQtd();
        log("CONSOLIDAÇÃO", "Nova consolidação criada. A anterior continua salva.", "forte");
        trocaAba("log");
      }
    });
    corpo.querySelector(".cs-abas").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) trocaAba(b.dataset.aba); });

    log("SISTEMA", "Consolidador iniciado. Banco DuckDB aberto (consolidado.duckdb).");
    trocaAba("log");
    perguntaModo();
  }

  Demos.registrar("consolidador", {
    titulo: "CONSOLIDADOR V2",
    icone: "⛁",
    cor: "#38e1e8",
    moldura: "win",
    montar,
    desmontar() { timers.forEach(clearInterval); timers = []; },
    resetar() { timers.forEach(clearInterval); timers = []; },
    roteiro: [
      "Escolha o modo automático e clique em EXECUTAR AUTOMÁTICO",
      "Rode de novo: só o que mudou é relido",
      "Veja a BASE CONSOLIDADA e busque um prestador",
      "Selecione o controle e marque datas no calendário",
      "PROCESSAR DATAS e veja a auditoria",
      "Exporte o consolidado (baixa um CSV de verdade)",
    ],
    sobre: "No programa de verdade, cada planilha tem um layout diferente. Ele acha o cabeçalho, reconhece as colunas (com IA local quando precisa) e guarda tudo num banco DuckDB.",
  });
})();
