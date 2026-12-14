/* =========================================================================
   Demo: Sistema de Validação de Prestadores de Serviços (Car10)
   ========================================================================= */
(function () {
  "use strict";
  const { el, toast } = window.G;
  const moeda = G.moeda;

  /* ---------------------------------------------------------- dados fictícios */
  const ANALISTAS = ["Paula", "Renato", "Sílvia", "Tiago"];
  function baseSinistros() {
    const b = {};
    const letras = "ABCDEFGHJKLMNPRSTUVWXYZ";
    for (let i = 0; i < 60; i++) {
      const sin = String(50850000 + i * 137);
      const placa = letras[i % 23] + letras[(i * 7) % 23] + letras[(i * 3) % 23] + (i % 10) + letras[(i * 5) % 23] + String(10 + (i * 13) % 89).padStart(2, "0");
      b[sin] = { placa, analista: ANALISTAS[i % 4] };
    }
    return b;
  }
  const BASE = baseSinistros();
  const SIN = Object.keys(BASE);
  const CADASTRO = {
    "12.345.678/0001-90": { nome: "VISTORIAS ALFA ME", email: "financeiro@alfa-vistorias.example" },
    "23.456.789/0001-01": { nome: "BETA INSPEÇÕES LTDA", email: "contato@beta-inspecoes.example" },
    "34.567.890/0001-12": { nome: "GAMA VISTORIA VEICULAR", email: "gama@vistoria.example" },
    "45.678.901/0001-23": { nome: "DELTA AVALIAÇÕES", email: "pagamentos@delta.example" },
  };
  const SUPERVISOR = "supervisor@empresa.example";
  const TESTE = "teste.validacao@empresa.example";

  function linha(i, sinIdx, hon, km, opts = {}) {
    const sin = opts.sin || SIN[sinIdx];
    const placa = opts.placa || BASE[sin]?.placa || "ZZZ9Z99";
    const d = new Date(Date.now() - (14 - i) * 864e5);
    return { data: d.toISOString().slice(0, 10), sin, placa, hon, km, total: opts.semTotal ? null : hon + km };
  }
  function planilhasExemplo() {
    return [
      { id: "alfa", arquivo: "Vistorias - Alfa - 1ª quinzena.xlsx", nome: "VISTORIAS ALFA ME", cnpj: "12.345.678/0001-90", problemas: [],
        linhas: [linha(0, 2, 150, 20), linha(1, 5, 150, 35), linha(2, 9, 180, 0), linha(3, 14, 150, 42), linha(4, 21, 120, 18), linha(5, 30, 150, 25)] },
      { id: "beta", arquivo: "BETA_vistorias_jan.xlsx", nome: "BETA INSPEÇÕES LTDA", cnpj: "23.456.789/0001-01", semRotuloCnpj: true, problemas: ["CNPJ sem rótulo", "VALOR TOTAL vazio"],
        linhas: [linha(0, 3, 160, 30, { semTotal: true }), linha(1, 11, 160, 12), linha(2, 18, 200, 0, { semTotal: true }), linha(3, 26, 160, 48)] },
      { id: "gama", arquivo: "Gama Vistoria - quinzena.xlsx", nome: "GAMA VISTORIA VEICULAR", cnpj: "34.567.890/0001-12", problemas: [],
        linhas: [linha(0, 4, 140, 22), linha(1, 0, 140, 15, { sin: "50899999" }), linha(2, 12, 140, 30, { placa: "QWE4R56" }), linha(3, 33, 170, 0), linha(4, 40, 140, 26)] },
      { id: "delta", arquivo: "delta-avaliacoes.xlsx", nome: "DELTA AVALIAÇÕES", cnpj: "45.678.901/0001-23", cabecalhoFora: true, problemas: ["cabeçalho fora do lugar"],
        linhas: [linha(0, 7, 155, 10), linha(1, 16, 155, 28), linha(2, 44, 155, 0)] },
      { id: "epsilon", arquivo: "Epsilon Pericias.xlsx", nome: "ÉPSILON PERÍCIAS", cnpj: "56.789.012/0001-34", problemas: [],
        linhas: [linha(0, 8, 190, 40), linha(1, 19, 190, 12)] },
    ];
  }

  /* código do autenticador: muda a cada 30 s (só para a demonstração) */
  function codigoTotp(janela) {
    let x = (janela * 2654435761) % 4294967296;
    x = (x ^ (x >>> 13)) * 1274126177 % 4294967296;
    return String(Math.abs(x) % 1000000).padStart(6, "0");
  }

  /* dias úteis, contando feriados nacionais */
  const FERIADOS = ["01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20", "12-25", "02-16", "02-17", "04-03", "06-04"];
  function ehUtil(d) {
    const dia = d.getDay();
    return dia !== 0 && dia !== 6 && !FERIADOS.includes(d.toISOString().slice(5, 10));
  }
  function somaUteis(d0, n) {
    const d = new Date(d0);
    while (n > 0) { d.setDate(d.getDate() + 1); if (ehUtil(d)) n--; }
    return d;
  }
  function uteisAte(d1) {
    const d = new Date(); d.setHours(12, 0, 0, 0);
    const fim = new Date(d1); fim.setHours(12, 0, 0, 0);
    let n = 0;
    while (d < fim) { d.setDate(d.getDate() + 1); if (ehUtil(d)) n++; }
    return n;
  }

  let timers = [];

  function montar(corpo, api) {
    const st = {
      planilhas: planilhasExemplo(),
      sel: null,
      modoTeste: true,
      conferido: false,
      historico: [],
      enviados: [],
      defeitos: { "Sinistro fora da base": 0, "Placa não confere": 0, "CNPJ fora do cadastro": 0, "Correções automáticas": 0 },
      aba: "validar",
    };
    corpo.classList.add("d-prest");
    const log = (t, tipo = "") => { st.historico.unshift({ t, tipo, h: new Date().toLocaleTimeString("pt-BR") }); };

    /* ------------------------------------------------ login com autenticador */
    function telaLogin() {
      const janela = () => Math.floor(Date.now() / 30000);
      corpo.innerHTML = "";
      const codigoEl = el("b", { class: "pr-auth__cod" });
      const anel = el("i", { class: "pr-auth__anel" });
      const erro = el("p", { class: "pr-login__erro" });
      const u = el("input", { class: "pr-inp", value: "demo", autocomplete: "off" });
      const s = el("input", { class: "pr-inp", type: "password", value: "demo123", autocomplete: "off" });
      const c = el("input", { class: "pr-inp pr-inp--cod", maxlength: "6", inputmode: "numeric", placeholder: "000000", autocomplete: "off" });
      const entrar = el("button", { class: "pr-bt pr-bt--forte" }, "Entrar");
      const tenta = () => {
        const ok = c.value === codigoTotp(janela()) || c.value === codigoTotp(janela() - 1);
        if (u.value.trim() !== "demo" || s.value !== "demo123") { erro.textContent = "Usuário ou senha incorretos."; return; }
        if (!ok) { erro.textContent = "Código do autenticador inválido. Use o código que aparece no celular ao lado."; c.select(); return; }
        log("Login de demo (funcionário) com autenticador", "ok");
        api.feito(0);
        telaPrincipal();
      };
      entrar.addEventListener("click", tenta);
      c.addEventListener("keydown", (e) => { if (e.key === "Enter") tenta(); });
      const tick = () => {
        const restam = 30 - (Math.floor(Date.now() / 1000) % 30);
        codigoEl.textContent = codigoTotp(janela()).replace(/(\d{3})/, "$1 ");
        anel.style.setProperty("--p", restam / 30);
        anel.dataset.s = restam;
      };
      tick();
      timers.push(setInterval(tick, 1000));
      corpo.append(el("div", { class: "pr-login" },
        el("div", { class: "pr-login__caixa" },
          el("h2", {}, "Verificação de identidade"),
          el("label", {}, el("small", {}, "Login"), u),
          el("label", {}, el("small", {}, "Senha"), s),
          el("label", {}, el("small", {}, "Código do autenticador"), c),
          el("p", { class: "pr-login__dica" }, "Também aceita um código de recuperação."),
          erro,
          entrar,
          el("button", { class: "pr-link", onclick: () => { c.value = codigoTotp(janela()); tenta(); } }, "preencher o código para mim"),
        ),
        el("div", { class: "pr-auth" },
          el("div", { class: "pr-auth__cel" },
            el("small", {}, "Autenticador"),
            el("div", { class: "pr-auth__conta" }, el("span", {}, "Validação de Prestadores"), el("small", {}, "demo")),
            el("div", { class: "pr-auth__linha" }, codigoEl, anel),
          ),
          el("p", {}, "O primeiro usuário vira administrador e cada pessoa entra com senha + código do celular (Microsoft ou Google Authenticator)."),
        ),
      ));
      setTimeout(() => c.focus(), 100);
    }

    /* ------------------------------------------------ tela principal */
    function telaPrincipal() {
      corpo.innerHTML = "";
      const modo = el("button", { class: "pr-modo is-on", role: "switch", "aria-checked": "true" }, el("i"), "Modo teste");
      modo.addEventListener("click", () => {
        if (st.modoTeste) {
          if (!confirm("Desligar o modo teste?\n\nCom ele desligado, os e-mails vão para os endereços dos prestadores. (Aqui é tudo de mentira, nada é enviado de verdade.)")) return;
        }
        st.modoTeste = !st.modoTeste;
        modo.classList.toggle("is-on", st.modoTeste);
        modo.setAttribute("aria-checked", st.modoTeste);
        faixa.hidden = !st.modoTeste;
        log(st.modoTeste ? "Modo teste ligado" : "Modo teste desligado", "alerta");
      });
      const faixa = el("div", { class: "pr-faixa" }, "MODO TESTE: os e-mails vão para ", el("b", {}, TESTE), ", não para os prestadores.");
      const abas = [["validar", "📋 Validar planilhas"], ["supervisor", "✍ Correção do supervisor"], ["painel", "📊 Painel"], ["historico", "🕘 Histórico"]];
      const nav = el("nav", { class: "pr-nav" }, abas.map(([id, t]) => el("button", { "data-aba": id, class: id === st.aba ? "is-on" : "" }, t)));
      const area = el("section", { class: "pr-area d-rolagem" });
      corpo.append(
        el("header", { class: "pr-topo" },
          el("div", { class: "pr-topo__marca" }, el("b", {}, "Validação de Prestadores"), el("small", {}, "demo · funcionário")),
          el("div", { class: "pr-bases" },
            el("span", {}, "● Base de sinistros: ", el("b", {}, SIN.length + " sinistros")),
            el("span", {}, "● Cadastro de e-mails: ", el("b", {}, Object.keys(CADASTRO).length + " prestadores")),
          ),
          modo,
        ),
        faixa,
        el("div", { class: "pr-corpo" }, nav, area),
      );
      nav.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        st.aba = b.dataset.aba;
        nav.querySelectorAll("button").forEach((x) => x.classList.toggle("is-on", x === b));
        desenha();
      });
      st.area = area;
      desenha();
    }

    function desenha() {
      const a = st.area;
      a.replaceChildren();
      if (st.aba === "validar") return abaValidar(a);
      if (st.aba === "supervisor") return abaSupervisor(a);
      if (st.aba === "painel") return abaPainel(a);
      return abaHistorico(a);
    }

    /* ------------------------------------------------ previsão da fila */
    function prever(p) {
      if (!CADASTRO[p.cnpj]) return ["erro", "vai falhar: CNPJ fora do cadastro de e-mails"];
      const ruins = p.linhas.filter((l) => !BASE[l.sin] || BASE[l.sin].placa !== l.placa).length;
      if (ruins) return ["alerta", `vai para o supervisor: ${ruins} linha(s) não batem com a base`];
      if (p.problemas.length) return ["info", "corrige sozinho: " + p.problemas.join(" e ")];
      return ["ok", "passa direto"];
    }

    function abaValidar(a) {
      const fila = el("div", { class: "pr-fila" });
      const detalhe = el("div", { class: "pr-detalhe" });
      const conferir = el("button", { class: "pr-bt" }, "🔎 Conferir fila");
      const todas = el("button", { class: "pr-bt pr-bt--forte" }, "▶ Validar todas");
      a.append(
        el("div", { class: "pr-cab" },
          el("div", {}, el("h3", {}, "Planilhas recebidas"), el("small", {}, "Da pasta de entrada ou direto da caixa do Outlook")),
          el("div", { class: "pr-cab__acoes" }, conferir, todas),
        ),
        el("div", { class: "pr-validar" }, fila, detalhe),
      );
      function desenhaFila() {
        fila.replaceChildren(...st.planilhas.map((p) => {
          const [tipo, txt] = st.conferido ? prever(p) : [null, null];
          const res = p.resultado;
          return el("button", { class: "pr-item" + (st.sel === p ? " is-sel" : ""), onclick: () => { st.sel = p; desenhaFila(); desenhaDetalhe(); } },
            el("span", { class: "pr-item__ico" }, "📗"),
            el("span", { class: "pr-item__txt" },
              el("b", {}, p.arquivo),
              el("small", {}, `${p.nome} · ${p.linhas.length} vistorias`),
              res ? el("span", { class: "d-badge d-badge--" + res.tipo }, res.rotulo) : tipo ? el("span", { class: "d-badge d-badge--" + tipo + " d-entra" }, txt) : null,
            ),
          );
        }));
      }
      function desenhaDetalhe() {
        const p = st.sel;
        detalhe.replaceChildren();
        if (!p) {
          detalhe.append(el("div", { class: "pr-vazio" }, el("b", {}, "Escolha uma planilha"), el("p", {}, "ou clique em Conferir fila para saber, antes de validar, o que vai passar, o que o sistema corrige sozinho e o que vai falhar.")));
          return;
        }
        const tabela = planilhaGrade(p);
        const validar = el("button", { class: "pr-bt pr-bt--forte", disabled: !!p.resultado, onclick: async () => { validar.disabled = true; await validarPlanilha(p, tabela); desenhaFila(); mostraResultado(p); } }, p.resultado ? "Já validada" : "▶ Validar esta planilha");
        detalhe.append(el("div", { class: "pr-detalhe__cab" }, el("b", {}, p.arquivo), validar), tabela);
        if (p.resultado) mostraResultado(p);
      }
      function mostraResultado(p) {
        detalhe.querySelector(".pr-resultado")?.remove();
        const r = p.resultado;
        const box = el("div", { class: "pr-resultado pr-resultado--" + r.tipo + " d-entra" },
          el("b", {}, r.titulo), el("p", {}, r.texto),
          r.email ? el("button", { class: "pr-bt pr-bt--forte", onclick: () => abreEmail(r.email, p) }, "✉ Ver e enviar o e-mail") : null,
        );
        detalhe.append(box);
      }
      conferir.addEventListener("click", () => {
        st.conferido = true; desenhaFila(); api.feito(1);
        log("Fila conferida: " + st.planilhas.length + " planilhas", "");
        toast("Fila conferida. Nada foi validado ainda: é só uma previsão.");
      });
      todas.addEventListener("click", async () => {
        todas.disabled = true;
        for (const p of st.planilhas.filter((x) => !x.resultado)) {
          st.sel = p; desenhaFila(); desenhaDetalhe();
          await validarPlanilha(p, detalhe.querySelector(".pr-grade"));
          desenhaFila(); mostraResultado(p);
          await G.espera(500);
        }
        todas.disabled = false;
        toast("Todas validadas. Os e-mails estão prontos para enviar.");
      });
      desenhaFila();
      desenhaDetalhe();
    }

    function planilhaGrade(p) {
      const t = el("table", { class: "pr-grade" });
      const cols = ["", "A", "B", "C", "D", "E", "F", "G"];
      t.append(el("tr", { class: "pr-grade__letras" }, cols.map((c) => el("th", {}, c))));
      let n = 1;
      if (p.cabecalhoFora) { t.append(el("tr", {}, el("th", {}, n++), el("td", { colspan: 7, class: "pr-vazia" }, ""))); t.append(el("tr", {}, el("th", {}, n++), el("td", { colspan: 7, class: "pr-vazia" }, "Relatório de vistorias"))); }
      t.append(el("tr", {}, el("th", {}, n++), el("td", { colspan: 7 }, el("b", {}, p.nome))));
      t.append(el("tr", { class: "pr-linha-cnpj" }, el("th", {}, n++), el("td", { colspan: 7 }, p.semRotuloCnpj ? p.cnpj : "CNPJ: " + p.cnpj)));
      t.append(el("tr", { class: "pr-grade__cab" }, el("th", {}, n++), ["DATA", "SINISTRO", "PLACA", "HONORÁRIO", "KM", "VALOR TOTAL", "SITUAÇÃO"].map((c) => el("td", {}, c))));
      p.linhas.forEach((l, i) => {
        const tr = el("tr", { "data-i": i }, el("th", {}, n++),
          el("td", {}, G.data(l.data + "T12:00")), el("td", { class: "mono" }, l.sin), el("td", { class: "mono" }, l.placa),
          el("td", {}, moeda(l.hon)), el("td", {}, moeda(l.km)), el("td", { class: "pr-total" }, l.total == null ? "" : moeda(l.total)),
          el("td", { class: "pr-sit" }, l.sit || ""));
        if (l.cls) tr.classList.add(l.cls);
        t.append(tr);
      });
      return t;
    }

    async function validarPlanilha(p, grade) {
      let corrigidas = [];
      if (p.semRotuloCnpj) {
        const c = grade.querySelector(".pr-linha-cnpj td");
        c.classList.add("pr-fix"); c.textContent = "CNPJ: " + p.cnpj; c.title = "Corrigido: CNPJ sem rótulo";
        corrigidas.push("CNPJ sem rótulo"); await G.espera(500);
      }
      if (p.cabecalhoFora) { corrigidas.push("cabeçalho fora do lugar"); await G.espera(300); }
      const ruins = [];
      for (const [i, l] of p.linhas.entries()) {
        const tr = grade.querySelector(`tr[data-i="${i}"]`);
        tr.classList.add("is-lendo");
        await G.espera(260);
        if (l.total == null) {
          l.total = l.hon + l.km;
          const c = tr.querySelector(".pr-total");
          c.textContent = moeda(l.total); c.classList.add("pr-fix"); c.title = "Corrigido: VALOR TOTAL vazio (honorário + KM)";
          if (!corrigidas.includes("VALOR TOTAL vazio")) corrigidas.push("VALOR TOTAL vazio");
        }
        let sit = "✓ confere", cls = "is-ok";
        if (!BASE[l.sin]) { sit = "✗ sinistro fora da base"; cls = "is-erro"; st.defeitos["Sinistro fora da base"]++; ruins.push([l, "Sinistro não está na base"]); }
        else if (BASE[l.sin].placa !== l.placa) { sit = `✗ placa da base: ${BASE[l.sin].placa}`; cls = "is-erro"; st.defeitos["Placa não confere"]++; ruins.push([l, `Placa diferente (base: ${BASE[l.sin].placa})`]); }
        l.sit = sit; l.cls = cls;
        tr.classList.remove("is-lendo"); tr.classList.add(cls);
        tr.querySelector(".pr-sit").textContent = sit;
      }
      st.defeitos["Correções automáticas"] += corrigidas.length;
      const total = p.linhas.reduce((s, l) => s + l.total, 0);
      const cad = CADASTRO[p.cnpj];
      if (!cad) {
        st.defeitos["CNPJ fora do cadastro"]++;
        p.resultado = { tipo: "erro", rotulo: "falhou", titulo: "Não dá para mandar o e-mail", texto: `O CNPJ ${p.cnpj} não está no cadastro de e-mails. O sistema não adivinha destinatário: cadastre o prestador e valide de novo.` };
        log(`${p.nome}: falhou (CNPJ fora do cadastro)`, "erro");
        return;
      }
      if (ruins.length) {
        p.resultado = { tipo: "alerta", rotulo: "revisão do supervisor", titulo: `${ruins.length} linha(s) não batem`, texto: "O e-mail de revisão vai para o supervisor com as linhas que precisam de resposta.",
          email: { para: SUPERVISOR, assunto: `Revisão: ${p.nome} — ${ruins.length} linha(s)`, tipo: "revisao", ruins, total } };
        log(`${p.nome}: ${ruins.length} linha(s) para o supervisor`, "alerta");
      } else {
        p.resultado = { tipo: "ok", rotulo: corrigidas.length ? "aprovada (com correções)" : "aprovada", titulo: `Aprovada · ${moeda(total)}`,
          texto: corrigidas.length ? `Corrigido sozinho: ${corrigidas.join(" e ")}.` : "Todas as linhas conferem com a base de sinistros.",
          email: { para: cad.email, assunto: `Pedido de pagamento — ${p.nome}`, tipo: "aprovacao", total } };
        log(`${p.nome}: aprovada (${moeda(total)})${corrigidas.length ? " com correções" : ""}`, "ok");
      }
      api.feito(2);
    }

    function abreEmail(m, p) {
      const para = st.modoTeste ? TESTE : m.para;
      const corpoTxt = m.tipo === "aprovacao"
        ? el("div", {},
            el("p", {}, `Olá, ${p.nome}.`),
            el("p", {}, "As vistorias da quinzena foram conferidas e aprovadas."),
            el("table", { class: "pr-mail__tab" },
              el("tr", {}, el("th", {}, "Prestador"), el("td", {}, p.nome)),
              el("tr", {}, el("th", {}, "CNPJ"), el("td", {}, p.cnpj)),
              el("tr", {}, el("th", {}, "Vistorias"), el("td", {}, p.linhas.length)),
              el("tr", {}, el("th", {}, "Valor total"), el("td", {}, el("b", {}, moeda(m.total)))),
            ),
            el("p", {}, "Por favor, emita a nota fiscal neste valor e responda este e-mail com o PDF."),
            el("p", { class: "pr-mail__ass" }, "Equipe de Pagamentos"))
        : el("div", {},
            el("p", {}, "Olá, supervisor."),
            el("p", {}, `A planilha de ${p.nome} tem linhas que não batem com a base de sinistros. Responda com a tabela corrigida (SINISTRO, HONORÁRIO, KM):`),
            el("table", { class: "pr-mail__tab pr-mail__tab--linhas" },
              el("tr", {}, el("th", {}, "Sinistro"), el("th", {}, "Placa"), el("th", {}, "Problema")),
              m.ruins.map(([l, motivo]) => el("tr", {}, el("td", {}, l.sin), el("td", {}, l.placa), el("td", {}, motivo)))),
            el("p", { class: "pr-mail__ass" }, "Sistema de Validação"));
      const fundo = el("div", { class: "pr-mail-fundo" });
      const enviar = el("button", { class: "pr-bt pr-bt--forte" }, "Enviar");
      const mail = el("div", { class: "pr-mail" },
        el("div", { class: "pr-mail__topo" }, el("b", {}, "Nova mensagem"), el("button", { onclick: () => fundo.remove() }, "✕")),
        el("div", { class: "pr-mail__campo" }, el("small", {}, "De"), "pagamentos@empresa.example"),
        el("div", { class: "pr-mail__campo" }, el("small", {}, "Para"), el("span", { class: st.modoTeste ? "pr-teste" : "" }, para), st.modoTeste ? el("span", { class: "d-badge d-badge--alerta" }, "modo teste") : null),
        el("div", { class: "pr-mail__campo" }, el("small", {}, "Assunto"), m.assunto),
        el("div", { class: "pr-mail__corpo" }, corpoTxt),
        el("div", { class: "pr-mail__rodape" }, m.tipo === "aprovacao" ? el("span", { class: "pr-anexo" }, "📎 " + p.arquivo.replace(".xlsx", " - VALIDADA.xlsx")) : el("span"), enviar),
      );
      enviar.addEventListener("click", async () => {
        mail.classList.add("is-voando");
        await G.espera(650);
        fundo.remove();
        st.enviados.push({ p: p.nome, para, tipo: m.tipo, total: m.total });
        if (m.tipo === "aprovacao") p.pago = true;
        log(`E-mail de ${m.tipo === "aprovacao" ? "pagamento" : "revisão"} enviado para ${para}`, "ok");
        toast(st.modoTeste ? `Enviado em modo teste para ${TESTE}.` : `Enviado para ${para} (de mentirinha).`);
        api.feito(3);
      });
      fundo.append(mail);
      corpo.append(fundo);
    }

    /* ------------------------------------------------ correção do supervisor */
    function abaSupervisor(a) {
      const pend = st.planilhas.filter((p) => p.resultado?.tipo === "alerta");
      a.append(el("div", { class: "pr-cab" }, el("div", {}, el("h3", {}, "Correção do supervisor"), el("small", {}, "Cole a resposta do supervisor. O sistema aplica na planilha e reenvia como aprovação."))));
      if (!pend.length) {
        a.append(el("div", { class: "pr-vazio" }, el("b", {}, "Nenhuma planilha esperando o supervisor"), el("p", {}, "Valide a planilha da GAMA VISTORIA VEICULAR primeiro: ela tem duas linhas que não batem.")));
        return;
      }
      const p = pend[0];
      const sugestao = p.resultado.email.ruins.map(([l], i) => `${l.sin}\t${i === 0 ? "0,00" : moeda(l.hon).replace("R$", "").trim()}\t${i === 0 ? "0,00" : moeda(l.km).replace("R$", "").trim()}`).join("\n");
      const caixa = el("textarea", { class: "pr-cola", rows: 4 }, "SINISTRO\tHONORÁRIO\tKM\n" + sugestao);
      const conf = el("div", { class: "pr-conf" });
      const analisar = el("button", { class: "pr-bt" }, "Analisar");
      const aplicar = el("button", { class: "pr-bt pr-bt--forte", disabled: true }, "Aplicar e enviar ao prestador");
      a.append(
        el("div", { class: "pr-sup" },
          el("div", {}, el("small", { class: "pr-rot" }, "1. Prestador"), el("b", {}, p.nome), el("small", { class: "pr-rot" }, "2. Cole aqui a tabela da resposta do supervisor"), caixa,
            el("p", { class: "pr-dica" }, "Exemplo pronto: o supervisor zerou a linha do sinistro que não existe e manteve a outra (a placa estava errada só na planilha)."), analisar),
          el("div", {}, el("small", { class: "pr-rot" }, "3. Conferência (nada foi gravado ainda)"), conf, aplicar),
        ),
      );
      let mudancas = [];
      analisar.addEventListener("click", () => {
        mudancas = [];
        const linhas = caixa.value.trim().split(/\n/).slice(1).map((l) => l.split(/\t|;/).map((x) => x.trim()));
        conf.replaceChildren(el("table", { class: "pr-grade pr-grade--conf" },
          el("tr", { class: "pr-grade__cab" }, ["Sinistro", "Honorário", "KM", "O que muda"].map((c) => el("td", {}, c))),
          linhas.map(([sin, hon, km]) => {
            const l = p.linhas.find((x) => x.sin === sin);
            if (!l) return el("tr", { class: "is-erro" }, el("td", {}, sin || "?"), el("td", {}, hon), el("td", {}, km), el("td", {}, "sinistro não está na planilha"));
            const h = +String(hon).replace(/\./g, "").replace(",", "."), k = +String(km).replace(/\./g, "").replace(",", ".");
            const muda = h !== l.hon || k !== l.km;
            mudancas.push({ l, h, k });
            return el("tr", { class: muda ? "is-muda" : "is-ok" }, el("td", { class: "mono" }, sin), el("td", {}, moeda(h)), el("td", {}, moeda(k)), el("td", {}, muda ? (h === 0 && k === 0 ? "zera a linha" : "muda valores") : "mantém (libera a linha)"));
          }),
        ));
        aplicar.disabled = !mudancas.length;
      });
      aplicar.addEventListener("click", () => {
        for (const { l, h, k } of mudancas) { l.hon = h; l.km = k; l.total = h + k; l.sit = h + k === 0 ? "zerada pelo supervisor" : "✓ liberada pelo supervisor"; l.cls = "is-ok"; }
        const total = p.linhas.reduce((s, l) => s + l.total, 0);
        p.resultado = { tipo: "ok", rotulo: "aprovada após revisão", titulo: `Aprovada · ${moeda(total)}`, texto: "Correção do supervisor aplicada.", email: { para: CADASTRO[p.cnpj].email, assunto: `Pedido de pagamento — ${p.nome}`, tipo: "aprovacao", total } };
        log(`${p.nome}: correção do supervisor aplicada (${moeda(total)})`, "ok");
        api.feito(4);
        abreEmail(p.resultado.email, p);
        desenha();
      });
    }

    /* ------------------------------------------------ painel (estilo Power BI) */
    function abaPainel(a) {
      const validadas = st.planilhas.filter((p) => p.resultado);
      const porPrest = st.planilhas.map((p) => [p.nome.split(" ")[0] === "VISTORIAS" ? "ALFA" : p.nome.split(" ")[0], p.resultado?.tipo === "ok" ? p.linhas.reduce((s, l) => s + l.total, 0) : 0]);
      const max = Math.max(1, ...porPrest.map(([, v]) => v));
      const enviou = st.planilhas.length, falta = 2;
      const nfs = st.planilhas.filter((p) => p.pago).map((p, i) => {
        const emissao = new Date(Date.now() - (i + 1) * 2 * 864e5);
        const venc = somaUteis(emissao, 10);
        return [p.nome, emissao, venc, uteisAte(venc)];
      });
      const defeitos = Object.entries(st.defeitos);
      const maxDef = Math.max(1, ...defeitos.map(([, v]) => v));
      const total = porPrest.reduce((s, [, v]) => s + v, 0);
      const ang = (enviou / (enviou + falta)) * 360;
      a.append(
        el("div", { class: "pr-cab" }, el("div", {}, el("h3", {}, "Painel do mês"), el("small", {}, "O sistema grava a BASE_POWERBI.xlsx e o painel do Power BI se atualiza com um clique. Aqui ele se monta com o que você validou."))),
        el("div", { class: "pr-bi" },
          el("div", { class: "pr-bi__kpi" }, el("small", {}, "Aprovado no mês"), el("b", {}, moeda(total))),
          el("div", { class: "pr-bi__kpi" }, el("small", {}, "Planilhas validadas"), el("b", {}, `${validadas.length} de ${st.planilhas.length}`)),
          el("div", { class: "pr-bi__kpi" }, el("small", {}, "E-mails enviados"), el("b", {}, st.enviados.length)),
          el("div", { class: "pr-bi__card pr-bi__card--largo" }, el("small", {}, "Valor aprovado por prestador"),
            el("div", { class: "pr-barras" }, porPrest.map(([n, v]) => el("div", { class: "pr-barra" }, el("span", {}, n), el("i", { style: { "--w": (v / max) * 100 + "%" } }), el("b", {}, v ? moeda(v) : "—"))))),
          el("div", { class: "pr-bi__card" }, el("small", {}, "Quem enviou × quem falta"),
            el("div", { class: "pr-rosca", style: { "--a": ang + "deg" } }, el("b", {}, enviou), el("span", {}, "enviaram")),
            el("p", { class: "pr-legenda" }, el("i", { class: "l1" }), `${enviou} enviaram`, el("i", { class: "l2" }), `${falta} faltam`)),
          el("div", { class: "pr-bi__card" }, el("small", {}, "Defeitos encontrados"),
            el("div", { class: "pr-barras pr-barras--peq" }, defeitos.map(([n, v]) => el("div", { class: "pr-barra" }, el("span", {}, n), el("i", { style: { "--w": (v / maxDef) * 100 + "%" } }), el("b", {}, v))))),
          el("div", { class: "pr-bi__card pr-bi__card--largo" }, el("small", {}, "Notas fiscais: dias úteis para pagar (contando feriados)"),
            nfs.length ? el("table", { class: "pr-nf" }, el("tr", {}, el("th", {}, "Prestador"), el("th", {}, "Emitida"), el("th", {}, "Pagar até"), el("th", {}, "Faltam")),
              nfs.map(([n, e, v, d]) => el("tr", {}, el("td", {}, n), el("td", {}, e.toLocaleDateString("pt-BR")), el("td", {}, v.toLocaleDateString("pt-BR")), el("td", {}, el("span", { class: "d-badge " + (d <= 3 ? "d-badge--erro" : d <= 6 ? "d-badge--alerta" : "d-badge--ok") }, d + " dias úteis")))))
              : el("p", { class: "pr-dica" }, "Envie um e-mail de pagamento para a nota fiscal aparecer aqui.")),
        ),
      );
      api.feito(5);
    }

    function abaHistorico(a) {
      a.append(el("div", { class: "pr-cab" }, el("div", {}, el("h3", {}, "Histórico"), el("small", {}, "Tudo fica registrado: quem validou, o que foi corrigido e para quem foi cada e-mail."))));
      a.append(el("ul", { class: "pr-hist" }, st.historico.length ? st.historico.map((h) => el("li", { class: h.tipo }, el("span", {}, h.h), h.t)) : el("li", {}, "Nada ainda.")));
    }

    telaLogin();
  }

  Demos.registrar("prestadores", {
    titulo: "Sistema de Validação de Prestadores de Serviços",
    icone: "✓",
    cor: "#ff7a59",
    moldura: "win",
    montar,
    desmontar() { timers.forEach(clearInterval); timers = []; },
    resetar() { timers.forEach(clearInterval); timers = []; },
    roteiro: [
      "Entre com o código do autenticador do celular",
      "Clique em Conferir fila",
      "Valide uma planilha (ou todas)",
      "Abra e envie um e-mail de pagamento",
      "Aplique a correção do supervisor na planilha da GAMA",
      "Veja o painel do mês",
    ],
    sobre: "No programa de verdade, as planilhas chegam pelo Outlook, as bases são arquivos Excel e o painel é do Power BI. Senha e código: demo / demo123 / código do celular.",
  });
})();
