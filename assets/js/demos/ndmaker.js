/* =========================================================================
   Demo: ND Maker (Car10)
   Lê as notas de cada pasta de sinistro, confere e gera a Nota de Débito.
   ========================================================================= */
(function () {
  "use strict";
  const { el, toast } = window.G;
  const moeda = (v) => G.moeda(v);
  const num = (t) => +String(t).replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".") || 0;
  const fmtNum = (v) => (+v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /* chave de acesso da NF-e: 43 dígitos + dígito verificador (módulo 11) */
  function dvChave(c43) {
    let soma = 0, peso = 2;
    for (let i = c43.length - 1; i >= 0; i--) {
      soma += +c43[i] * peso;
      peso = peso === 9 ? 2 : peso + 1;
    }
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  }
  function chave(cnpj, nNF, cNF) {
    const base = "35" + "2601" + cnpj.replace(/\D/g, "") + "55" + "001" + String(nNF).padStart(9, "0") + "1" + cNF;
    return base + dvChave(base);
  }
  function chaveValida(k) {
    const d = String(k).replace(/\D/g, "");
    return d.length === 44 && dvChave(d.slice(0, 43)) === +d[43];
  }
  const fmtChave = (k) => String(k).replace(/\D/g, "").replace(/(\d{4})(?=\d)/g, "$1 ");

  const MEMORIA_PADRAO = {
    oficinas: { "22.333.444/0001-81": "OFICINA EXEMPLO A LTDA", "33.444.555/0001-02": "AUTO CENTER MODELO LTDA" },
    placas: { ABC1D23: "ONIX", DEF4G56: "HB20" },
  };
  const memoria = G.loja("nd-memoria", MEMORIA_PADRAO);

  function pastasExemplo() {
    const k1 = chave("22.333.444/0001-81", 202, "48213907");
    const k2certa = chave("33.444.555/0001-02", 318, "11904562");
    // o OCR confundiu um 3 com um 8 em algum ponto da chave
    let k2errada = k2certa;
    for (let i = 0; i < 43; i++) {
      if (k2certa[i] !== "3") continue;
      const tentativa = k2certa.slice(0, i) + "8" + k2certa.slice(i + 1);
      if (!chaveValida(tentativa)) { k2errada = tentativa; break; }
    }
    const k3 = chave("55.666.777/0001-90", 77, "60218835");
    const k4 = chave("44.555.666/0001-03", 1450, "73350129");
    return [
      { id: 1660, sinistro: "50856286", comprovante: 2084.56, status: "nova", digitalizada: false,
        servico: { numero: "101", data: "2026-01-05", valor: 850, cnpj: "22.333.444/0001-81", conf: {} },
        pecas: { numero: "202", data: "2026-01-05", valor: 1234.56, cnpj: "22.333.444/0001-81", chave: k1, conf: {} },
        placa: "ABC1D23", confPlaca: "media" },
      { id: 1661, sinistro: "50857120", comprovante: 2400.4, status: "nova", digitalizada: true,
        servico: { numero: "4471", data: "2026-01-07", valor: 1420, cnpj: "33.444.555/0001-02", conf: {} },
        pecas: { numero: "318", data: "2026-01-07", valor: 980.4, cnpj: "33.444.555/0001-02", chave: k2errada, chaveCerta: k2certa, conf: { valor: "media", chave: "media" } },
        placa: "DEF4G56", confPlaca: "alta" },
      { id: 1662, sinistro: "50858033", comprovante: 3100, status: "nova", digitalizada: true,
        servico: { numero: "2290", data: "2026-01-08", valor: 2110, cnpj: "55.666.777/0001-90", conf: {} },
        pecas: { numero: "77", data: "2026-01-08", valor: 900, valorCerto: 990, cnpj: "55.666.777/0001-90", chave: k3, conf: { valor: "media" } },
        placa: "GHI7J89", veiculo: "CRONOS", confPlaca: "alta", nomeOficina: "MECANICA PADRAO EIRELI" },
      { id: 1663, sinistro: "50859341", comprovante: 1980, status: "nova", digitalizada: false,
        servico: { numero: "915", data: "2026-01-09", valor: 760, cnpj: "44.555.666/0001-03", conf: {} },
        pecas: { numero: "1450", data: "2026-01-09", valor: 1220, cnpj: "44.555.666/0001-03", chave: k4, conf: {} },
        placa: "JKL0M12", confPlaca: "alta", nomeDesconhecido: true },
      { id: 1664, sinistro: "50860018", comprovante: 640, status: "nova", digitalizada: false,
        servico: { numero: "133", data: "2026-01-10", valor: 640, cnpj: "22.333.444/0001-81", conf: {} },
        pecas: null, placa: "ABC1D23", confPlaca: "alta" },
    ];
  }

  let estado = null;

  function montar(corpo, api) {
    estado = { pastas: pastasExemplo(), sel: null, aba: "notas", lidas: {} };
    const mem = memoria.get();
    corpo.classList.add("d-nd");
    corpo.innerHTML = `
      <div class="nd__barra">
        <button class="nd__bt" data-acao="abrir">📂 Abrir pasta</button>
        <button class="nd__bt" data-acao="varias">🗂 Abrir várias</button>
        <button class="nd__bt nd__bt--forte" data-acao="lote">⚡ Gerar em lote</button>
        <span class="nd__sep"></span>
        <div class="nd__abas"><button class="is-on" data-aba="notas">Notas</button><button data-aba="memoria">Memória</button></div>
      </div>
      <div class="nd__corpo">
        <aside class="nd__pastas"><div class="nd__rot">Pastas de ND</div><div class="nd__lista"></div></aside>
        <section class="nd__area d-rolagem"></section>
      </div>
      <div class="nd__status"><span class="nd__status-txt">Pronto. Escolha uma pasta de ND.</span><span>v2.4 · OCR do Windows ativo</span></div>`;
    const lista = corpo.querySelector(".nd__lista");
    const area = corpo.querySelector(".nd__area");
    const status = (t) => (corpo.querySelector(".nd__status-txt").textContent = t);

    function rotuloStatus(p) {
      return {
        nova: ["d-badge--cinza", "nova"],
        lida: ["d-badge--info", "lida"],
        conferir: ["d-badge--alerta", "conferir"],
        pronta: ["d-badge--ok", "pronta"],
        gerada: ["d-badge--ok", "ND gerada ✓"],
      }[p.status];
    }
    function desenhaLista() {
      lista.replaceChildren(...estado.pastas.map((p) => {
        const [cls, txt] = rotuloStatus(p);
        return el("button", { class: "nd__pasta" + (estado.sel === p ? " is-sel" : ""), onclick: () => { estado.sel = p; trocaAba("notas"); desenhaLista(); desenhaPasta(); } },
          el("span", { class: "nd__pasta-ico" }, "📁"),
          el("span", { class: "nd__pasta-txt" }, el("b", {}, `ND ${p.id} - SINISTRO ${p.sinistro}`), el("span", { class: "d-badge " + cls }, txt)),
        );
      }));
    }

    function trocaAba(a) {
      estado.aba = a;
      corpo.querySelectorAll(".nd__abas button").forEach((b) => b.classList.toggle("is-on", b.dataset.aba === a));
      if (a === "memoria") desenhaMemoria();
      else if (estado.sel) desenhaPasta();
      else desenhaVazio();
    }

    function desenhaVazio() {
      area.innerHTML = `<div class="nd__vazio"><div class="nd__vazio-ico">🧾</div><h3>Abra uma pasta de sinistro</h3>
        <p>Cada pasta tem as notas fiscais do conserto: a de <b>serviço</b> (NFS-e) e a de <b>peças</b> (NF-e), mais o comprovante de pagamento.
        O ND Maker descobre qual é qual pelo conteúdo, tira os dados e monta a Nota de Débito.</p></div>`;
    }

    /* ---------- leitura das notas (com animação) */
    async function lerNotas(p) {
      const arquivos = area.querySelectorAll(".nd__arq");
      area.querySelector(".nd__ler").disabled = true;
      for (const a of arquivos) {
        a.classList.add("is-lendo");
        status(a.dataset.ocr ? `Lendo ${a.dataset.nome} com o OCR do Windows…` : `Lendo ${a.dataset.nome}…`);
        await G.espera(a.dataset.ocr ? 1300 : 750);
        a.classList.remove("is-lendo");
        a.classList.add("is-lido");
      }
      estado.lidas[p.id] = true;
      if (p.status === "nova") p.status = "lida";
      aplicaMemoria(p);
      desenhaLista();
      desenhaPasta(true);
      status(`Notas lidas: ND ${p.id}. Confira os campos amarelos e vermelhos.`);
      api.feito(0);
    }

    function aplicaMemoria(p) {
      const m = memoria.get();
      for (const nota of [p.servico, p.pecas].filter(Boolean)) {
        if (nota.nome) continue;
        const conhecido = m.oficinas[nota.cnpj];
        if (conhecido) { nota.nome = conhecido; nota.conf.nome = "alta"; }
        else if (p.nomeOficina) { nota.nome = p.nomeOficina; nota.conf.nome = "media"; }
        else { nota.nome = ""; nota.conf.nome = "baixa"; }
      }
      if (!p.veiculo) {
        const v = m.placas[p.placa];
        p.veiculo = v || "";
        p.confVeiculo = v ? "alta" : "baixa";
      } else p.confVeiculo = p.confVeiculo || "alta";
    }

    /* ---------- tela de revisão */
    function campo(rot, valor, conf, onInput, extra = {}) {
      const inp = el("input", { class: "nd__inp nd__inp--" + (conf || "alta"), value: valor ?? "", ...extra });
      inp.addEventListener("input", () => { inp.className = "nd__inp nd__inp--editado"; onInput(inp.value); });
      return el("label", { class: "nd__campo" + (extra.largo ? " nd__campo--largo" : "") }, el("small", {}, rot), inp);
    }

    function obs(p) {
      const s = p.servico, n = p.pecas;
      const notas = n ? `DA NFS ${s.numero} E NF ${n.numero}` : `DA NFS ${s.numero}`;
      const oficina = s.nome || "(OFICINA NÃO IDENTIFICADA)";
      return `SERVIÇOS REALIZADOS NO VEICULO ${(p.veiculo || "?").toUpperCase()} - PLACA: ${p.placa} , NOTA DE DÉBITO EM COBERTURA ${notas}, EMITIDAS EM ${G.data(s.data + "T12:00")}, POR ${oficina} - CNPJ: ${s.cnpj}.`;
    }

    function verificacoes(p) {
      const total = p.servico.valor + (p.pecas?.valor || 0);
      const v = [];
      if (p.pecas) {
        const ok = chaveValida(p.pecas.chave);
        let dica = "";
        if (!ok) {
          const d = String(p.pecas.chave).replace(/\D/g, "");
          dica = d.length !== 44 ? ` (tem ${d.length} dígitos, precisa de 44)` : " pelo dígito verificador: algum número foi lido errado";
        }
        v.push([ok, ok ? "Chave de acesso da NF-e válida pelo dígito verificador" : "Chave de acesso não confere" + dica]);
      }
      const bate = Math.abs(total - p.comprovante) < 0.005;
      v.push([bate, bate ? `Total das notas (${moeda(total)}) = comprovante de pagamento` : `Total das notas (${moeda(total)}) ≠ comprovante (${moeda(p.comprovante)})`]);
      v.push([true, `Sinistro das notas = sinistro da pasta (${p.sinistro})`]);
      const nomes = [p.servico, p.pecas].filter(Boolean).every((n) => n.nome && n.nome.trim().length > 2);
      v.push([nomes, nomes ? "Oficina identificada" : "Falta o nome da oficina"]);
      v.push([!!p.veiculo, p.veiculo ? "Veículo identificado pela placa" : "Falta o veículo"]);
      return v;
    }

    function desenhaPasta(animar) {
      const p = estado.sel;
      const lida = estado.lidas[p.id];
      area.replaceChildren();
      const arquivos = [
        { nome: `NFS-e ${p.servico.numero}.pdf`, tipo: "Serviço · linha 21" },
        p.pecas ? { nome: `NF-e ${p.pecas.numero}.pdf`, tipo: "Peças · linha 22", ocr: p.digitalizada } : null,
        { nome: "Comprovante de pagamento.pdf", tipo: "Comprovante" },
      ].filter(Boolean);
      const topo = el("div", { class: "nd__topo" },
        el("div", {}, el("h3", {}, `ND ${p.id} - SINISTRO ${p.sinistro}`), el("small", {}, `${arquivos.length} arquivos na pasta`)),
        lida ? null : el("button", { class: "nd__ler nd__bt nd__bt--forte", onclick: () => lerNotas(p) }, "🔍 Ler notas"),
      );
      const arqs = el("div", { class: "nd__arqs" }, arquivos.map((a) => el("div", { class: "nd__arq" + (lida ? " is-lido" : ""), "data-nome": a.nome, "data-ocr": a.ocr ? "1" : null },
        el("div", { class: "nd__arq-folha" }, el("i"), el("i"), el("i"), el("i", { class: "curta" }), el("span", { class: "nd__arq-scan" })),
        el("div", {}, el("b", {}, a.nome), el("small", {}, a.tipo + (a.ocr ? " · digitalizada (OCR)" : ""))),
      )));
      area.append(topo, arqs);
      if (!lida) {
        area.append(el("p", { class: "nd__dica" }, "Clique em ", el("b", {}, "Ler notas"), ". O sistema identifica qual PDF é a nota de serviço e qual é a de peças pelo conteúdo, não pelo nome do arquivo."));
        return;
      }

      const s = p.servico, n = p.pecas;
      const legenda = el("div", { class: "nd__legenda" },
        el("span", {}, el("i", { class: "c-alta" }), "confiança alta"),
        el("span", {}, el("i", { class: "c-media" }), "confira"),
        el("span", {}, el("i", { class: "c-baixa" }), "não encontrado"),
      );
      const refresca = () => { checks.replaceChildren(...listaChecks()); obsBox.value = obs(p); atualizaBotao(); };
      const grupo = (titulo, nota, temChave) => el("fieldset", { class: "nd__grupo" + (animar ? " d-entra" : "") },
        el("legend", {}, titulo),
        campo("Número", nota.numero, nota.conf.numero, (v) => { nota.numero = v; refresca(); }),
        campo("Emissão", G.data(nota.data + "T12:00"), "alta", () => {}),
        campo("Valor", fmtNum(nota.valor), nota.conf.valor, (v) => { nota.valor = num(v); refresca(); }, { inputmode: "decimal", title: nota.valorCerto ? "O OCR pode ter confundido um dígito. Confira com o comprovante." : null }),
        campo("CNPJ do emitente", nota.cnpj, "alta", () => {}),
        campo("Razão social (como a equipe escreve)", nota.nome, nota.conf.nome, (v) => { nota.nome = v.toUpperCase(); nota.editouNome = true; if (nota === s && n && n.cnpj === s.cnpj) n.nome = nota.nome; refresca(); }, { largo: true }),
        temChave ? campo("Chave de acesso (44 dígitos)", fmtChave(nota.chave), nota.conf.chave, (v) => { nota.chave = v.replace(/\D/g, ""); refresca(); if (chaveValida(nota.chave)) api.feito(3); }, { largo: true, class: "mono" }) : null,
      );
      const veic = el("fieldset", { class: "nd__grupo" + (animar ? " d-entra" : "") },
        el("legend", {}, "Veículo"),
        campo("Placa", p.placa, p.confPlaca, (v) => { p.placa = v.toUpperCase(); refresca(); }),
        campo("Veículo", p.veiculo, p.confVeiculo, (v) => { p.veiculo = v.toUpperCase(); p.editouVeiculo = true; refresca(); }),
        campo("Comprovante", moeda(p.comprovante), "alta", () => {}),
      );
      const obsBox = el("textarea", { class: "nd__obs", rows: 3, readonly: true });
      const checks = el("ul", { class: "nd__checks" });
      function listaChecks() {
        return verificacoes(p).map(([ok, t]) => el("li", { class: ok ? "ok" : "erro" }, el("span", {}, ok ? "✓" : "!"), t));
      }
      const verNota = p.digitalizada && n ? el("button", { class: "nd__bt", onclick: () => notaEscaneada(p) }, "🔎 Ver a nota escaneada") : null;
      const gerar = el("button", { class: "nd__bt nd__bt--forte nd__gerar", onclick: () => gerarND(p) }, "📄 Gerar ND");
      const gerarMesmo = el("button", { class: "nd__bt", onclick: () => gerarND(p, true) }, "Gerar mesmo assim");
      function atualizaBotao() {
        const ok = verificacoes(p).every(([o]) => o);
        gerar.disabled = !ok;
        gerarMesmo.hidden = ok;
        p.status = p.status === "gerada" ? "gerada" : ok ? "pronta" : "conferir";
        desenhaLista();
      }
      area.append(
        legenda,
        el("div", { class: "nd__grupos" }, grupo("Nota de serviço (NFS-e) · linha 21", s, false), n ? grupo("Nota de peças (NF-e) · linha 22", n, true) : el("fieldset", { class: "nd__grupo nd__grupo--vazio" }, el("legend", {}, "Nota de peças · linha 22"), el("p", {}, "Esta pasta não tem nota de peças. A linha 22 fica em branco.")), veic),
        el("div", { class: "nd__rodape" },
          el("div", { class: "nd__obs-box" }, el("small", {}, "OBS (montada sozinha)"), obsBox),
          el("div", { class: "nd__conf" }, el("small", {}, "Conferências"), checks, el("div", { class: "nd__acoes" }, verNota, gerarMesmo, gerar)),
        ),
      );
      api.feito(1);
      refresca();
    }

    /* ---------- a nota como ela está no PDF escaneado, para comparar */
    function notaEscaneada(p) {
      const n = p.pecas;
      const valor = n.valorCerto ?? n.valor;
      const k = n.chaveCerta ?? n.chave;
      const fundo = el("div", { class: "nd__doc-fundo" });
      const fechar = () => fundo.remove();
      const aplicar = el("button", { class: "nd__bt nd__bt--forte", onclick: () => {
        n.chave = k; n.valor = valor; n.conf.chave = "editado"; n.conf.valor = "editado";
        fechar(); desenhaPasta();
        if (chaveValida(n.chave)) api.feito(3);
        toast("Campos corrigidos a partir da nota.");
      } }, "Usar os dados da nota");
      fundo.append(
        el("div", { class: "nd__doc-barra" }, el("b", {}, `NF-e ${n.numero}.pdf · página escaneada`), el("span", { style: { flex: 1 } }), aplicar, el("button", { class: "nd__bt", onclick: fechar }, "Fechar")),
        el("div", { class: "nd__doc-rolagem d-rolagem" },
          el("div", { class: "nd__scan-papel" },
            el("div", { class: "nd__scan-cab" }, el("b", {}, "DANFE"), el("span", {}, "Documento Auxiliar da Nota Fiscal Eletrônica")),
            el("div", { class: "nd__scan-linha" }, el("small", {}, "EMITENTE"), el("b", {}, n.nome || "—"), el("span", {}, "CNPJ " + n.cnpj)),
            el("div", { class: "nd__scan-linha" }, el("small", {}, "CHAVE DE ACESSO"), el("b", { class: "mono" }, fmtChave(k))),
            el("div", { class: "nd__scan-grade" },
              el("div", {}, el("small", {}, "Nº"), el("b", {}, n.numero)),
              el("div", {}, el("small", {}, "EMISSÃO"), el("b", {}, G.data(n.data + "T12:00"))),
              el("div", {}, el("small", {}, "VALOR TOTAL DA NOTA"), el("b", {}, moeda(valor))),
            ),
            el("p", { class: "nd__scan-obs" }, "Compare com os campos amarelos: o OCR às vezes confunde 3 com 8 e 9 com 0 em notas digitalizadas."),
          ),
        ),
      );
      corpo.append(fundo);
    }

    /* ---------- gerar ND (documento) */
    function gerarND(p, forcado) {
      const mem = memoria.get();
      let aprendeu = [];
      for (const nota of [p.servico, p.pecas].filter(Boolean)) {
        if (nota.nome && mem.oficinas[nota.cnpj] !== nota.nome) { mem.oficinas[nota.cnpj] = nota.nome; aprendeu.push(nota.nome); }
      }
      if (p.veiculo && mem.placas[p.placa] !== p.veiculo) { mem.placas[p.placa] = p.veiculo; aprendeu.push(`${p.placa} = ${p.veiculo}`); }
      memoria.set(mem);
      if (aprendeu.length) api.feito(4);
      p.status = "gerada";
      desenhaLista();
      status(`ND ${String(p.id).padStart(9, "0")} gerada${forcado ? " (com avisos)" : ""}.`);
      api.feito(2);
      abreDocumento(p, aprendeu);
    }

    function htmlND(p) {
      const s = p.servico, n = p.pecas;
      const total = s.valor + (n?.valor || 0);
      const emissao = new Date();
      const venc = new Date(Date.now() + 15 * 864e5);
      const linha = (c, d, v) => `<tr><td class="c">${c}</td><td class="c">${d}</td><td class="c">CJ</td><td class="c">1</td><td><span>R$</span><span>${fmtNum(v)}</span></td><td><span>R$</span><span>${fmtNum(v)}</span></td></tr>`;
      return `
        <div class="nd-doc">
          <table class="cab"><tr>
            <td class="logo"><span>SUA LOGO AQUI</span></td>
            <td class="emp"><b>EMPRESA EXEMPLO LTDA.</b><br>CNPJ: 11.222.333/0001-81<br>Rua Exemplo, 100 - Sala 1 - Centro<br>Cidade Exemplo - SP - CEP: 00000-000<br>E-mail: financeiro@empresa.example.com</td>
            <td class="num"><small>NOTA DE DÉBITO Nº</small><b>${String(p.id).padStart(9, "0")}</b><small>EMISSÃO</small><b class="p">${emissao.toLocaleDateString("pt-BR")}</b></td>
          </tr></table>
          <table class="dest"><tr><th colspan="4" class="tit">DESTINATÁRIO</th></tr>
            <tr><th>NOME/ RAZÃO SOCIAL:</th><td colspan="3">SEGURADORA EXEMPLO S.A.</td></tr>
            <tr><th>CPF/ CNPJ:</th><td colspan="3">44.555.666/0001-81</td></tr>
            <tr><th>ENDEREÇO:</th><td colspan="3">AVENIDA EXEMPLO, 500 - BAIRRO EXEMPLO - CIDADE EXEMPLO - SP</td></tr>
            <tr><th>TELEFONE:</th><td>(11) 0000-0000</td><th>E-MAIL:</th><td>fiscal@seguradora.example.com</td></tr></table>
          <p class="sec">DESCRIÇÃO DOS SERVIÇOS PRESTADOS</p>
          <table class="itens"><tr><th>CÓDIGO</th><th>DESCRIÇÃO DOS PRODUTOS</th><th>UNIDADE</th><th>QUANTIDADE</th><th>VALOR UNITÁRIO</th><th>VALOR TOTAL</th></tr>
            ${linha(1, "Serviços de manutenção e reparação mecânica", s.valor)}
            ${n ? linha(2, "Peças para reposição", n.valor) : '<tr><td></td><td></td><td></td><td></td><td></td><td></td></tr>'}
            <tr><td></td><td></td><td></td><td></td><td></td><td><span>R$</span><span>-</span></td></tr>
            <tr class="tot"><td colspan="2" class="vazio"></td><th>TOTAL</th><td class="c"><b>${n ? 2 : 1}</b></td><td><span>R$</span><b>${fmtNum(total)}</b></td><td><span>R$</span><b>${fmtNum(total)}</b></td></tr></table>
          <p class="sec">Vencimento</p>
          <table class="venc"><tr><th>Data</th><th>Valor</th><th>Data</th><th>Valor</th></tr><tr><td>${venc.toLocaleDateString("pt-BR")}</td><td>${moeda(total)}</td><td></td><td></td></tr>
            <tr><td colspan="4" class="esq"><b>Forma de pagamento:</b> Depósito bancário<br><b>Dados para pagamento:</b> Beneficiário: Empresa Exemplo Ltda. - Banco Exemplo (000) - Agência: 0000 - Conta Corrente: 00000-0</td></tr></table>
          <table class="obs"><tr><th>OBS:</th><td>${G.escapa(obs(p))}</td></tr></table>
          <p class="demo">Documento de demonstração com dados fictícios.</p>
        </div>`;
    }

    const CSS_DOC = `
      .nd-doc{font-family:Arial,Helvetica,sans-serif;color:#000;font-size:11px;background:#fff;padding:22px 26px;width:760px;margin:0 auto}
      .nd-doc table{width:100%;border-collapse:collapse;margin-bottom:12px}
      .nd-doc td,.nd-doc th{border:1.5px solid #000;padding:4px 6px;text-align:left;vertical-align:middle}
      .nd-doc .cab td{height:96px}.nd-doc .logo{width:34%;text-align:center}.nd-doc .logo span{display:inline-block;border:1px solid #999;padding:8px 18px;color:#777;font-weight:700;font-size:10px}
      .nd-doc .emp{text-align:center;line-height:1.5}.nd-doc .emp b{font-size:13px}
      .nd-doc .num{width:22%;text-align:center}.nd-doc .num small{display:block;font-weight:700;font-size:9.5px}.nd-doc .num b{display:block;font-size:17px;margin:4px 0 8px}.nd-doc .num b.p{font-size:11px}
      .nd-doc .dest th{width:22%;font-size:10.5px}.nd-doc .tit{border-bottom:2px solid #000;padding-top:30px}
      .nd-doc .sec{font-weight:700;margin:16px 0 6px;font-size:11px}
      .nd-doc .itens th{text-align:center;font-size:10.5px}.nd-doc .itens td{height:22px}.nd-doc .itens td.c{text-align:center}
      .nd-doc .itens td span{display:inline-block}.nd-doc .itens td span:first-child{width:34px}.nd-doc .itens td span:last-child,.nd-doc .itens td b{float:right}
      .nd-doc .itens .vazio{border:0}.nd-doc .venc th,.nd-doc .venc td{text-align:center}.nd-doc .venc td.esq{text-align:left;line-height:1.7}
      .nd-doc .obs th{width:46px;vertical-align:top;border-right:0}.nd-doc .obs td{height:90px;vertical-align:top;border-left:0;line-height:1.5}
      .nd-doc .demo{color:#999;font-size:9.5px;text-align:center;margin:8px 0 0}
      @media print{@page{size:A4;margin:10mm}body{margin:0}.nd-doc{width:auto;padding:0}}`;

    function abreDocumento(p, aprendeu) {
      const fundo = el("div", { class: "nd__doc-fundo" });
      const papel = el("div", { class: "nd__papel", html: `<style>${CSS_DOC}</style>` + htmlND(p) });
      const imprimir = el("button", { class: "nd__bt nd__bt--forte", onclick: () => imprime(p) }, "🖨 Salvar em PDF");
      const fechar = el("button", { class: "nd__bt", onclick: () => fundo.remove() }, "Fechar");
      fundo.append(
        el("div", { class: "nd__doc-barra" },
          el("b", {}, `ND ${String(p.id).padStart(9, "0")}.pdf`),
          aprendeu.length ? el("span", { class: "nd__aprendeu" }, "🧠 Aprendi: " + aprendeu.join(" · ")) : null,
          el("span", { style: { flex: 1 } }), imprimir, fechar),
        el("div", { class: "nd__doc-rolagem d-rolagem" }, papel),
      );
      corpo.append(fundo);
    }

    function imprime(p) {
      const fr = el("iframe", { style: { position: "fixed", width: "0", height: "0", border: "0", left: "-9999px" } });
      document.body.append(fr);
      const d = fr.contentDocument;
      d.open();
      d.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>ND ${p.id}</title><style>${CSS_DOC}</style></head><body>${htmlND(p)}</body></html>`);
      d.close();
      setTimeout(() => { fr.contentWindow.focus(); fr.contentWindow.print(); setTimeout(() => fr.remove(), 1500); }, 250);
    }

    /* ---------- memória */
    function desenhaMemoria() {
      const m = memoria.get();
      area.replaceChildren(
        el("div", { class: "nd__topo" }, el("div", {}, el("h3", {}, "O que o ND Maker já aprendeu"), el("small", {}, "Ele guarda como a equipe escreve o nome de cada oficina (pelo CNPJ) e o veículo de cada placa."))),
        el("div", { class: "nd__mem" },
          el("table", { class: "nd__tabela" }, el("tr", {}, el("th", {}, "CNPJ"), el("th", {}, "Nome da oficina")),
            Object.entries(m.oficinas).map(([c, n]) => el("tr", {}, el("td", { class: "mono" }, c), el("td", {}, n)))),
          el("table", { class: "nd__tabela" }, el("tr", {}, el("th", {}, "Placa"), el("th", {}, "Veículo")),
            Object.entries(m.placas).map(([c, n]) => el("tr", {}, el("td", { class: "mono" }, c), el("td", {}, n)))),
        ),
        el("p", { class: "nd__dica" }, "Corrija um nome numa ND e gere: na próxima pasta com o mesmo CNPJ, o campo já vem certo e em branco (confiança alta)."),
      );
    }

    /* ---------- lote */
    async function lote() {
      trocaAba("notas");
      const fila = estado.pastas.filter((p) => p.status !== "gerada");
      if (!fila.length) { toast("Todas as NDs desta demonstração já foram geradas."); return; }
      const box = el("div", { class: "nd__lote" }, el("h3", {}, "Gerando em lote"), el("div", { class: "nd__lote-lista" }));
      area.replaceChildren(box);
      const listaL = box.querySelector(".nd__lote-lista");
      let geradas = 0, paradas = 0;
      for (const p of fila) {
        const barra = el("i");
        const linha = el("div", { class: "nd__lote-l" }, el("b", {}, `ND ${p.id}`), el("div", { class: "nd__lote-barra" }, barra), el("span", { class: "nd__lote-res" }, "lendo…"));
        listaL.append(linha);
        estado.sel = p; desenhaLista();
        for (let i = 1; i <= 10; i++) { barra.style.width = i * 10 + "%"; await G.espera(p.digitalizada ? 110 : 60); }
        estado.lidas[p.id] = true;
        aplicaMemoria(p);
        const ok = verificacoes(p).every(([o]) => o);
        if (ok) { p.status = "gerada"; geradas++; linha.querySelector(".nd__lote-res").replaceChildren(el("span", { class: "d-badge d-badge--ok" }, "ND gerada")); }
        else {
          p.status = "conferir"; paradas++;
          const motivo = verificacoes(p).find(([o]) => !o)[1];
          const curto = motivo.includes("≠") ? "total diferente do comprovante" : motivo.includes("Chave") ? "chave de acesso inválida" : motivo.includes("oficina") ? "falta o nome da oficina" : "falta o veículo";
          linha.querySelector(".nd__lote-res").replaceChildren(el("span", { class: "d-badge d-badge--alerta", title: motivo }, "parou: " + curto));
        }
        desenhaLista();
      }
      estado.sel = null;
      desenhaLista();
      box.append(el("p", { class: "nd__dica" }, `${geradas} ND(s) gerada(s). ${paradas ? paradas + " ficaram para conferir: o lote nunca gera uma ND com problema sem você ver." : ""}`));
      status(`Lote concluído: ${geradas} gerada(s), ${paradas} para conferir.`);
      api.feito(5);
    }

    corpo.querySelector(".nd__barra").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.aba) return trocaAba(b.dataset.aba);
      if (b.dataset.acao === "lote") return lote();
      if (b.dataset.acao === "abrir") { estado.sel = estado.pastas.find((p) => p.status !== "gerada") || estado.pastas[0]; trocaAba("notas"); desenhaLista(); return; }
      if (b.dataset.acao === "varias") { toast("No programa, você escolhe várias pastas de uma vez. Aqui, todas já estão abertas na lista."); }
    });

    desenhaLista();
    desenhaVazio();
  }

  Demos.registrar("ndmaker", {
    titulo: "ND Maker — Car10",
    icone: "ND",
    cor: "#ff4d4d",
    moldura: "win",
    montar,
    resetar() { memoria.reset(); },
    roteiro: [
      "Abra a ND 1660 e clique em Ler notas",
      "Veja os campos coloridos pela confiança",
      "Gere a ND e salve em PDF",
      "Na ND 1661 o OCR errou a chave: compare com a nota escaneada e corrija",
      "Na ND 1663, escreva o nome da oficina e gere: ele aprende",
      "Clique em Gerar em lote",
    ],
    sobre: "No programa de verdade, ele lê os PDFs da pasta, usa o OCR do Windows nas notas escaneadas e grava o PDF da ND (e o .xlsx, se pedir).",
  });
})();
