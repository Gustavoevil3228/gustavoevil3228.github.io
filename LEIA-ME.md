# Portfólio do Gustavo

Site-portfólio com 4 sites e 5 sistemas funcionando, cada sistema na sua própria página.
HTML, CSS e JavaScript puros: não precisa instalar nada.

## Abrir

Dê dois cliques no `index.html`. Abre no navegador e funciona sem servidor.
Só as fontes e a prévia ao vivo do Por Amor precisam de internet.

## Páginas

| Página | O que tem |
|---|---|
| `index.html` | Início: esfera de pontos, manifesto, portas para Sites e Sistemas, como trabalho, tecnologias e contato |
| `sites.html` | Os 4 sites passando de lado. Cada um com uma "lanterna" para espiar e uma parte para mexer: fachada (Inplak), obra (Provarejo), expositor 3D (Mobile) e quiz (Por Amor) |
| `sistemas.html` | Os 5 sistemas, cada cartão leva para a página dele |
| `sistema-nd-maker.html` | ND Maker |
| `sistema-validacao-prestadores.html` | Validação de Prestadores |
| `sistema-consolidador.html` | Consolidador de Dados |
| `sistema-hub-por-amor.html` | Hub Por Amor (num celular) |
| `sistema-inplak-hub.html` | Inplak Hub |

Entre as páginas há uma cortina animada com o nome de para onde a pessoa está indo.
Cada sistema tem botão de tela cheia, o roteiro "Experimente" e um botão para voltar os dados de exemplo.
Os dados das demonstrações ficam só no navegador de quem está testando.

Para mandar um sistema direto para alguém, mande o link da página dele, por exemplo `sistema-inplak-hub.html`.

## Sobre a prévia dos sites

Os sites da Inplak, da Provarejo e da Mobile se protegem contra aparecer dentro de outro site
(proteção contra "clickjacking"). Por isso, na página de sites, eles mostram a página inteira
rolando sozinha, numa foto feita do site de verdade (`assets/img/sites/*-inteiro.jpg`).
O do Por Amor abre ao vivo. Quando os sites mudarem, tire as fotos de novo.

## Contatos

Abra `assets/js/config.js` e preencha:

```js
whatsapp: "5511999998888",   // só números, com 55 e DDD
email: "voce@exemplo.com",
```

Enquanto estiverem vazios, os botões de WhatsApp e e-mail avisam que falta configurar.

## Publicado (GitHub Pages)

Endereço: https://gustavoevil3228.github.io/
Repositório: https://github.com/Gustavoevil3228/gustavoevil3228.github.io

Para atualizar depois de mudar algo, abra o PowerShell nesta pasta e rode:

```
git add -A
git commit -m "o que mudou"
git push
```

Em um ou dois minutos a versão nova está no ar. Lembre de aumentar o `?v=` (veja abaixo).

## Estrutura

```
*.html                       as páginas
assets/css/base.css          visual geral e animações
assets/css/paginas.css       cortina, topo das páginas, portas e página de sistema
assets/css/sites.css         vitrines dos sites
assets/css/demos.css         moldura e roteiro dos sistemas
assets/css/d-*.css           visual de cada sistema
assets/js/config.js          seus contatos
assets/js/core.js            menu, cortina, cursor, rolagem e contato (todas as páginas)
assets/js/sites.js           vitrines dos sites
assets/js/sistemas-dados.js  nome, descrição e página de cada sistema
assets/js/pagina-sistemas.js cartões da página de sistemas
assets/js/pagina-sistema.js  monta a página de um sistema
assets/js/demos/janela.js    moldura (Windows, navegador ou celular)
assets/js/demos/*.js         uma demonstração por sistema
assets/js/demos/qr.js        gerador de QR code (do Hub Por Amor)
assets/img/sites/            capas e páginas inteiras dos sites
assets/img/marcas/           logos
```

Quando alterar um CSS ou JS, aumente o número do `?v=` nas páginas para o navegador não usar a versão antiga.
