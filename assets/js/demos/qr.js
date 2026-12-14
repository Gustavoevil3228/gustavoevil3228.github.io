/* Gerador de QR code (do Hub Por Amor), adaptado para script comum. */
(function () {
// Gerador de QR code (padrão ISO 18004), sem biblioteca de fora.
// Modo byte (UTF-8), correção de erro nível M, versões 1 a 10 (até 213 bytes),
// o que sobra para links de convite do WhatsApp e endereços de sites.

const VERSAO_MAX = 10;
// Por versão (índice 1 a 10), nível M
const EC_POR_BLOCO = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const NUM_BLOCOS = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const BITS_FORMATO_M = 0; // L=1, M=0, Q=3, H=2

function modulosDeDados(ver) {
  let n = (16 * ver + 128) * ver + 64;
  if (ver >= 2) {
    const alinhamentos = Math.floor(ver / 7) + 2;
    n -= (25 * alinhamentos - 10) * alinhamentos - 55;
    if (ver >= 7) n -= 36;
  }
  return n;
}

const codewordsDeDados = (ver) => Math.floor(modulosDeDados(ver) / 8) - EC_POR_BLOCO[ver] * NUM_BLOCOS[ver];

function posicoesAlinhamento(ver) {
  if (ver === 1) return [];
  const qtd = Math.floor(ver / 7) + 2;
  const passo = Math.ceil((ver * 4 + 4) / (qtd * 2 - 2)) * 2;
  const lista = [6];
  for (let pos = ver * 4 + 17 - 7; lista.length < qtd; pos -= passo) lista.splice(1, 0, pos);
  return lista;
}

// ---------- Reed-Solomon em GF(256) ----------

function multiplicar(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function divisorRS(grau) {
  const r = new Array(grau - 1).fill(0).concat([1]);
  let raiz = 1;
  for (let i = 0; i < grau; i++) {
    for (let j = 0; j < r.length; j++) {
      r[j] = multiplicar(r[j], raiz);
      if (j + 1 < r.length) r[j] ^= r[j + 1];
    }
    raiz = multiplicar(raiz, 0x02);
  }
  return r;
}

function restoRS(dados, divisor) {
  const r = divisor.map(() => 0);
  for (const b of dados) {
    const fator = b ^ r.shift();
    r.push(0);
    divisor.forEach((coef, i) => { r[i] ^= multiplicar(coef, fator); });
  }
  return r;
}

// ---------- Montagem ----------

function codewords(bytes, ver) {
  const capacidade = codewordsDeDados(ver) * 8;
  const bits = [];
  const por = (valor, n) => { for (let i = n - 1; i >= 0; i--) bits.push((valor >>> i) & 1); };
  por(0b0100, 4); // modo byte
  por(bytes.length, ver <= 9 ? 8 : 16);
  bytes.forEach((b) => por(b, 8));
  por(0, Math.min(4, capacidade - bits.length));
  por(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacidade; pad ^= 0xec ^ 0x11) por(pad, 8);

  const dados = [];
  for (let i = 0; i < bits.length; i += 8) dados.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));

  // Divide em blocos, calcula a correção de erro e intercala
  const blocos = NUM_BLOCOS[ver];
  const ecLen = EC_POR_BLOCO[ver];
  const brutos = Math.floor(modulosDeDados(ver) / 8);
  const curtos = blocos - (brutos % blocos);
  const tamCurto = Math.floor(brutos / blocos) - ecLen;
  const divisor = divisorRS(ecLen);
  const blocosDados = [];
  const blocosEc = [];
  for (let i = 0, k = 0; i < blocos; i++) {
    const tam = tamCurto + (i < curtos ? 0 : 1);
    const bloco = dados.slice(k, k + tam);
    k += tam;
    blocosDados.push(bloco);
    blocosEc.push(restoRS(bloco, divisor));
  }
  const saida = [];
  for (let i = 0; i <= tamCurto; i++) blocosDados.forEach((b) => { if (i < b.length) saida.push(b[i]); });
  for (let i = 0; i < ecLen; i++) blocosEc.forEach((b) => saida.push(b[i]));
  return saida;
}

const MASCARAS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

function pontuacao(m) {
  const n = m.length;
  let p = 0;
  // Sequências de 5 ou mais da mesma cor (linhas e colunas)
  for (let a = 0; a < n; a++) {
    for (const ler of [(i) => m[a][i], (i) => m[i][a]]) {
      let corrida = 1;
      for (let i = 1; i < n; i++) {
        if (ler(i) === ler(i - 1)) corrida++;
        else { if (corrida >= 5) p += corrida - 2; corrida = 1; }
      }
      if (corrida >= 5) p += corrida - 2;
    }
  }
  // Blocos 2x2 da mesma cor
  for (let y = 0; y < n - 1; y++) {
    for (let x = 0; x < n - 1; x++) {
      const c = m[y][x];
      if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3;
    }
  }
  // Padrões parecidos com os quadrados de posição (1011101 com 4 claros de um lado)
  const padroes = [[1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1]];
  for (let a = 0; a < n; a++) {
    for (let i = 0; i + 11 <= n; i++) {
      for (const pad of padroes) {
        if (pad.every((v, k) => (m[a][i + k] ? 1 : 0) === v)) p += 40;
        if (pad.every((v, k) => (m[i + k][a] ? 1 : 0) === v)) p += 40;
      }
    }
  }
  // Equilíbrio entre escuros e claros
  const escuros = m.flat().filter(Boolean).length;
  p += Math.floor(Math.abs((escuros * 20) - (n * n * 10)) / (n * n)) * 10;
  return p;
}

// Devolve a matriz de módulos (true = escuro)
function gerarMatriz(texto) {
  const bytes = Array.from(new TextEncoder().encode(texto));
  let ver = 1;
  while (ver <= VERSAO_MAX && 4 + (ver <= 9 ? 8 : 16) + bytes.length * 8 > codewordsDeDados(ver) * 8) ver++;
  if (ver > VERSAO_MAX) throw new Error('Texto longo demais para o QR code');

  const n = ver * 4 + 17;
  const mod = Array.from({ length: n }, () => new Array(n).fill(false));
  const fixo = Array.from({ length: n }, () => new Array(n).fill(false));
  const marcar = (x, y, escuro) => { mod[y][x] = escuro; fixo[y][x] = true; };

  // Linhas de sincronismo, quadrados de posição e de alinhamento
  for (let i = 0; i < n; i++) { marcar(6, i, i % 2 === 0); marcar(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        const x = cx + dx;
        const y = cy + dy;
        if (x >= 0 && x < n && y >= 0 && y < n) marcar(x, y, d !== 2 && d !== 4);
      }
    }
  }
  const al = posicoesAlinhamento(ver);
  al.forEach((ax, i) => al.forEach((ay, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) marcar(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));

  const desenharFormato = (mascara) => {
    const dado = (BITS_FORMATO_M << 3) | mascara;
    let r = dado;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const bits = ((dado << 10) | r) ^ 0x5412;
    const bit = (i) => ((bits >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) marcar(8, i, bit(i));
    marcar(8, 7, bit(6));
    marcar(8, 8, bit(7));
    marcar(7, 8, bit(8));
    for (let i = 9; i < 15; i++) marcar(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) marcar(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) marcar(8, n - 15 + i, bit(i));
    marcar(8, n - 8, true);
  };
  desenharFormato(0); // reserva a área

  if (ver >= 7) {
    let r = ver;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const bits = (ver << 12) | r;
    for (let i = 0; i < 18; i++) {
      const escuro = ((bits >>> i) & 1) !== 0;
      const a = n - 11 + (i % 3);
      const b = Math.floor(i / 3);
      marcar(a, b, escuro);
      marcar(b, a, escuro);
    }
  }

  // Dados em zigue-zague, de baixo para cima, de duas em duas colunas
  const cw = codewords(bytes, ver);
  let i = 0;
  for (let direita = n - 1; direita >= 1; direita -= 2) {
    if (direita === 6) direita = 5;
    for (let v = 0; v < n; v++) {
      for (let j = 0; j < 2; j++) {
        const x = direita - j;
        const subindo = ((direita + 1) & 2) === 0;
        const y = subindo ? n - 1 - v : v;
        if (!fixo[y][x] && i < cw.length * 8) {
          mod[y][x] = ((cw[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0;
          i++;
        }
      }
    }
  }

  // Escolhe a máscara que deixa o código mais fácil de ler
  let melhor = null;
  for (let k = 0; k < 8; k++) {
    const teste = mod.map((linha, y) => linha.map((c, x) => (fixo[y][x] ? c : c !== MASCARAS[k](x, y))));
    const antes = mod.map((l) => l.slice());
    for (let y = 0; y < n; y++) mod[y] = teste[y];
    desenharFormato(k);
    const p = pontuacao(mod);
    if (!melhor || p < melhor.p) melhor = { p, matriz: mod.map((l) => l.slice()) };
    for (let y = 0; y < n; y++) mod[y] = antes[y];
  }
  return melhor.matriz;
}

// QR code em SVG (escala sem perder nitidez), com margem branca
function qrSvg(texto, { margem = 4, rotulo = 'QR code' } = {}) {
  const m = gerarMatriz(texto);
  const total = m.length + margem * 2;
  let caminho = '';
  m.forEach((linha, y) => linha.forEach((escuro, x) => {
    if (escuro) caminho += `M${x + margem} ${y + margem}h1v1h-1z`;
  }));
  return `<svg class="qr" viewBox="0 0 ${total} ${total}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${rotulo.replace(/"/g, '&quot;')}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#fff"/><path d="${caminho}" fill="#000"/></svg>`;
}

window.QR = { qrSvg: qrSvg, gerarMatriz: gerarMatriz };
})();
