// Almoxarifado (04/12/2026): as regras puras, sem Firebase nem DOM. Testadas
// em tests/modulos.test.mjs; firestore.rules confere as mesmas contas.
//
// O saldo de um item é a soma dos movimentos: ninguém digita "agora são 30".
// Cada movimento mexe em três números do item: o estoque central, o que está
// nos pontos de apoio (as poucas unidades deixadas num lugar de acesso fácil)
// e o consumo do mês. A situação (Acabou, Comprar já, Comprar logo, Em dia)
// vem do ponto de compra: consumo médio por dia × prazo da compra + mínimo,
// o método de mínimo e máximo dos almoxarifados de material de consumo.

const _DIA = 864e5

// ── Categorias (o ícone de cada uma está em js/icones.js) ──────────
export const CATEGORIAS_ALMOX = ['papel', 'escrita', 'impressao', 'arquivo', 'fixacao', 'informatica', 'copa', 'outros']
export const ICONE_DA_CATEGORIA = {
  papel: 'alPapel', escrita: 'alEscrita', impressao: 'alImpressao', arquivo: 'alArquivo',
  fixacao: 'alFixacao', informatica: 'alPilha', copa: 'alCopa', outros: 'caixa',
}
// Palavras que denunciam a categoria pelo nome do item (cadastro e lista colada)
// A ordem importa: as palavras genéricas (arquivo) ficam por último
const _PISTAS = [
  ['impressao', /\b(toner|cartucho|tinta d[ea] impress|refil|cilindro|fita de impress)/],
  ['copa', /\b(cafe\b|copo|acucar|adocante|cha\b|papel toalha|guardanapo|detergente|esponja|saco de lixo|agua\b|filtro de cafe|toalha)/],
  ['papel', /\b(papel a4|papel oficio|sulfite|resma|caderno|bloco (de notas|de anota|adesivo|de recado)|post.?it|papel (a3|carta|fotog|cart|adesivo)|formulario)/],
  ['escrita', /\b(caneta|lapis|lapiseira|grafite|marca[ -]?texto|pincel|marcador|borracha|corretivo|apontador)/],
  ['fixacao', /\b(grampo|clipe|clips\b|fita\b|cola\b|tesoura|estilete|elastico|percevejo|grampeador|perfurador|durex)/],
  ['informatica', /\b(pilha|bateria|mouse|teclado|cabo\b|pen ?drive|carregador|fone\b|hd\b|ssd\b|adaptador)/],
  ['arquivo', /\b(pasta\b|envelope|etiqueta|fichario|arquivo|caixa (box|arquivo)|divisoria|capa\b|plastico|protetor)/],
]
export function categoriaPeloNome(nome) {
  const n = ` ${normalizarAlmox(nome)} `
  return (_PISTAS.find(([, re]) => re.test(n)) || ['outros'])[0]
}

// As unidades mais comuns (o campo aceita outras)
export const UNIDADES_ALMOX = ['un', 'cx', 'pct', 'resma', 'rolo', 'bloco', 'par', 'kit', 'kg', 'l']

