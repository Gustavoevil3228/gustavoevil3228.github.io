/* =========================================================================
   Demo: Hub Por Amor (PWA da equipe do Por Amor Pet Shop)
   Troque de pessoa para ver tudo atualizar "em tempo real".
   ========================================================================= */
(function () {
  "use strict";
  const { el, toast } = window.G;

  const PESSOAS = [
    { id: "ana", nome: "Ana Souza", setor: "RH", cargo: "Gestora do RH", gestor: true, cor: "#e07a5f" },
    { id: "bruno", nome: "Bruno Lima", setor: "T.I.", cargo: "Técnico de T.I.", gestor: true, cor: "#3d5fc4" },
    { id: "carla", nome: "Carla Dias", setor: "Marketing", cargo: "Gestora do Marketing", gestor: true, cor: "#9b5de5" },
    { id: "duda", nome: "Duda Rocha", setor: "Gestão", cargo: "Gestora geral", gestor: true, geral: true, cor: "#0d2d80" },
    { id: "edu", nome: "Eduardo Melo", setor: "Marketing", cargo: "Colaborador", cor: "#2a9d8f" },
  ];
  const TURMA = ["Ana Souza", "Bruno Lima", "Carla Dias", "Duda Rocha", "Eduardo Melo", "Fernanda Alves", "Gabriel Costa", "Helena Prado", "Igor Nunes"];

  function dia(n) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }

  const loja = G.loja("hub-por-amor", () => ({
    chamados: [
      { id: 1, de: "edu", titulo: "Impressora do laboratório não imprime", desc: "Fica na fila e não sai nada.", status: "aberto", resp: null, quem: null, em: Date.now() - 36e5 },
      { id: 2, de: "ana", titulo: "Acesso à planilha da equipe", desc: "Preciso editar a aba de presença.", status: "resolvido", resp: "Liberei o acesso de edição. 😉", quem: "bruno", em: Date.now() - 864e5 },
    ],
    avisos: [
      { id: 1, de: "duda", publico: "Todos", texto: "Saída técnica ao Parque do Carmo na próxima semana! Tragam a autorização assinada.", resposta: true, lidos: [], cientes: [], em: Date.now() - 72e5 },
      { id: 2, de: "carla", publico: "Marketing", texto: "Gravação dos stories na quinta. Quem puder, traga o uniforme.", resposta: false, lidos: [], cientes: [], em: Date.now() - 18e5 },
    ],
    sugestoes: [
      { id: 1, de: "edu", setor: "D. Social", texto: "Visita a uma ONG de resgate de gatos", apoios: ["carla", "ana"], resposta: null },
      { id: 2, de: "ana", setor: "Marketing", texto: "Série de posts \"antes e depois\" do banho", apoios: ["duda"], resposta: "Amamos! Entra no calendário de posts." },
    ],
    metas: [
      { id: 1, nome: "Seguidores no Instagram", alvo: 500, atual: 320, acoes: [["Sorteio de brinde", 80], ["Collab com ONG", 40]] },
      { id: 2, nome: "Posts no mês", alvo: 12, atual: 7, acoes: [] },
    ],
    posts: [
      { id: 1, titulo: "Dica: escovação de dentes", etapa: 0 },
      { id: 2, titulo: "Bastidores do banho", etapa: 1 },
      { id: 3, titulo: "Adote o Paçoca 🐶", etapa: 2 },
      { id: 4, titulo: "Quiz: qual pet combina?", etapa: 3 },
    ],
    presenca: {},
    diarios: { "Ana Souza": 2, "Bruno Lima": 2, "Carla Dias": 1, "Duda Rocha": 2, "Eduardo Melo": 1, "Fernanda Alves": 1, "Gabriel Costa": 2, "Helena Prado": 1, "Igor Nunes": 1 },
    faltouHoje: [],
    eu: null,
    vistos: { ch2: 1 },
  }));

  let st = null;
  let api = null;
  const salva = () => loja.set(st);
  // append que aceita listas (o append nativo transformaria a lista em texto)
  const add = (alvo, ...xs) => alvo.append(...xs.flat(Infinity).filter((x) => x != null && x !== false));
  const eu = () => PESSOAS.find((p) => p.id === st.eu);
  const pessoa = (id) => PESSOAS.find((p) => p.id === id) || { nome: id, cor: "#999" };
  const iniciais = (n) => n.split(" ").map((x) => x[0]).slice(0, 2).join("");
  const avatar = (p, tam = 32) => el("span", { class: "hp-av", style: { background: p.cor, width: tam + "px", height: tam + "px", fontSize: tam * 0.38 + "px" } }, iniciais(p.nome));
  const tempo = (t) => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? "agora" : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : `há ${Math.round(m / 1440)} d`; };

  function avisosNaoLidos() {
    const p = eu();
    return st.avisos.filter((a) => (a.publico === "Todos" || a.publico === p.setor) && !a.lidos.includes(p.id) && a.de !== p.id).length;
  }

  function montar(corpo, a) {
    api = a;
    st = loja.get();
    corpo.classList.add("d-hpa");
    if (!st.eu) telaEntrar(corpo);
    else app(corpo, "inicio");
  }

  /* ------------------------------------------------ entrar */
  function telaEntrar(corpo) {
    corpo.replaceChildren(el("div", { class: "hp-entrar" },
      el("img", { src: "assets/img/marcas/poramor.png", alt: "Por Amor Pet Shop", class: "hp-entrar__logo" }),
      el("h2", {}, "Hub Por Amor"),
      el("p", {}, "Entre como alguém da equipe. Cada pessoa vê o próprio setor."),
      el("div", { class: "hp-entrar__lista" }, PESSOAS.map((p) => el("button", { class: "hp-entrar__p", onclick: () => { st.eu = p.id; salva(); api.feito(0); app(corpo, "inicio"); toast(`Entrou como ${p.nome} (${p.setor}).`); } },
        avatar(p, 38), el("span", {}, el("b", {}, p.nome), el("small", {}, p.cargo)), el("i", {}, "›")))),
      el("small", { class: "hp-entrar__nota" }, "No Hub de verdade o login é pelo Supabase e o RH aprova cada cadastro."),
    ));
  }

  /* ------------------------------------------------ casca do app */
  function app(corpo, tela) {
    const p = eu();
    const setorAba = p.setor === "T.I." ? ["ti", "🛠", "Fila T.I."] : p.setor === "RH" ? ["rh", "👥", "RH"] : p.setor === "Marketing" ? ["mkt", "📣", "Marketing"] : ["painel", "📊", "Gestão"];
    const abas = [["inicio", "🏠", "Início"], ["chamados", "🎫", "Chamados"], setorAba, ["sugestoes", "💡", "Sugestões"]];
    const naoLidos = avisosNaoLidos();
    const sino = el("button", { class: "hp-sino" + (naoLidos ? " tem" : ""), "aria-label": "Avisos", onclick: () => app(corpo, "avisos") }, "🔔", naoLidos ? el("b", {}, naoLidos) : null);
    const quem = el("button", { class: "hp-quem", onclick: () => trocaPessoa(corpo) }, avatar(p, 30));
    const conteudo = el("main", { class: "hp-tela d-rolagem" });
    corpo.replaceChildren(
      el("header", { class: "hp-topo" }, el("img", { src: "assets/img/marcas/poramor.png", alt: "", class: "hp-topo__logo" }), el("span", { class: "hp-topo__nome" }, "Hub"), el("span", { style: { flex: 1 } }), sino, quem),
      conteudo,
      el("nav", { class: "hp-abas" }, abas.map(([id, ic, t]) => el("button", { class: tela === id ? "is-on" : "", onclick: () => app(corpo, id) }, el("span", {}, ic), t))),
    );
    const telas = { inicio: telaInicio, chamados: telaChamados, avisos: telaAvisos, ti: telaFilaTI, rh: telaRH, mkt: telaMarketing, painel: telaPainel, sugestoes: telaSugestoes };
    (telas[tela] || telaInicio)(conteudo, () => app(corpo, tela), corpo);
  }

  function trocaPessoa(corpo) {
    const fundo = el("div", { class: "hp-folha-fundo", onclick: (e) => { if (e.target === fundo) fundo.remove(); } });
    fundo.append(el("div", { class: "hp-folha" },
      el("b", {}, "Trocar de pessoa"),
      el("p", {}, "Abra um chamado como uma pessoa e resolva como a T.I.: tudo atualiza na hora para os dois."),
      PESSOAS.map((p) => el("button", { class: "hp-entrar__p" + (p.id === st.eu ? " is-eu" : ""), onclick: () => {
        const antes = st.eu;
        st.eu = p.id; salva(); fundo.remove(); app(corpo, "inicio");
        if (antes !== p.id) { api.feito(1); notificacoesPendentes(); }
      } }, avatar(p, 34), el("span", {}, el("b", {}, p.nome), el("small", {}, p.cargo)), p.id === st.eu ? el("i", {}, "✓") : el("i", {}, "›"))),
      el("button", { class: "hp-link", onclick: () => { st.eu = null; salva(); fundo.remove(); telaEntrar(corpo); } }, "Sair"),
    ));
    corpo.append(fundo);
  }

  function notificacoesPendentes() {
    const p = eu();
    const meus = st.chamados.filter((c) => c.de === p.id && c.status === "resolvido" && !st.vistos["ch" + c.id]);
    meus.forEach((c) => { st.vistos["ch" + c.id] = 1; });
    salva();
    if (meus.length) setTimeout(() => toast(`🔔 A T.I. resolveu: "${meus[0].titulo}"`), 400);
  }

  const titulo = (t, sub) => el("div", { class: "hp-titulo" }, el("h3", {}, t), sub ? el("small", {}, sub) : null);

  /* ------------------------------------------------ início */
  function telaInicio(c) {
    const p = eu();
    const hoje = new Date();
    const saida = dia(5);
    const faltam = 5;
    const meus = st.chamados.filter((x) => x.de === p.id);
    const dias = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - d.getDay() + i); return d; });
    add(c, 
      el("div", { class: "hp-ola d-entra" }, el("small", {}, hoje.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })), el("h2", {}, `Olá, ${p.nome.split(" ")[0]}!`), el("span", { class: "hp-chip" }, `${p.cargo} · ${p.setor}`)),
      el("section", { class: "hp-card hp-card--aula d-entra" },
        el("small", {}, "PRÓXIMA AULA · sexta, 9h"),
        el("b", {}, "Banho e tosa: técnicas e segurança"),
        el("ul", { class: "hp-check" }, ["Trazer avental", "Revisar o POP de banho", "Fotos para o Marketing"].map((t) => {
          const cb = el("input", { type: "checkbox" });
          return el("li", {}, el("label", {}, cb, t));
        })),
      ),
      el("section", { class: "hp-card d-entra" },
        el("div", { class: "hp-semana" }, dias.map((d) => el("span", { class: (d.toDateString() === hoje.toDateString() ? "is-hoje " : "") + (d.getDay() === 5 ? "tem" : "") }, el("small", {}, "DSTQQSS"[d.getDay()]), d.getDate()))),
        el("div", { class: "hp-evento" }, el("span", { class: "hp-evento__cont" }, el("b", {}, faltam), "dias"), el("div", {}, el("b", {}, "Saída técnica: Parque do Carmo"), el("small", {}, `${G.data(saida + "T12:00")} · D. Social`), el("span", { class: "d-badge d-badge--alerta" }, "falta entregar sua autorização"))),
      ),
      el("section", { class: "hp-card d-entra" },
        el("div", { class: "hp-card__cab" }, el("b", {}, "Meus chamados"), el("span", { class: "hp-mini" }, meus.length)),
        meus.length ? meus.slice(-3).reverse().map((ch) => el("div", { class: "hp-linha" }, el("span", {}, ch.titulo), statusChamado(ch))) : el("p", { class: "hp-vazio" }, "Nenhum chamado. Tudo funcionando! 🐾"),
      ),
    );
  }

  function statusChamado(ch) {
    const m = { aberto: ["d-badge--alerta", "aberto"], andamento: ["d-badge--info", "em andamento"], resolvido: ["d-badge--ok", "resolvido"] }[ch.status];
    return el("span", { class: "d-badge " + m[0] }, m[1]);
  }

  /* ------------------------------------------------ chamados */
  function telaChamados(c, refaz) {
    const p = eu();
    const meus = st.chamados.filter((x) => x.de === p.id).reverse();
    const tit = el("input", { class: "hp-inp", placeholder: "O que aconteceu?", maxlength: 60 });
    const desc = el("textarea", { class: "hp-inp", rows: 2, placeholder: "Detalhes (opcional)" });
    const enviar = el("button", { class: "hp-bt" }, "Abrir chamado");
    enviar.addEventListener("click", () => {
      if (!tit.value.trim()) { tit.focus(); return toast("Escreva o problema."); }
      st.chamados.push({ id: Date.now(), de: p.id, titulo: tit.value.trim(), desc: desc.value.trim(), status: "aberto", resp: null, quem: null, em: Date.now() });
      salva(); api.feito(2);
      toast(p.setor === "T.I." ? "Chamado aberto." : "Chamado aberto. Agora troque para o Bruno (T.I.) e atenda!");
      refaz();
    });
    add(c, 
      titulo("Chamados", "Peça ajuda para a T.I. e acompanhe"),
      el("section", { class: "hp-card" }, tit, desc, enviar),
      meus.map((ch) => el("section", { class: "hp-card hp-chamado d-entra" },
        el("div", { class: "hp-card__cab" }, el("b", {}, ch.titulo), statusChamado(ch)),
        ch.desc ? el("p", {}, ch.desc) : null,
        ch.quem ? el("small", { class: "hp-sub" }, `Atendido por ${pessoa(ch.quem).nome} · ${tempo(ch.em)}`) : el("small", { class: "hp-sub" }, tempo(ch.em)),
        ch.resp ? el("div", { class: "hp-resposta" }, ch.resp) : null,
      )),
    );
  }

  /* ------------------------------------------------ fila da T.I. */
  function telaFilaTI(c, refaz) {
    const p = eu();
    const ordem = { aberto: 0, andamento: 1, resolvido: 2 };
    const fila = [...st.chamados].sort((a, b) => ordem[a.status] - ordem[b.status] || b.em - a.em);
    add(c, 
      titulo("Fila da T.I.", `${st.chamados.filter((x) => x.status !== "resolvido").length} para atender`),
      fila.map((ch) => {
        const card = el("section", { class: "hp-card hp-chamado d-entra" },
          el("div", { class: "hp-card__cab" }, el("b", {}, ch.titulo), statusChamado(ch)),
          el("small", { class: "hp-sub" }, `${pessoa(ch.de).nome} · ${pessoa(ch.de).setor} · ${tempo(ch.em)}`),
          ch.desc ? el("p", {}, ch.desc) : null,
        );
        if (ch.status === "aberto") card.append(el("button", { class: "hp-bt hp-bt--sec", onclick: () => { ch.status = "andamento"; ch.quem = p.id; salva(); refaz(); } }, "Assumir"));
        else if (ch.status === "andamento") {
          const r = el("input", { class: "hp-inp", placeholder: "Resposta para quem abriu" });
          card.append(r, el("button", { class: "hp-bt", onclick: () => {
            ch.status = "resolvido"; ch.resp = r.value.trim() || "Resolvido! Qualquer coisa, reabra o chamado."; salva(); api.feito(3);
            toast(`${pessoa(ch.de).nome} vai ver na hora que foi resolvido.`); refaz();
          } }, "Resolver"));
        } else card.append(el("div", { class: "hp-resposta" }, ch.resp), el("button", { class: "hp-link", onclick: () => { ch.status = "andamento"; salva(); refaz(); } }, "Reabrir"));
        return card;
      }),
    );
  }

  /* ------------------------------------------------ avisos */
  function telaAvisos(c, refaz) {
    const p = eu();
    const meus = st.avisos.filter((a) => a.publico === "Todos" || a.publico === p.setor || a.de === p.id).sort((a, b) => b.em - a.em);
    // abrir o mural marca como lido
    meus.forEach((a) => { if (!a.lidos.includes(p.id)) a.lidos.push(p.id); });
    salva();
    add(c, titulo("Avisos", "O sino mostra quantos são novos para você"));
    if (p.gestor) {
      const txt = el("textarea", { class: "hp-inp", rows: 2, placeholder: "Escreva um aviso para a equipe" });
      const pub = el("select", { class: "hp-inp" }, (p.geral ? ["Todos", "RH", "T.I.", "Marketing"] : [p.setor, "Todos"]).map((o) => el("option", {}, o)));
      const pede = el("input", { type: "checkbox" });
      add(c, el("section", { class: "hp-card" }, txt, el("div", { class: "hp-linha" }, pub, el("label", { class: "hp-tog" }, pede, "pedir resposta")),
        el("button", { class: "hp-bt", onclick: () => {
          if (!txt.value.trim()) return txt.focus();
          st.avisos.push({ id: Date.now(), de: p.id, publico: pub.value, texto: txt.value.trim(), resposta: pede.checked, lidos: [p.id], cientes: [], em: Date.now() });
          salva(); api.feito(4);
          toast(`Aviso publicado para ${pub.value}. O sino de quem recebe já acendeu.`); refaz();
        } }, "Publicar")));
    }
    meus.forEach((a) => {
      const autor = pessoa(a.de);
      const card = el("section", { class: "hp-card hp-aviso d-entra" },
        el("div", { class: "hp-card__cab" }, el("span", { class: "hp-autor" }, avatar(autor, 26), el("b", {}, autor.nome)), el("span", { class: "d-badge d-badge--info" }, a.publico)),
        el("p", {}, a.texto), el("small", { class: "hp-sub" }, tempo(a.em)));
      if (a.resposta) {
        const ciente = a.cientes.includes(p.id);
        card.append(el("div", { class: "hp-linha" },
          el("small", { class: "hp-sub" }, `${a.cientes.length} ciente(s)`),
          a.de === p.id ? null : el("button", { class: "hp-bt hp-bt--sec" + (ciente ? " is-on" : ""), disabled: ciente, onclick: () => { a.cientes.push(p.id); salva(); refaz(); } }, ciente ? "Ciente ✓" : "Estou ciente")));
      }
      add(c, card);
    });
  }

  /* ------------------------------------------------ RH: presença e diário de bordo */
  function telaRH(c, refaz) {
    const hoje = G.hoje();
    st.presenca[hoje] = st.presenca[hoje] || {};
    const pres = st.presenca[hoje];
    // vez do diário: quem fez MENOS; no empate, ordem de chamada (alfabética). Quem faltou hoje passa a vez.
    const fila = [...TURMA].sort((a, b) => st.diarios[a] - st.diarios[b] || a.localeCompare(b, "pt-BR"));
    if (st.faltouHoje.length >= TURMA.length) st.faltouHoje = [];
    const daVez = fila.find((n) => !st.faltouHoje.includes(n));
    add(c, 
      titulo("RH", "Presença de hoje e diário de bordo"),
      el("section", { class: "hp-card" },
        el("div", { class: "hp-card__cab" }, el("b", {}, "Diário de bordo"), el("small", { class: "hp-sub" }, "vez de quem fez menos")),
        el("div", { class: "hp-vez" }, el("small", {}, "HOJE É A VEZ DE"), el("b", {}, daVez || "—")),
        el("div", { class: "hp-linha" },
          el("button", { class: "hp-bt", onclick: () => { st.diarios[daVez]++; st.faltouHoje = []; salva(); api.feito(5); toast(`${daVez} fez o diário. A fila andou.`); refaz(); } }, "Fez o diário"),
          el("button", { class: "hp-bt hp-bt--sec", onclick: () => { st.faltouHoje.push(daVez); salva(); toast(`${daVez} faltou: a vez passa para o próximo e volta para ela na próxima aula.`); refaz(); } }, "Faltou")),
        el("ol", { class: "hp-fila" }, fila.map((n) => el("li", { class: (n === daVez ? "is-vez " : "") + (st.faltouHoje.includes(n) ? "faltou" : "") }, el("span", {}, n), el("small", {}, `${st.diarios[n]} diário(s)`)))),
      ),
      el("section", { class: "hp-card" },
        el("div", { class: "hp-card__cab" }, el("b", {}, "Presença de hoje"), el("small", { class: "hp-sub" }, `${Object.values(pres).filter((v) => v !== "falta").length}/${TURMA.length} presentes`)),
        TURMA.map((n) => el("div", { class: "hp-pres" }, el("span", {}, n),
          el("div", { class: "hp-pres__bts" }, [["ok", "✓"], ["atraso", "⏰"], ["falta", "✗"]].map(([v, ic]) => el("button", { class: "hp-pres__b " + v + (pres[n] === v ? " is-on" : ""), title: v, onclick: () => { pres[n] = v; salva(); refaz(); } }, ic))))),
      ),
    );
  }

  /* ------------------------------------------------ Marketing: metas e posts */
  function telaMarketing(c, refaz) {
    const etapas = ["Ideia", "Produção", "Aprovado", "Publicado"];
    add(c, titulo("Marketing", "Metas com % automática e calendário de posts"));
    st.metas.forEach((m) => {
      const pct = Math.min(100, Math.round((m.atual / m.alvo) * 100));
      const nome = el("input", { class: "hp-inp", placeholder: "Nova ação (ex.: live com veterinária)" });
      const qtd = el("input", { class: "hp-inp hp-inp--num", type: "number", value: 25, min: 1 });
      add(c, el("section", { class: "hp-card" },
        el("div", { class: "hp-card__cab" }, el("b", {}, m.nome), el("b", { class: "hp-pct" }, pct + "%")),
        el("div", { class: "hp-barra" }, el("i", { style: { width: pct + "%" } })),
        el("small", { class: "hp-sub" }, `${m.atual} de ${m.alvo}`),
        m.acoes.length ? el("ul", { class: "hp-acoes" }, m.acoes.map(([n, v]) => el("li", {}, n, el("b", {}, "+" + v)))) : null,
        el("div", { class: "hp-linha" }, nome, qtd, el("button", { class: "hp-bt", onclick: () => {
          if (!nome.value.trim()) return nome.focus();
          m.acoes.push([nome.value.trim(), +qtd.value || 0]); m.atual += +qtd.value || 0; salva(); api.feito(5); refaz();
        } }, "+")),
      ));
    });
    add(c, el("section", { class: "hp-card" },
      el("div", { class: "hp-card__cab" }, el("b", {}, "Calendário de posts"), el("small", { class: "hp-sub" }, "toque para avançar")),
      el("div", { class: "hp-kanban" }, etapas.map((e, i) => el("div", { class: "hp-kanban__col" }, el("small", {}, e),
        st.posts.filter((p) => p.etapa === i).map((p) => el("button", { class: "hp-post", onclick: () => { p.etapa = (p.etapa + 1) % 4; salva(); refaz(); } }, p.titulo))))),
    ));
  }

  /* ------------------------------------------------ Gestão: resumo */
  function telaPainel(c) {
    const abertos = st.chamados.filter((x) => x.status !== "resolvido").length;
    const resolvidos = st.chamados.length - abertos;
    const pres = st.presenca[G.hoje()] || {};
    const presentes = Object.values(pres).filter((v) => v !== "falta").length;
    const max = Math.max(1, abertos, resolvidos);
    add(c, 
      titulo("Resumo da gestão", "Gráficos que só gestores veem"),
      el("section", { class: "hp-card hp-kpis" },
        el("div", {}, el("b", {}, abertos), el("small", {}, "chamados abertos")),
        el("div", {}, el("b", {}, resolvidos), el("small", {}, "resolvidos")),
        el("div", {}, el("b", {}, st.sugestoes.length), el("small", {}, "sugestões")),
        el("div", {}, el("b", {}, presentes + "/" + TURMA.length), el("small", {}, "presentes hoje")),
      ),
      el("section", { class: "hp-card" }, el("b", {}, "Chamados da T.I."),
        el("div", { class: "hp-graf" }, [["Abertos", abertos, "#d9822b"], ["Resolvidos", resolvidos, "#146c3a"]].map(([n, v, cor]) => el("div", { class: "hp-graf__b" }, el("i", { style: { height: (v / max) * 100 + "%", background: cor } }), el("small", {}, `${n} (${v})`))))),
      el("section", { class: "hp-card" }, el("b", {}, "Metas do Marketing"), st.metas.map((m) => { const pct = Math.min(100, Math.round((m.atual / m.alvo) * 100)); return el("div", { class: "hp-meta-mini" }, el("small", {}, m.nome), el("div", { class: "hp-barra" }, el("i", { style: { width: pct + "%" } })), el("b", {}, pct + "%")); })),
    );
  }

  /* ------------------------------------------------ sugestões */
  function telaSugestoes(c, refaz) {
    const p = eu();
    const txt = el("input", { class: "hp-inp", placeholder: "Sua sugestão", maxlength: 80 });
    const setor = el("select", { class: "hp-inp" }, ["Marketing", "RH", "T.I.", "D. Social", "D. Cultural"].map((o) => el("option", {}, o)));
    add(c, 
      titulo("Sugestões da turma", "Apoie com 👍. O setor responde."),
      el("section", { class: "hp-card" }, txt, el("div", { class: "hp-linha" }, setor, el("button", { class: "hp-bt", onclick: () => {
        if (!txt.value.trim()) return txt.focus();
        st.sugestoes.unshift({ id: Date.now(), de: p.id, setor: setor.value, texto: txt.value.trim(), apoios: [], resposta: null }); salva(); refaz();
      } }, "Sugerir"))),
      [...st.sugestoes].sort((a, b) => b.apoios.length - a.apoios.length).map((s) => {
        const apoiou = s.apoios.includes(p.id);
        const card = el("section", { class: "hp-card hp-sug d-entra" },
          el("button", { class: "hp-apoio" + (apoiou ? " is-on" : ""), onclick: () => { apoiou ? s.apoios.splice(s.apoios.indexOf(p.id), 1) : s.apoios.push(p.id); salva(); if (!apoiou) api.feito(5); refaz(); } }, "👍", el("b", {}, s.apoios.length)),
          el("div", {}, el("span", { class: "d-badge d-badge--info" }, "para " + s.setor), el("p", {}, s.texto), el("small", { class: "hp-sub" }, "por " + pessoa(s.de).nome),
            s.resposta ? el("div", { class: "hp-resposta" }, el("b", {}, s.setor + ": "), s.resposta) : null));
        if (!s.resposta && (p.setor === s.setor || p.geral)) {
          const r = el("input", { class: "hp-inp", placeholder: "Responder como " + s.setor });
          card.lastChild.append(el("div", { class: "hp-linha" }, r, el("button", { class: "hp-bt hp-bt--sec", onclick: () => { if (!r.value.trim()) return; s.resposta = r.value.trim(); salva(); refaz(); } }, "Responder")));
        }
        return card;
      }),
    );
  }

  Demos.registrar("hubporamor", {
    titulo: "Hub Por Amor",
    cor: "#a9c3ff",
    moldura: "celular",
    montar,
    resetar() { loja.reset(); },
    roteiro: [
      "Entre como alguém da equipe",
      "Toque no seu avatar (canto de cima) e troque de pessoa",
      "Abra um chamado como Ana (RH)",
      "Troque para o Bruno (T.I.), assuma e resolva",
      "Como Duda, publique um aviso e veja o sino dos outros",
      "Use o RH, o Marketing ou apoie uma sugestão",
    ],
    sobre: "O Hub de verdade usa Supabase (login, banco e tempo real) e é um PWA: instala no celular como aplicativo. Aqui os dados ficam só no seu navegador.",
  });
})();
