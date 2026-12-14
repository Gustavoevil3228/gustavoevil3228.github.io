/* =========================================================================
   Demo: Inplak Hub — sistema interno da fábrica (Next.js no original)
   ========================================================================= */
(function () {
  "use strict";
  const { el, toast } = window.G;
  const moeda = G.moeda;

  const SETORES = ["Comercial", "Criação", "Corte CNC", "Serralheria", "Pintura", "Montagem", "Expedição", "Entregue"];
  const FABRICA = ["Corte CNC", "Serralheria", "Pintura", "Montagem"];
  const PERFIS = [
    { id: "marina", nome: "Marina Reis", papel: "Comercial", menu: ["inicio", "projetos", "busca"], cor: "#00AEEF" },
    { id: "rafael", nome: "Rafael Santos", papel: "Produção", menu: ["inicio", "producao"], cor: "#4F8F36" },
    { id: "jorge", nome: "Jorge Almeida", papel: "Motorista", menu: ["inicio", "motoristas"], cor: "#EC008C" },
    { id: "sonia", nome: "Sônia Freitas", papel: "Portaria", menu: ["inicio", "portaria"], cor: "#b8860b" },
    { id: "paulo", nome: "Paulo Mendes", papel: "Diretoria", menu: ["inicio", "operacoes", "projetos", "producao", "motoristas", "portaria"], cor: "#013E69" },
  ];
  const MENU = {
    inicio: ["🏠", "Início"], projetos: ["📁", "Projetos"], producao: ["🏭", "Produção"], motoristas: ["🚚", "Motoristas"],
    portaria: ["🛂", "Portaria"], operacoes: ["📊", "Operações"], busca: ["🔎", "Busca"],
  };
  const ENDERECOS = ["Av. Industrial, 1200 · Santo André/SP", "Rua das Palmeiras, 85 · São Bernardo/SP", "Av. Kennedy, 3400 · São Caetano/SP", "Rua Bahia, 410 · Mauá/SP", "Av. Goiás, 2100 · São Caetano/SP", "Rua Oratório, 990 · Santo André/SP"];

  const diasAtras = (n) => Date.now() - n * 864e5;
  const loja = G.loja("inplak-hub", () => ({
    projetos: [
      { id: "PRJ-0139", cliente: "Mercado Vila Nova", item: "Fachada em ACM com letreiro caixa", valor: 48500, criado: diasAtras(18), prazo: diasAtras(-4), setor: 5, estado: "andamento", end: 0, mov: [] },
      { id: "PRJ-0141", cliente: "Rede Sol Atacadista", item: "Totem de entrada iluminado 6 m", valor: 36200, criado: diasAtras(10), prazo: diasAtras(-12), setor: 3, estado: "chegou", end: 1, mov: [] },
      { id: "PRJ-0142", cliente: "Padaria Trigo de Ouro", item: "Letreiro luminoso + adesivação", valor: 9800, criado: diasAtras(6), prazo: diasAtras(-2), setor: 6, estado: "chegou", end: 2, mov: [] },
      { id: "PRJ-0144", cliente: "Farmácia Bem Estar", item: "Placas de setor e departamento (24 un.)", valor: 7400, criado: diasAtras(4), prazo: diasAtras(-10), setor: 2, estado: "chegou", end: 3, mov: [] },
      { id: "PRJ-0145", cliente: "Hortifruti Verde Vale", item: "Balcão expositor de frutas em MDF", valor: 15900, criado: diasAtras(3), prazo: diasAtras(-15), setor: 1, estado: "andamento", end: 4, mov: [] },
      { id: "PRJ-0146", cliente: "Supermercado Estrela", item: "Comunicação visual interna completa", valor: 62000, criado: diasAtras(1), prazo: diasAtras(-28), setor: 0, estado: "andamento", end: 5, mov: [] },
    ],
    encomendas: [],
    saidas: [{ quem: "Jorge Almeida", motivo: "Entrega PRJ-0137", saiu: diasAtras(0.1), voltou: null }],
    alertas: {},
    tentativas: 0,
    bloqueadoAte: 0,
    eu: null,
    setorProd: "Serralheria",
    seq: 146,
  }));

  let st = null, api = null, corpoRef = null;
  const salva = () => loja.set(st);
  const eu = () => PERFIS.find((p) => p.id === st.eu);
  const perfilPorNome = (n) => PERFIS.find((p) => p.nome === n);
  const iniciais = (n) => n.split(" ").map((x) => x[0]).slice(0, 2).join("");
  const av = (p, t = 30) => el("span", { class: "ih-av", style: { background: p.cor, width: t + "px", height: t + "px", fontSize: t * 0.38 + "px" } }, iniciais(p.nome));
  const quando = (t) => new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

  function movimenta(p, acao, extra = {}) {
    p.mov.push({ setor: SETORES[p.setor], acao, quem: eu()?.nome || "Sistema", em: Date.now(), ...extra });
  }
  function prazoInfo(p) {
    if (p.setor === 7) return { pct: 100, cls: "ok", txt: "entregue" };
    const pct = Math.round(((Date.now() - p.criado) / (p.prazo - p.criado)) * 100);
    const dias = Math.ceil((p.prazo - Date.now()) / 864e5);
    const cls = pct >= 100 ? "atrasado" : pct >= 75 ? "v75" : pct >= 50 ? "v50" : "ok";
    return { pct: Math.min(100, Math.max(2, pct)), cls, txt: pct >= 100 ? `atrasado ${-dias} d` : `${dias} d para o prazo` };
  }

  function montar(corpo, a) {
    api = a; corpoRef = corpo;
    st = loja.get();
    corpo.classList.add("d-ihub");
    st.projetos.forEach((p) => { if (!p.mov.length) p.mov.push({ setor: "Comercial", acao: "Pedido vendido e Ordem de Serviço lida do PDF", quem: "Marina Reis", em: p.criado }); });
    if (!st.eu) telaLogin(); else casca("inicio");
  }

  /* ------------------------------------------------ login com bloqueio */
  function telaLogin() {
    const u = el("input", { class: "ih-inp", placeholder: "usuário", autocomplete: "off" });
    const s = el("input", { class: "ih-inp", type: "password", placeholder: "senha", autocomplete: "off" });
    const msg = el("p", { class: "ih-login__msg" });
    const entrar = el("button", { class: "ih-bt ih-bt--forte" }, "Entrar");
    const usuarios = { comercial: "marina", producao: "rafael", motorista: "jorge", portaria: "sonia", diretoria: "paulo" };
    const tenta = () => {
      if (Date.now() < st.bloqueadoAte) { msg.textContent = `Usuário bloqueado. Tente em ${Math.ceil((st.bloqueadoAte - Date.now()) / 1000)} s.`; return; }
      const id = usuarios[u.value.trim().toLowerCase()];
      if (id && s.value === "inplak") {
        st.tentativas = 0; st.eu = id; salva(); api.feito(0); casca("inicio");
        toast(`Entrou como ${eu().nome} (${eu().papel}).`);
        return;
      }
      st.tentativas++;
      if (st.tentativas >= 5) { st.bloqueadoAte = Date.now() + 30000; st.tentativas = 0; msg.textContent = "5 tentativas erradas: usuário bloqueado por 30 segundos."; api.feito(1); }
      else msg.textContent = `Usuário ou senha incorretos. Restam ${5 - st.tentativas} tentativa(s) antes do bloqueio.`;
      salva();
    };
    entrar.addEventListener("click", tenta);
    s.addEventListener("keydown", (e) => { if (e.key === "Enter") tenta(); });
    corpoRef.replaceChildren(el("div", { class: "ih-login" },
      el("div", { class: "ih-login__lado" }, el("img", { src: "assets/img/marcas/inplak.webp", alt: "Grupo Inplak" }), el("h2", {}, "Inplak Hub"), el("p", {}, "Cada projeto, do pedido do cliente até a assinatura na entrega.")),
      el("div", { class: "ih-login__form" },
        el("h3", {}, "Entrar"),
        u, s, msg, entrar,
        el("div", { class: "ih-login__atalhos" }, el("small", {}, "Contas de demonstração (senha: inplak)"),
          el("div", {}, Object.entries(usuarios).map(([login, id]) => el("button", { class: "ih-chip", onclick: () => { u.value = login; s.value = "inplak"; tenta(); } }, av(PERFIS.find((p) => p.id === id), 20), login)))),
        el("small", { class: "ih-login__nota" }, "Senha com bcrypt, bloqueio após 5 tentativas e troca obrigatória da senha provisória. Tente errar a senha 5 vezes."),
      ),
    ));
  }

  /* ------------------------------------------------ casca */
  function casca(tela) {
    const p = eu();
    const busca = el("input", { class: "ih-busca", placeholder: "Buscar projeto, cliente ou pessoa…" });
    const res = el("div", { class: "ih-busca__res" });
    busca.addEventListener("input", () => {
      const q = busca.value.trim().toLowerCase();
      res.replaceChildren();
      if (!q) return;
      const ps = st.projetos.filter((x) => `${x.id} ${x.cliente} ${x.item}`.toLowerCase().includes(q)).slice(0, 5);
      const pessoas = PERFIS.filter((x) => `${x.nome} ${x.papel}`.toLowerCase().includes(q)).slice(0, 3);
      if (!ps.length && !pessoas.length) res.append(el("div", { class: "ih-busca__vazio" }, "Nada encontrado"));
      ps.forEach((x) => res.append(el("button", { onclick: () => { busca.value = ""; res.replaceChildren(); abreProjeto(x); api.feito(6); } }, el("b", {}, x.id), " " + x.cliente, el("small", {}, SETORES[x.setor]))));
      pessoas.forEach((x) => res.append(el("div", { class: "ih-busca__p" }, av(x, 22), x.nome, el("small", {}, x.papel))));
    });
    const conteudo = el("main", { class: "ih-conteudo d-rolagem" });
    const nAlertas = (st.alertas[p.nome] || []).length;
    corpoRef.replaceChildren(
      el("aside", { class: "ih-lado" },
        el("img", { src: "assets/img/marcas/inplak.webp", alt: "Inplak", class: "ih-lado__logo" }),
        el("nav", {}, p.menu.map((m) => el("button", { class: tela === m ? "is-on" : "", onclick: () => casca(m) }, el("span", {}, MENU[m][0]), MENU[m][1]))),
        el("div", { class: "ih-lado__rodape" }, el("small", {}, "v3.8 · backup ok 03:00")),
      ),
      el("div", { class: "ih-dir" },
        el("header", { class: "ih-topo" },
          el("div", { class: "ih-busca-box" }, busca, res),
          el("button", { class: "ih-sino", title: "Notificações", onclick: () => toast(nAlertas ? "Você tem alertas da portaria." : "Nenhuma notificação nova.") }, "🔔", nAlertas ? el("b", {}, nAlertas) : null),
          el("button", { class: "ih-eu", onclick: trocaPerfil }, av(p), el("span", {}, el("b", {}, p.nome), el("small", {}, p.papel)), "▾"),
        ),
        conteudo,
      ),
    );
    const telas = { inicio: telaInicio, projetos: telaProjetos, producao: telaProducao, motoristas: telaMotoristas, portaria: telaPortaria, operacoes: telaOperacoes, busca: telaBusca };
    (telas[tela] || telaInicio)(conteudo, () => casca(tela));
    verificaAlerta();
  }

  function trocaPerfil() {
    const fundo = el("div", { class: "ih-modal-fundo", onclick: (e) => { if (e.target === fundo) fundo.remove(); } });
    fundo.append(el("div", { class: "ih-modal ih-modal--peq" },
      el("h3", {}, "Trocar de perfil"),
      el("p", { class: "ih-sub" }, "Cada setor vê só o que é dele. A Diretoria vê tudo."),
      PERFIS.map((p) => el("button", { class: "ih-perfil" + (p.id === st.eu ? " is-eu" : ""), onclick: () => { st.eu = p.id; salva(); fundo.remove(); casca("inicio"); api.feito(2); } }, av(p, 34), el("span", {}, el("b", {}, p.nome), el("small", {}, p.papel)))),
      el("button", { class: "ih-link", onclick: () => { st.eu = null; salva(); fundo.remove(); telaLogin(); } }, "Sair de todos os dispositivos"),
    ));
    corpoRef.append(fundo);
  }

  /* alerta da portaria: a tela pisca até a pessoa confirmar */
  function verificaAlerta() {
    const p = eu();
    const lista = st.alertas[p.nome] || [];
    if (!lista.length) return;
    const al = lista[0];
    const fundo = el("div", { class: "ih-alerta" },
      el("div", { class: "ih-alerta__caixa" },
        el("div", { class: "ih-alerta__ico" }, "📦"),
        el("h3", {}, "Chegou uma encomenda para você"),
        el("p", {}, al.desc),
        el("small", {}, `Registrada pela portaria · ${quando(al.em)}`),
        el("button", { class: "ih-bt ih-bt--forte", onclick: () => {
          lista.shift(); const enc = st.encomendas.find((e) => e.id === al.id); if (enc) enc.status = "retirada";
          salva(); fundo.remove(); toast("Confirmado. A portaria vê que você recebeu."); api.feito(4); casca("inicio");
        } }, "Confirmar que vou retirar")),
    );
    corpoRef.append(fundo);
  }

  /* ------------------------------------------------ início */
  function telaInicio(c) {
    const p = eu();
    const meus = p.papel === "Produção" ? st.projetos.filter((x) => SETORES[x.setor] === st.setorProd) : p.papel === "Motorista" ? st.projetos.filter((x) => x.setor === 6) : st.projetos.filter((x) => x.setor < 7);
    const atrasados = st.projetos.filter((x) => ["v75", "atrasado"].includes(prazoInfo(x).cls));
    c.append(
      el("div", { class: "ih-ola" }, el("h2", {}, `Bom dia, ${p.nome.split(" ")[0]}`), el("p", { class: "ih-sub" }, new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }))),
      el("div", { class: "ih-cards3" },
        el("div", { class: "ih-card ih-kpi" }, el("small", {}, p.papel === "Produção" ? `Na fila de ${st.setorProd}` : p.papel === "Motorista" ? "Entregas para fazer" : "Projetos em andamento"), el("b", {}, meus.length)),
        el("div", { class: "ih-card ih-kpi ih-kpi--alerta" }, el("small", {}, "Com prazo apertado (75%+)"), el("b", {}, atrasados.length)),
        el("div", { class: "ih-card ih-kpi" }, el("small", {}, "Encomendas na portaria"), el("b", {}, st.encomendas.filter((e) => e.status === "aguardando").length)),
      ),
      el("section", { class: "ih-card" }, el("h3", {}, "O que é para hoje"),
        meus.length ? el("div", { class: "ih-lista" }, meus.map((x) => linhaProjeto(x))) : el("p", { class: "ih-sub" }, "Nada na sua fila agora.")),
    );
  }

  function linhaProjeto(x) {
    const pr = prazoInfo(x);
    return el("button", { class: "ih-linha", onclick: () => abreProjeto(x) },
      el("b", { class: "ih-id" }, x.id),
      el("span", { class: "ih-linha__txt" }, el("span", {}, x.cliente), el("small", {}, x.item)),
      el("span", { class: "ih-setor" }, SETORES[x.setor]),
      el("span", { class: "ih-prazo ih-prazo--" + pr.cls }, el("i", { style: { width: pr.pct + "%" } }), el("small", {}, pr.txt)),
    );
  }

  /* ------------------------------------------------ projetos (quadro) */
  function telaProjetos(c, refaz) {
    const novo = el("button", { class: "ih-bt ih-bt--forte", onclick: () => novoProjeto(refaz) }, "+ Novo pedido");
    c.append(
      el("div", { class: "ih-cab" }, el("div", {}, el("h2", {}, "Projetos"), el("p", { class: "ih-sub" }, "Cada cartão anda de setor em setor. Barra do prazo: verde, amarela em 50%, laranja em 75%, vermelha atrasado.")), novo),
      el("div", { class: "ih-quadro" }, SETORES.map((s, i) => el("div", { class: "ih-col" },
        el("div", { class: "ih-col__cab" }, el("b", {}, s), el("span", {}, st.projetos.filter((x) => x.setor === i).length)),
        st.projetos.filter((x) => x.setor === i).map((x) => {
          const pr = prazoInfo(x);
          return el("button", { class: "ih-cartao ih-cartao--" + pr.cls, onclick: () => abreProjeto(x) },
            el("b", {}, x.id), el("span", {}, x.cliente), el("small", {}, x.item),
            el("span", { class: "ih-prazo ih-prazo--" + pr.cls }, el("i", { style: { width: pr.pct + "%" } })),
            el("span", { class: "ih-cartao__est" }, { chegou: "📥 chegou", lido: "👀 lido", andamento: "⚙ em andamento", devolvido: "↩ devolvido", parado: "⏸ precisa de algo" }[x.estado] || ""));
        })))),
    );
  }

  function novoProjeto(refaz) {
    const cli = el("input", { class: "ih-inp", placeholder: "Cliente", value: "Empório Bom Sabor" });
    const item = el("input", { class: "ih-inp", placeholder: "O que vai ser feito", value: "Fachada em ACM + letras caixa" });
    const valor = el("input", { class: "ih-inp", type: "number", value: 21500 });
    const prazo = el("input", { class: "ih-inp", type: "number", value: 20 });
    const fundo = el("div", { class: "ih-modal-fundo" });
    fundo.append(el("div", { class: "ih-modal ih-modal--peq" },
      el("h3", {}, "Novo pedido"),
      el("label", {}, el("small", {}, "Cliente"), cli), el("label", {}, el("small", {}, "Item"), item),
      el("div", { class: "ih-2" }, el("label", {}, el("small", {}, "Valor estimado (R$)"), valor), el("label", {}, el("small", {}, "Prazo (dias)"), prazo)),
      el("div", { class: "ih-modal__bts" }, el("button", { class: "ih-bt", onclick: () => fundo.remove() }, "Cancelar"),
        el("button", { class: "ih-bt ih-bt--forte", onclick: () => {
          st.seq++;
          const p = { id: "PRJ-0" + st.seq, cliente: cli.value || "Cliente", item: item.value || "Projeto", valor: +valor.value || 0, criado: Date.now(), prazo: Date.now() + (+prazo.value || 15) * 864e5, setor: 0, estado: "andamento", end: st.seq % ENDERECOS.length, mov: [] };
          movimenta(p, "Pedido do cliente cadastrado");
          st.projetos.push(p); salva(); fundo.remove(); refaz(); toast(`${p.id} criado no Comercial.`);
        } }, "Criar"))));
    corpoRef.append(fundo);
  }

  /* ------------------------------------------------ detalhe do projeto */
  function abreProjeto(x) {
    const pr = prazoInfo(x);
    const fundo = el("div", { class: "ih-modal-fundo", onclick: (e) => { if (e.target === fundo) fundo.remove(); } });
    const p = eu();
    const podeAvancar = ["Comercial", "Diretoria"].includes(p.papel) && x.setor < 2;
    fundo.append(el("div", { class: "ih-modal ih-gaveta" },
      el("div", { class: "ih-cab" }, el("div", {}, el("small", { class: "ih-sub" }, x.id), el("h3", {}, x.cliente), el("p", { class: "ih-sub" }, x.item)), el("button", { class: "ih-x", onclick: () => fundo.remove() }, "✕")),
      el("div", { class: "ih-2" },
        el("div", { class: "ih-info" }, el("small", {}, "Setor atual"), el("b", {}, SETORES[x.setor])),
        p.papel === "Produção" || p.papel === "Motorista" ? el("div", { class: "ih-info" }, el("small", {}, "Valor"), el("b", {}, "— (só Comercial e Financeiro)")) : el("div", { class: "ih-info" }, el("small", {}, "Valor"), el("b", {}, moeda(x.valor))),
        el("div", { class: "ih-info" }, el("small", {}, "Prazo"), el("b", {}, new Date(x.prazo).toLocaleDateString("pt-BR"))),
        el("div", { class: "ih-info" }, el("small", {}, "Andamento do prazo"), el("span", { class: "ih-prazo ih-prazo--" + pr.cls }, el("i", { style: { width: pr.pct + "%" } }), el("small", {}, pr.txt))),
      ),
      el("div", { class: "ih-trilha" }, SETORES.map((s, i) => el("span", { class: i < x.setor ? "feito" : i === x.setor ? "atual" : "" }, s))),
      el("h4", {}, "Controle do movimento"),
      el("ol", { class: "ih-mov" }, [...x.mov].reverse().map((m) => el("li", {}, el("b", {}, m.setor), " · " + m.acao, m.foto ? el("img", { src: m.foto, alt: "foto do motivo" }) : null, el("small", {}, `${m.quem} · ${quando(m.em)}`)))),
      el("div", { class: "ih-modal__bts" },
        el("button", { class: "ih-bt", onclick: () => etiqueta(x) }, "🏷 Etiqueta com QR Code"),
        podeAvancar ? el("button", { class: "ih-bt ih-bt--forte", onclick: () => { movimenta(x, "Concluído e enviado para " + SETORES[x.setor + 1]); x.setor++; x.estado = "chegou"; salva(); fundo.remove(); casca("projetos"); toast(`${x.id} foi para ${SETORES[x.setor]}.`); } }, `Enviar para ${SETORES[x.setor + 1]}`) : null,
      ),
    ));
    corpoRef.append(fundo);
  }

  function etiqueta(x) {
    const qr = window.QR ? QR.qrSvg(`https://hub.inplak.local/projetos/${x.id}`, { rotulo: "QR do projeto " + x.id }) : "";
    const html = `<div class="ih-etq"><div class="ih-etq__txt"><small>GRUPO INPLAK · EXPEDIÇÃO</small><b>${x.id}</b><span>${G.escapa(x.cliente)}</span><span>${G.escapa(x.item)}</span><span>${ENDERECOS[x.end]}</span><em>volume 1/1</em></div><div class="ih-etq__qr">${qr}</div></div>`;
    const fundo = el("div", { class: "ih-modal-fundo", onclick: (e) => { if (e.target === fundo) fundo.remove(); } });
    fundo.append(el("div", { class: "ih-modal ih-modal--peq" }, el("h3", {}, "Etiqueta de expedição"), el("div", { html }), el("p", { class: "ih-sub" }, "Aponte a câmera do celular: o QR abre o projeto no Hub."),
      el("div", { class: "ih-modal__bts" }, el("button", { class: "ih-bt", onclick: () => fundo.remove() }, "Fechar"), el("button", { class: "ih-bt ih-bt--forte", onclick: () => imprime(html, CSS_ETQ) }, "🖨 Imprimir"))));
    corpoRef.append(fundo);
    api.feito(6);
  }
  const CSS_ETQ = `.ih-etq{display:flex;gap:14px;align-items:center;border:2px solid #000;padding:12px;width:420px;font-family:Arial,sans-serif;color:#000;background:#fff}.ih-etq__txt{flex:1;display:grid;gap:3px;font-size:12px}.ih-etq__txt small{font-size:9px;letter-spacing:.1em}.ih-etq__txt b{font-size:26px}.ih-etq__txt em{font-style:normal;font-weight:700;margin-top:4px}.ih-etq__qr{width:120px}.ih-etq__qr svg{width:120px;height:120px}`;

  function imprime(html, css) {
    const fr = el("iframe", { style: { position: "fixed", width: "0", height: "0", border: "0", left: "-9999px" } });
    document.body.append(fr);
    const d = fr.contentDocument;
    d.open(); d.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:20px}${css}</style></head><body>${html}</body></html>`); d.close();
    setTimeout(() => { fr.contentWindow.focus(); fr.contentWindow.print(); setTimeout(() => fr.remove(), 1500); }, 250);
  }

  /* ------------------------------------------------ produção (chão de fábrica) */
  function telaProducao(c, refaz) {
    const sel = el("select", { class: "ih-inp ih-inp--auto" }, FABRICA.map((s) => el("option", { selected: s === st.setorProd }, s)));
    sel.addEventListener("change", () => { st.setorProd = sel.value; salva(); refaz(); });
    const idx = SETORES.indexOf(st.setorProd);
    const fila = st.projetos.filter((x) => x.setor === idx);
    c.append(
      el("div", { class: "ih-cab" }, el("div", {}, el("h2", {}, "Produção"), el("p", { class: "ih-sub" }, "Tela simples, de botões grandes, para usar na fábrica.")), el("label", { class: "ih-setor-sel" }, "Meu setor: ", sel)),
      fila.length ? el("div", { class: "ih-prod" }, fila.map((x) => cartaoProducao(x, refaz))) : el("div", { class: "ih-card ih-vazio" }, `Nada em ${st.setorProd} agora. Troque o setor ali em cima: há projetos na Serralheria, Montagem e Corte CNC.`),
    );
  }
  function cartaoProducao(x, refaz) {
    const proximo = SETORES[x.setor + 1];
    const bts = el("div", { class: "ih-prod__bts" });
    if (x.estado === "chegou" || x.estado === "devolvido") bts.append(el("button", { class: "ih-grande", onclick: () => { x.estado = "lido"; movimenta(x, "Leitura confirmada"); salva(); refaz(); api.feito(3); } }, "👀 Confirmar leitura"));
    else if (x.estado === "lido" || x.estado === "parado") bts.append(el("button", { class: "ih-grande ih-grande--verde", onclick: () => { x.estado = "andamento"; movimenta(x, "Começou"); salva(); refaz(); } }, "▶ Começar"));
    else {
      bts.append(
        el("button", { class: "ih-grande ih-grande--verde", onclick: () => { movimenta(x, `Concluído e enviado para ${proximo}`); x.setor++; x.estado = "chegou"; salva(); toast(`${x.id} foi para ${proximo}. O setor de lá já vê na fila.`); refaz(); api.feito(3); } }, `✓ Concluir e enviar para ${proximo}`),
        el("button", { class: "ih-grande ih-grande--claro", onclick: () => devolver(x, refaz) }, "↩ Devolver (com foto)"),
        el("button", { class: "ih-grande ih-grande--claro", onclick: () => { x.estado = "parado"; movimenta(x, "Preciso de algo: falta chapa de ACM 3 mm (avisado Comercial e Gestão)"); salva(); toast("Comercial e Gestão foram avisados."); refaz(); } }, "✋ Preciso de algo"),
      );
    }
    return el("div", { class: "ih-card ih-prod__card d-entra" },
      el("div", { class: "ih-prod__cab" }, el("b", {}, x.id), el("span", { class: "ih-cartao__est" }, { chegou: "📥 chegou para você", lido: "👀 lido", andamento: "⚙ em andamento", devolvido: "↩ voltou para você", parado: "⏸ esperando material" }[x.estado])),
      el("h3", {}, x.cliente), el("p", { class: "ih-sub" }, x.item), bts);
  }
  function devolver(x, refaz) {
    const motivo = el("input", { class: "ih-inp", value: "Medida da peça diferente do desenho", placeholder: "Motivo" });
    const area = el("div", { class: "ih-foto" }, el("span", {}, "A foto é obrigatória para devolver"));
    let foto = null;
    const tirar = el("button", { class: "ih-bt", onclick: () => { foto = fotoFalsa(x.id); area.replaceChildren(el("img", { src: foto, alt: "foto do problema" })); confirmar.disabled = false; } }, "📷 Tirar foto");
    const confirmar = el("button", { class: "ih-bt ih-bt--forte", disabled: true, onclick: () => {
      const anterior = SETORES[x.setor - 1];
      movimenta(x, `Devolvido para ${anterior}: ${motivo.value}`, { foto });
      x.setor--; x.estado = "devolvido"; salva(); fundo.remove(); toast(`${x.id} voltou para ${anterior}, com a foto.`); refaz();
    } }, "Devolver");
    const fundo = el("div", { class: "ih-modal-fundo" });
    fundo.append(el("div", { class: "ih-modal ih-modal--peq" }, el("h3", {}, `Devolver ${x.id}`), motivo, area, el("div", { class: "ih-modal__bts" }, el("button", { class: "ih-bt", onclick: () => fundo.remove() }, "Cancelar"), tirar, confirmar)));
    corpoRef.append(fundo);
  }
  function fotoFalsa(rotulo) {
    const cv = document.createElement("canvas"); cv.width = 320; cv.height = 200;
    const g = cv.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 320, 200); gr.addColorStop(0, "#6b7b8c"); gr.addColorStop(1, "#2c3640");
    g.fillStyle = gr; g.fillRect(0, 0, 320, 200);
    g.fillStyle = "#c9d3dc"; g.fillRect(60, 50, 200, 90);
    g.strokeStyle = "#ff3b30"; g.lineWidth = 4; g.beginPath(); g.arc(210, 95, 34, 0, 7); g.stroke();
    g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 170, 320, 30);
    g.fillStyle = "#fff"; g.font = "13px monospace"; g.fillText(`${rotulo} · ${new Date().toLocaleString("pt-BR")}`, 8, 190);
    return cv.toDataURL("image/jpeg", 0.8);
  }

  /* ------------------------------------------------ motoristas: entrega com assinatura */
  function telaMotoristas(c, refaz) {
    const entregas = st.projetos.filter((x) => x.setor === 6);
    c.append(el("div", { class: "ih-cab" }, el("div", {}, el("h2", {}, "Entregas"), el("p", { class: "ih-sub" }, "Endereço completo do Comercial, mapa e comprovante assinado na tela do celular."))));
    if (!entregas.length) { c.append(el("div", { class: "ih-card ih-vazio" }, "Nenhuma entrega na Expedição. Conclua um projeto na Montagem (perfil Produção) para ele chegar aqui.")); return; }
    entregas.forEach((x) => c.append(el("div", { class: "ih-card ih-entrega d-entra" },
      mapa(x),
      el("div", { class: "ih-entrega__info" }, el("b", {}, x.id + " · " + x.cliente), el("p", { class: "ih-sub" }, x.item), el("p", {}, "📍 " + ENDERECOS[x.end]),
        el("button", { class: "ih-bt ih-bt--forte", onclick: () => comprovante(x, refaz) }, "✍ Fazer a entrega")),
    )));
  }
  function mapa(x) {
    return el("div", { class: "ih-mapa", html: `
      <svg viewBox="0 0 300 160"><rect width="300" height="160" fill="#e8eef3"/>
      <g stroke="#fff" stroke-width="9"><path d="M0 40 H300"/><path d="M0 118 H300"/><path d="M70 0 V160"/><path d="M190 0 V160"/><path d="M250 0 L120 160"/></g>
      <g fill="#cfe3c4"><rect x="82" y="52" width="96" height="54" rx="4"/><rect x="200" y="128" width="90" height="28" rx="4"/></g>
      <path class="ih-rota" d="M28 118 H70 V40 H190 V118 H262" fill="none" stroke="#00AEEF" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 6"/>
      <circle cx="28" cy="118" r="7" fill="#013E69"/><text x="28" y="121.5" text-anchor="middle" font-size="8" fill="#fff" font-family="Arial">IN</text>
      <g class="ih-pino"><path d="M262 118 c-10 -14 -10 -26 0 -30 c10 4 10 16 0 30z" fill="#EC008C"/><circle cx="262" cy="98" r="4" fill="#fff"/></g>
      <text x="150" y="152" text-anchor="middle" font-size="9" fill="#5B6575" font-family="Arial">${(8 + x.end * 3.4).toFixed(1)} km · ${18 + x.end * 4} min · sem pedágio</text></svg>` });
  }
  function comprovante(x, refaz) {
    const nome = el("input", { class: "ih-inp", placeholder: "Nome de quem recebeu", value: "" });
    const cv = el("canvas", { class: "ih-assina", width: 560, height: 180 });
    let foto = null;
    const areaFoto = el("div", { class: "ih-foto ih-foto--peq" }, el("span", {}, "sem foto"));
    const g = cv.getContext("2d");
    g.lineWidth = 2.6; g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#012640";
    let desenhando = false, rabiscou = false;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (cv.width / r.width), (e.clientY - r.top) * (cv.height / r.height)]; };
    cv.addEventListener("pointerdown", (e) => { desenhando = true; cv.setPointerCapture(e.pointerId); g.beginPath(); g.moveTo(...pos(e)); });
    cv.addEventListener("pointermove", (e) => { if (!desenhando) return; g.lineTo(...pos(e)); g.stroke(); rabiscou = true; });
    cv.addEventListener("pointerup", () => { desenhando = false; });
    const fundo = el("div", { class: "ih-modal-fundo" });
    fundo.append(el("div", { class: "ih-modal" },
      el("div", { class: "ih-cab" }, el("div", {}, el("small", { class: "ih-sub" }, "Comprovante de entrega"), el("h3", {}, `${x.id} · ${x.cliente}`)), el("button", { class: "ih-x", onclick: () => fundo.remove() }, "✕")),
      el("label", {}, el("small", {}, "Recebido por"), nome),
      el("small", { class: "ih-rot" }, "Assinatura (use o mouse ou o dedo)"),
      cv,
      el("div", { class: "ih-linha2" }, el("button", { class: "ih-link", onclick: () => { g.clearRect(0, 0, cv.width, cv.height); rabiscou = false; } }, "limpar assinatura"),
        el("div", { class: "ih-linha2" }, areaFoto, el("button", { class: "ih-bt", onclick: () => { foto = fotoFalsa(x.id + " entregue"); areaFoto.replaceChildren(el("img", { src: foto, alt: "foto da entrega" })); } }, "📷 Foto da entrega"))),
      el("div", { class: "ih-modal__bts" }, el("button", { class: "ih-bt", onclick: () => fundo.remove() }, "Cancelar"),
        el("button", { class: "ih-bt ih-bt--forte", onclick: () => {
          if (!nome.value.trim()) { nome.focus(); return toast("Escreva o nome de quem recebeu."); }
          if (!rabiscou) return toast("Falta a assinatura na tela.");
          const assinatura = cv.toDataURL("image/png");
          movimenta(x, `Entregue. Recebido por ${nome.value.trim()}`, { foto });
          x.setor = 7; x.estado = "entregue"; salva();
          fundo.remove(); api.feito(5); refaz();
          mostraComprovante(x, nome.value.trim(), assinatura, foto);
        } }, "Concluir entrega")),
    ));
    corpoRef.append(fundo);
  }
  const CSS_COMP = `.ih-comp{width:620px;font-family:Arial,sans-serif;color:#111;background:#fff;border:1px solid #ccc;padding:22px}.ih-comp header{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #013E69;padding-bottom:10px;margin-bottom:12px}.ih-comp header b{font-size:18px;color:#013E69}.ih-comp table{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:12px}.ih-comp td{border:1px solid #ddd;padding:6px 8px}.ih-comp td:first-child{width:130px;color:#555}.ih-comp .ass{display:flex;gap:16px;align-items:end}.ih-comp .ass img{max-width:300px;border-bottom:1px solid #333}.ih-comp .foto{width:140px;border-radius:4px}.ih-comp .qr{width:90px;height:90px}.ih-comp small{color:#777}`;
  function mostraComprovante(x, nome, assinatura, foto) {
    const qr = window.QR ? QR.qrSvg(`https://hub.inplak.local/entregas/${x.id}`, { rotulo: "QR do comprovante" }) : "";
    const html = `<div class="ih-comp"><header><b>COMPROVANTE DE ENTREGA</b><div style="width:90px">${qr}</div></header>
      <table><tr><td>Projeto</td><td>${x.id}</td></tr><tr><td>Cliente</td><td>${G.escapa(x.cliente)}</td></tr><tr><td>Item</td><td>${G.escapa(x.item)}</td></tr>
      <tr><td>Endereço</td><td>${ENDERECOS[x.end]}</td></tr><tr><td>Entregue em</td><td>${new Date().toLocaleString("pt-BR")}</td></tr><tr><td>Motorista</td><td>${eu().nome}</td></tr><tr><td>Recebido por</td><td>${G.escapa(nome)}</td></tr></table>
      <div class="ass"><div><img src="${assinatura}" alt="assinatura"><br><small>assinatura de quem recebeu</small></div>${foto ? `<img class="foto" src="${foto}" alt="foto da entrega">` : ""}</div>
      <p><small>Documento de demonstração com dados fictícios.</small></p></div>`;
    const fundo = el("div", { class: "ih-modal-fundo" });
    fundo.append(el("div", { class: "ih-modal" }, el("style", {}, CSS_COMP), el("div", { class: "ih-comp-box", html }),
      el("div", { class: "ih-modal__bts" }, el("button", { class: "ih-bt", onclick: () => fundo.remove() }, "Fechar"), el("button", { class: "ih-bt ih-bt--forte", onclick: () => imprime(html, CSS_COMP) }, "🖨 Imprimir"))));
    corpoRef.append(fundo);
  }

  /* ------------------------------------------------ portaria */
  function telaPortaria(c, refaz) {
    const para = el("select", { class: "ih-inp" }, PERFIS.filter((p) => p.papel !== "Portaria").map((p) => el("option", { value: p.nome }, `${p.nome} (${p.papel})`)));
    const desc = el("input", { class: "ih-inp", value: "Caixa dos Correios: lâmpadas de LED (2 volumes)" });
    c.append(
      el("div", { class: "ih-cab" }, el("div", {}, el("h2", {}, "Portaria"), el("p", { class: "ih-sub" }, "Encomendas, saídas e voltas. Quem recebe é avisado na hora: a tela pisca até a pessoa confirmar."))),
      el("section", { class: "ih-card" }, el("h3", {}, "Registrar encomenda"),
        el("div", { class: "ih-2" }, el("label", {}, el("small", {}, "Para quem"), para), el("label", {}, el("small", {}, "O que chegou"), desc)),
        el("button", { class: "ih-bt ih-bt--forte", onclick: () => {
          const enc = { id: Date.now(), para: para.value, desc: desc.value, em: Date.now(), status: "aguardando" };
          st.encomendas.unshift(enc);
          (st.alertas[para.value] = st.alertas[para.value] || []).push(enc);
          salva(); refaz();
          toast(`Avisado! Troque para ${para.value.split(" ")[0]} e veja a tela piscar.`);
        } }, "Registrar e avisar")),
      el("section", { class: "ih-card" }, el("h3", {}, "Encomendas"),
        st.encomendas.length ? el("table", { class: "ih-tab" }, el("tr", {}, el("th", {}, "Para"), el("th", {}, "O quê"), el("th", {}, "Chegou"), el("th", {}, "Situação")),
          st.encomendas.map((e) => el("tr", {}, el("td", {}, e.para), el("td", {}, e.desc), el("td", {}, quando(e.em)), el("td", {}, el("span", { class: "d-badge " + (e.status === "retirada" ? "d-badge--ok" : "d-badge--alerta") }, e.status === "retirada" ? "confirmada ✓" : "aguardando")))))
          : el("p", { class: "ih-sub" }, "Nenhuma encomenda hoje.")),
      el("section", { class: "ih-card" }, el("h3", {}, "Saídas e voltas"),
        el("table", { class: "ih-tab" }, el("tr", {}, el("th", {}, "Quem"), el("th", {}, "Motivo"), el("th", {}, "Saiu"), el("th", {}, "Voltou")),
          st.saidas.map((s) => el("tr", {}, el("td", {}, s.quem), el("td", {}, s.motivo), el("td", {}, quando(s.saiu)), el("td", {}, s.voltou ? quando(s.voltou) : el("button", { class: "ih-bt ih-bt--peq", onclick: () => { s.voltou = Date.now(); salva(); refaz(); } }, "registrar volta")))))),
    );
  }

  /* ------------------------------------------------ operações (diretoria) */
  function telaOperacoes(c) {
    const andamento = st.projetos.filter((x) => x.setor > 0 && x.setor < 7);
    const atrasados = st.projetos.filter((x) => prazoInfo(x).cls === "atrasado" || prazoInfo(x).cls === "v75");
    const parados = st.projetos.filter((x) => x.estado === "parado" || x.estado === "devolvido");
    const entregues = st.projetos.filter((x) => x.setor === 7);
    const porSetor = SETORES.slice(0, 7).map((s, i) => [s, st.projetos.filter((x) => x.setor === i).length]);
    const max = Math.max(1, ...porSetor.map(([, n]) => n));
    const valorAberto = st.projetos.filter((x) => x.setor < 7).reduce((s, x) => s + x.valor, 0);
    c.append(
      el("div", { class: "ih-cab" }, el("div", {}, el("h2", {}, "Operações e Diretoria"), el("p", { class: "ih-sub" }, "Visão de todos os setores numa tela."))),
      el("div", { class: "ih-cards5" },
        [["Na fila", st.projetos.filter((x) => x.setor === 0).length, ""], ["Em andamento", andamento.length, ""], ["Prazo apertado", atrasados.length, "alerta"], ["Parados/devolvidos", parados.length, "erro"], ["Entregues", entregues.length, "ok"]]
          .map(([t, n, cls]) => el("div", { class: "ih-card ih-kpi ih-kpi--" + cls }, el("small", {}, t), el("b", {}, n)))),
      el("div", { class: "ih-2" },
        el("section", { class: "ih-card" }, el("h3", {}, "Projetos por setor"), el("div", { class: "ih-barras" }, porSetor.map(([s, n]) => el("div", { class: "ih-barra" }, el("span", {}, s), el("i", { style: { "--w": (n / max) * 100 + "%" } }), el("b", {}, n))))),
        el("section", { class: "ih-card" }, el("h3", {}, "Em aberto"), el("p", { class: "ih-valor" }, moeda(valorAberto)), el("p", { class: "ih-sub" }, "Valores e Financeiro só aparecem para a Diretoria e o próprio Financeiro."),
          el("h3", {}, "Atenção"), atrasados.length ? el("div", { class: "ih-lista" }, atrasados.map((x) => linhaProjeto(x))) : el("p", { class: "ih-sub" }, "Tudo dentro do prazo.")),
      ),
    );
    api.feito(2);
  }

  function telaBusca(c) {
    c.append(el("div", { class: "ih-cab" }, el("div", {}, el("h2", {}, "Busca"), el("p", { class: "ih-sub" }, "Use a busca no topo: ela acha projeto, OS, cliente ou pessoa de qualquer tela."))),
      el("section", { class: "ih-card" }, el("h3", {}, "Todos os projetos"), el("div", { class: "ih-lista" }, st.projetos.map((x) => linhaProjeto(x)))));
  }

  Demos.registrar("inplakhub", {
    titulo: "Inplak Hub",
    icone: '<img src="assets/img/marcas/camaleao.webp" alt="">',
    url: "http://hub.inplak.local:3000",
    cor: "#69C202",
    moldura: "navegador",
    montar,
    resetar() { loja.reset(); },
    roteiro: [
      "Entre pelo atalho comercial (ou erre a senha 5 vezes)",
      "Veja o bloqueio depois de 5 tentativas",
      "Troque de perfil no canto de cima (ex.: Diretoria)",
      "Como Produção, confirme, comece e conclua um projeto",
      "Como Portaria, registre uma encomenda para alguém e entre como essa pessoa",
      "Como Motorista, faça uma entrega com assinatura na tela",
      "Busque um cliente no topo e gere a etiqueta com QR Code",
    ],
    sobre: "O Hub de verdade roda num computador da fábrica (Next.js + Prisma), com backup diário, painel de saúde e avisos pelo Telegram.",
  });
})();
