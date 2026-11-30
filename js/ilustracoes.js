// Ilustrações dos estados vazios (30/11/2026): traço fino, a estrutura no tom
// do texto e o detalhe em bronze, com os motivos da marca (a Grécia do
// PRAXIS). Três desenhos, um para cada tipo de vazio:
//   louros: nada esperando a pessoa (a fila em dia, nenhum aviso novo)
//   coluna: a lista ainda vazia (nenhum pedido, nenhum aparelho)
//   lupa:   a busca ou o filtro que não acharam nada
// O traço se desenha ao aparecer (components.css, .vazio-ilus); com movimento
// reduzido, aparece pronto. Decorativas: o título e o texto dizem tudo.

const r = n => Math.round(n * 10) / 10

// O friso de meandro (a "grega") numa faixa de altura h, de x0 a x1
function meandro(x0, y, x1, h = 6) {
  const u = h // cada volta ocupa h de largura
  let d = `M${x0} ${y + h}`
  for (let x = x0; x + u <= x1; x += u) {
    d += ` h${r(u * 0.75)} v${-h} h${r(-u * 0.5)} v${r(h * 0.5)} h${r(u * 0.25)} v${r(-h * 0.25)}`
    d += ` M${r(x + u * 0.75)} ${y + h} h${r(u * 0.25)}`
  }
  return d
}

// Um ramo de louro: folhas ao longo de um arco, alternando os dois lados
function ramo(cx, cy, raio, a0, a1) {
  const rad = g => g * Math.PI / 180
  const ponto = g => [cx + raio * Math.cos(rad(g)), cy + raio * Math.sin(rad(g))]
  const [x0, y0] = ponto(a0), [x1, y1] = ponto(a1)
  // o ramo: um arco contínuo (sentido horário quando a1 > a0)
  const haste = ['M', r(x0), r(y0), 'A', raio, raio, 0, 0, a1 > a0 ? 1 : 0, r(x1), r(y1)].join(' ')
  // a direção em que o ramo cresce, em cada ponto
  const sentido = a1 > a0 ? 1 : -1
  const folha = (x, y, ang, c) => {
    const tx = x + Math.cos(ang) * c, ty = y + Math.sin(ang) * c
    const l = c * 0.34, nx = -Math.sin(ang) * l, ny = Math.cos(ang) * l
    const mx = (x + tx) / 2, my = (y + ty) / 2
    return `M${r(x)} ${r(y)} Q${r(mx + nx)} ${r(my + ny)} ${r(tx)} ${r(ty)} Q${r(mx - nx)} ${r(my - ny)} ${r(x)} ${r(y)}Z`
  }
  const n = 9
  const partes = []
  for (let i = 1; i <= n; i++) {
    const g = a0 + (a1 - a0) * i / n
    const [x, y] = ponto(g)
    const tangente = rad(g) + sentido * Math.PI / 2
    // um par de folhas, para fora e para dentro do arco, menores na ponta
    const c = 8.4 - i * 0.42
    partes.push(folha(x, y, tangente - sentido * 0.62, c), folha(x, y, tangente + sentido * 0.62, c * 0.92))
  }
  // a folha da ponta
  partes.push(folha(x1, y1, rad(a1) + sentido * Math.PI / 2, 5.6))
  return { haste, folhas: partes.join(' ') }
}

const _LOUROS = (() => {
  const esq = ramo(60, 44, 27, 100, 242)
  const dir = ramo(60, 44, 27, 80, -62)
  return `
    <path class="ilus-traco" d="${esq.haste} ${dir.haste}"/>
    <path class="ilus-bronze ilus-folha" d="${esq.folhas} ${dir.folhas}"/>
    <path class="ilus-traco" d="M54 72 q6 -4 12 0 M57 72 l-4 7 M63 72 l4 7"/>
    <path class="ilus-bronze" d="M51 44 l6 6 l12 -13"/>`
})()

const _COLUNA = `
    <path class="ilus-traco" d="M38 14 h44 M40 18 h40"/>
    <path class="ilus-traco" d="M44 18 c-6 0 -9 4 -7 8 c2 3 7 2 7 -1 c0 -2 -3 -3 -4 -1 M76 18 c6 0 9 4 7 8 c-2 3 -7 2 -7 -1 c0 -2 3 -3 4 -1"/>
    <path class="ilus-traco" d="M47 24 h26 M48 26 v40 M72 26 v40"/>
    <path class="ilus-bronze" d="M54 28 v36 M60 28 v36 M66 28 v36"/>
    <path class="ilus-traco" d="M45 66 h30 M43 70 h34 M40 74 h40"/>
    <path class="ilus-bronze" d="${meandro(22, 77, 98, 6)}"/>
    <path class="ilus-traco" d="M18 84 h84"/>`

const _LUPA = `
    <circle class="ilus-traco" cx="52" cy="38" r="22"/>
    <circle class="ilus-traco ilus-fino" cx="52" cy="38" r="18"/>
    <path class="ilus-bronze" d="${meandro(36, 34, 70, 6)}"/>
    <path class="ilus-traco ilus-cabo" d="M68 54 L86 72"/>
    <path class="ilus-traco" d="M30 82 h60"/>`

const DESENHOS = { louros: _LOUROS, coluna: _COLUNA, lupa: _LUPA }

export function ilustracao(nome) {
  const corpo = DESENHOS[nome]
  if (!corpo) return ''
  // pathLength="1": o traço se desenha do 0 ao 1, qualquer que seja o tamanho
  const comTraco = corpo.replace(/<(path|circle) /g, '<$1 pathLength="1" ')
  return `<svg class="vazio-ilus ilus-${nome}" viewBox="0 0 120 88" width="120" height="88" aria-hidden="true" focusable="false"
    fill="none" stroke-linecap="round" stroke-linejoin="round">${comTraco}</svg>`
}