export function normalizarAlmox(s) {
  return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

// ── Limites (os mesmos em firestore.rules) ─────────────────────────
export const LIM_ALMOX = { nome: 80, unidade: 12, codigo: 30, local: 60, embalagem: 20, q: 100000, prazo: 180, minimo: 100000, porEmbalagem: 10000, texto: 120 }
const _inteiro = (v, min, max) => Number.isInteger(v) && v >= min && v <= max

// O que falta ou está errado no cadastro de um item: lista de [campo, chave do texto]
export function errosDoItem(d) {
  const erros = []
  const nome = String(d?.nome ?? '').trim()
  if (!nome) erros.push(['nome', 'alErroNome'])
  else if (nome.length > LIM_ALMOX.nome) erros.push(['nome', 'alErroNomeLongo'])
  const un = String(d?.unidade ?? '').trim()
  if (!un || un.length > LIM_ALMOX.unidade) erros.push(['unidade', 'alErroUnidade'])
  if (!_inteiro(d?.minimo, 0, LIM_ALMOX.minimo)) erros.push(['minimo', 'alErroMinimo'])
  if (!_inteiro(d?.prazo, 1, LIM_ALMOX.prazo)) erros.push(['prazo', 'alErroPrazo'])
  if (d?.porEmbalagem != null && !_inteiro(d.porEmbalagem, 1, LIM_ALMOX.porEmbalagem)) erros.push(['porEmbalagem', 'alErroEmbalagem'])
  if (!CATEGORIAS_ALMOX.includes(d?.categoria)) erros.push(['categoria', 'alErroCategoria'])
  return erros
}

// ── Mês (horário de Brasília, sem horário de verão desde 2019) ─────
export function mesDe(ms) {
  const d = new Date(ms - 3 * 3600e3)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}
export function mesesAntes(mes, k) {
  let [a, m] = mes.split('-').map(Number)
  m -= k
  while (m < 1) { m += 12; a-- }
  while (m > 12) { m -= 12; a++ }
  return `${a}-${String(m).padStart(2, '0')}`
}
const _inicioDoMes = mes => Date.parse(`${mes}-01T03:00:00Z`)
const _ms = v => (v == null ? null : typeof v === 'number' ? v : v instanceof Date ? v.getTime() : typeof v?.toMillis === 'function' ? v.toMillis() : null)

// ── Movimentos ─────────────────────────────────────────────────────
// inicial: o saldo de abertura, no cadastro; entrada: compra que chegou;
// retirada: alguém levou do estoque central; devolucao: trouxe de volta;
// para_apoio / do_apoio: levar ao ponto de apoio e trazer de volta;
// consumo_apoio: na reposição do ponto, o que sumiu desde a última vez;
// acerto: a contagem da prateleira; estorno: desfaz um registro errado
export const TIPOS_MOV = ['inicial', 'entrada', 'retirada', 'devolucao', 'para_apoio', 'do_apoio', 'consumo_apoio', 'acerto', 'estorno']

export function efeitoDoMovimento(tipo, q, { antes = 0, contado = 0 } = {}) {
  switch (tipo) {
    case 'inicial': case 'entrada': return { dCentral: q, dApoio: 0, dConsumo: 0 }
    case 'retirada': return { dCentral: -q, dApoio: 0, dConsumo: q }
    case 'devolucao': return { dCentral: q, dApoio: 0, dConsumo: -q }
    case 'para_apoio': return { dCentral: -q, dApoio: q, dConsumo: 0 }
    case 'do_apoio': return { dCentral: q, dApoio: -q, dConsumo: 0 }
    case 'consumo_apoio': return { dCentral: 0, dApoio: -q, dConsumo: q }
    case 'acerto': return { dCentral: contado - antes, dApoio: 0, dConsumo: 0 }
    default: return null
  }
}
export const efeitoDoEstorno = m => ({ dCentral: -(m.dCentral || 0), dApoio: -(m.dApoio || 0), dConsumo: -(m.dConsumo || 0) })
// O que se pode estornar: tudo menos o saldo de abertura e outro estorno
export const podeEstornar = m => !!m && !['inicial', 'estorno'].includes(m.tipo) && !m.estornadoPor

// O item depois do movimento (os mesmos números que as regras conferem).
// Devolve null se o saldo ficaria negativo
export function aplicarMovimento(item, ef, ponto = null, mes = null) {
  const central = (item.central || 0) + ef.dCentral
  const apoioTotal = (item.apoioTotal || 0) + ef.dApoio
  const apoio = { ...(item.apoio || {}) }
  if (ponto) apoio[ponto] = (apoio[ponto] || 0) + ef.dApoio
  if (central < 0 || apoioTotal < 0 || (ponto && apoio[ponto] < 0)) return null
  const consumoMes = { ...(item.consumoMes || {}) }
  if (mes && ef.dConsumo) consumoMes[mes] = (consumoMes[mes] || 0) + ef.dConsumo
  return { central, apoioTotal, apoio, consumoMes }
}

// Custo médio ponderado móvel: recalculado a cada entrada com preço
export function custoMedioNovo(saldoAntes, custoAntes, q, valorUnit) {
  if (valorUnit == null || !(valorUnit >= 0) || !(q > 0)) return custoAntes ?? null
  const base = saldoAntes > 0 && custoAntes > 0 ? saldoAntes * custoAntes : 0
  const qtd = (saldoAntes > 0 && custoAntes > 0 ? saldoAntes : 0) + q
  return Math.round((base + q * valorUnit) / qtd * 10000) / 10000
}

// ── Consumo e situação ─────────────────────────────────────────────
// Consumo médio por dia: os últimos 3 meses (o mês de agora conta até hoje).
// Item de saída rara (toner) com consumo em um mês só olha 6 meses para trás.
// Antes de 14 dias de vida do item, não há média (sem dados ainda)
export const DIAS_MINIMOS = 14
export function consumoMedio(item, agoraMs = Date.now()) {
  const mesHoje = mesDe(agoraMs)
  const consumo = item?.consumoMes || {}
  const criado = _ms(item?.criadoEm)
  const janela = meses => {
    const ini = _inicioDoMes(mesesAntes(mesHoje, meses - 1))
    const inicio = criado ? Math.max(ini, criado) : ini
    let total = 0, comConsumo = 0
    for (let k = 0; k < meses; k++) {
      const q = Number(consumo[mesesAntes(mesHoje, k)]) || 0
      total += q
      if (q > 0) comConsumo++
    }
    return { meses, dias: Math.max(0, (agoraMs - inicio) / _DIA), total: Math.max(0, total), comConsumo }
  }
  let j = janela(3)
  if (j.comConsumo <= 1) {
    const longa = janela(6)
    if (longa.dias > j.dias + 1) j = longa
  }
  if (j.dias < DIAS_MINIMOS) return null
  return { porDia: j.total / j.dias, dias: Math.round(j.dias), total: j.total, meses: j.meses }
}

export const NIVEIS = ['acabou', 'ja', 'logo', 'dia']
export const MARGEM_LOGO = 15   // dias de aviso antes do ponto de compra
export const COBRIR_DIAS = 30   // a compra cobre o prazo e mais um mês

export const saldoDoItem = item => (Number(item?.central) || 0) + (Number(item?.apoioTotal) || 0)

export function situacaoDoItem(item, agoraMs = Date.now()) {
  const saldo = saldoDoItem(item)
  const minimo = Number(item?.minimo) || 0
  const prazo = Math.max(1, Number(item?.prazo) || 7)
  const c = consumoMedio(item, agoraMs)
  const porDia = c?.porDia || 0
  const dias = porDia > 0 ? saldo / porDia : null
  const pontoDeCompra = Math.ceil(porDia * prazo + minimo)
  let nivel = 'dia'
  if (saldo <= 0) nivel = 'acabou'
  else if (saldo <= pontoDeCompra) nivel = 'ja'
  else if (porDia > 0 && saldo <= pontoDeCompra + porDia * MARGEM_LOGO) nivel = 'logo'
  // Quanto comprar: o consumo do prazo e de mais um mês, mais o mínimo,
  // menos o que há, em embalagens fechadas
  const alvo = porDia > 0 ? Math.ceil(porDia * (prazo + COBRIR_DIAS) + minimo) : Math.max(minimo * 2, 1)
  const porEmb = Math.max(1, Number(item?.porEmbalagem) || 1)
  const embalagens = Math.ceil(Math.max(0, alvo - saldo) / porEmb)
  return {
    nivel, saldo, porDia, dias, pontoDeCompra, minimo, prazo,
    acabaEm: dias != null ? agoraMs + dias * _DIA : null,
    // Quando o saldo chega ao ponto de compra (agora, se já chegou)
    compraEm: porDia > 0 ? agoraMs + Math.max(0, (saldo - pontoDeCompra) / porDia) * _DIA : null,
    embalagens, sugestao: embalagens * porEmb,
    semDados: !c, consumo: c,
    // Parado: tem saldo e não sai nada há três meses ou mais
    parado: saldo > 0 && !!c && c.total === 0 && c.dias >= 90,
  }
}

// A ordem do painel: o que acabou, o que é para comprar já, logo, o resto;
// dentro de cada um, o que acaba antes
export function ordenarPorUrgencia(lista) {
  return [...lista].sort((a, b) => NIVEIS.indexOf(a.sit.nivel) - NIVEIS.indexOf(b.sit.nivel) ||
    (a.sit.dias ?? Infinity) - (b.sit.dias ?? Infinity) || String(a.nome).localeCompare(String(b.nome), 'pt-BR'))
}

// O consumo dos últimos n meses, do mais antigo para o de agora (o gráfico)
export function consumoDosMeses(item, n = 6, agoraMs = Date.now()) {
  const mesHoje = mesDe(agoraMs)
  return Array.from({ length: n }, (_, i) => {
    const mes = mesesAntes(mesHoje, n - 1 - i)
    return { mes, qtd: Math.max(0, Number(item?.consumoMes?.[mes]) || 0) }
  })
}

// A ficha (kardex): o saldo depois de cada movimento. A lista vem do mais
// novo para o mais velho e o primeiro saldo é o de agora
export function comSaldoDepois(movs, saldoAtual) {
  let s = saldoAtual
  return movs.map(m => {
    const r = { ...m, saldoDepois: s }
    s -= (Number(m.dCentral) || 0) + (Number(m.dApoio) || 0)
    return r
  })
}

// Para onde foi: o que cada setor levou (retiradas menos devoluções e
// estornos), do que mais leva para o que menos leva
export function consumoPorSetor(movs) {
  const porSetor = new Map()
  for (const m of movs) {
    const sinal = m.tipo === 'retirada' ? 1 : m.tipo === 'devolucao' ? -1
      : m.tipo === 'estorno' && m.estornoTipo === 'retirada' ? -1 : m.tipo === 'estorno' && m.estornoTipo === 'devolucao' ? 1 : 0
    if (!sinal || !m.setor) continue
    porSetor.set(m.setor, (porSetor.get(m.setor) || 0) + sinal * (Number(m.q) || 0))
  }
  return [...porSetor].filter(([, q]) => q > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'))
}

// Reposição do ponto de apoio pelo nível (como nos estoques de apoio dos
// hospitais): conta-se o que sobrou, o que sumiu vira consumo e repõe-se
// até o nível. Contar mais do que havia não fecha: alguém trouxe de volta
export function reposicaoDoPonto(noPonto, contado, nivel = 0) {
  if (!Number.isInteger(contado) || contado < 0) return { erro: 'alErroContado' }
  if (contado > noPonto) return { erro: 'alErroContouMais' }
  return { consumo: noPonto - contado, repor: Math.max(0, (Number(nivel) || 0) - contado) }
}

// ── Lista colada da planilha ───────────────────────────────────────
// Uma linha por item: nome; unidade; quantidade; mínimo (os três últimos
// opcionais), separados por tabulação (colar do Excel), ponto e vírgula ou
// barra. A primeira linha é ignorada se for o cabeçalho
export function lerListaColada(texto) {
  const linhas = String(texto ?? '').split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  const itens = [], erros = []
  const vistos = new Set()
  const num = v => {
    const s = String(v ?? '').trim().replace(/\./g, '').replace(',', '.')
    if (s === '') return 0
    const n = Number(s)
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : NaN
  }
  linhas.forEach((linha, i) => {
    const c = linha.split(/\t|;|\|/).map(x => x.trim())
    if (i === 0 && /^(nome|item|descri|material|produto)/i.test(normalizarAlmox(c[0])) && (c.length === 1 || !Number.isFinite(num(c[2])) || /quant|qtd|saldo/i.test(c[2] || ''))) return
    const nome = (c[0] || '').slice(0, LIM_ALMOX.nome)
    const unidade = (c[1] || 'un').toLowerCase().slice(0, LIM_ALMOX.unidade)
    const quantidade = num(c[2])
    const minimo = num(c[3])
    if (!nome) return
    if (Number.isNaN(quantidade) || Number.isNaN(minimo) || quantidade > LIM_ALMOX.q || minimo > LIM_ALMOX.minimo) { erros.push({ linha: i + 1, texto: linha }); return }
    const chave = normalizarAlmox(nome)
    if (vistos.has(chave)) { erros.push({ linha: i + 1, texto: linha, repetido: true }); return }
    vistos.add(chave)
    itens.push({ nome, unidade, quantidade, minimo, categoria: categoriaPeloNome(nome) })
  })
  return { itens, erros }
}

// ── Pedido de compra ──────────────────────────────────────────────
// A linha do pedido para repor um item: em embalagens fechadas quando o item
// tem embalagem ("2 cx de 50"), senão na unidade do item
export function linhaDeCompra(item, sit) {
  const porEmb = Math.max(1, Number(item?.porEmbalagem) || 1)
  const emb = String(item?.embalagem || '').trim()
  if (porEmb > 1 && emb) {
    return { descricao: `${item.nome} (${emb} c/ ${porEmb} ${item.unidade})`.slice(0, 120), quantidade: Math.max(1, sit.embalagens), unidade: emb.slice(0, 12) }
  }
  return { descricao: String(item?.nome || '').slice(0, 120), quantidade: Math.max(1, sit.sugestao), unidade: String(item?.unidade || 'un').slice(0, 12) }
}

// Busca: nome, código, local e categoria, sem acento
export function casaComBusca(item, q, rotuloCategoria = '') {
  if (!q) return true
  const alvo = normalizarAlmox([item.nome, item.codigo, item.local, rotuloCategoria].filter(Boolean).join(' '))
  return normalizarAlmox(q).split(' ').every(p => alvo.includes(p))
}
