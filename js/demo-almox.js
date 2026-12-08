// Almoxarifado na demonstração (04/12/2026): o material de escritório da
// Nexara com quatro meses de história. Retiradas dos setores em dias úteis,
// as compras que chegaram quando o estoque baixou, a gaveta da recepção (o
// ponto de apoio) reposta a cada duas semanas, uma contagem com diferença,
// uma devolução e um estorno. Hoje: um item acabou, dois são para comprar já,
// quatro para comprar logo e o resto está em dia (um parado e um recém-
// cadastrado, ainda sem dados). As datas andam com o dia; os saldos fecham
// com a soma dos movimentos, como as regras exigem. Regravado a cada
// renovação (js/demo-reset.js).
import { Timestamp } from './firebase.js'
import { mesDe, custoMedioNovo, efeitoDoMovimento } from './almox-regras.js'

const PESSOAS = [
  ['Ana Souza', 'Financeiro'], ['Bruno Lima', 'Comercial'], ['Elisa Martins', 'Recepção'], ['Carla Dias', 'RH'],
  ['Diego Rocha', 'TI'], ['Gabriela Pires', 'Diretoria'], ['Fábio Nogueira', 'Comercial'], ['Marina Alves', 'Compras'],
]
const SETORES = [...new Set(PESSOAS.map(p => p[1]))]
export const PONTO_DEMO = { id: 'demo-ap-recepcao', nome: 'Gaveta da recepção', local: 'Recepção, térreo' }

// porSemana: o consumo médio; final: o estoque central de hoje; inicio: há
// quantos dias o item foi cadastrado; apoio: o nível na gaveta da recepção
const ITENS = [
  { k: 'papel-a4', nome: 'Papel A4 75 g', cat: 'papel', un: 'resma', emb: 'cx', por: 10, min: 5, prazo: 5, local: 'Armário 1, prateleira de baixo', preco: 27.9, porSemana: 9, final: 0, inicio: 125 },
  { k: 'caneta-azul', nome: 'Caneta esferográfica azul', cat: 'escrita', un: 'un', emb: 'cx', por: 50, min: 10, prazo: 5, local: 'Armário 1, gaveta 2', preco: 1.15, porSemana: 6, final: 4, inicio: 125, apoio: 10 },
  { k: 'toner-85a', nome: 'Toner HP 85A', cat: 'impressao', un: 'un', min: 1, prazo: 10, local: 'Armário 2', preco: 389, raro: [-104, -68, -31], final: 1, inicio: 125 },
  { k: 'fita-45', nome: 'Fita adesiva transparente 45 mm', cat: 'fixacao', un: 'rolo', emb: 'pct', por: 6, min: 3, prazo: 5, local: 'Armário 1, gaveta 3', preco: 4.6, porSemana: 2, final: 9, inicio: 125 },
  { k: 'bloco-76', nome: 'Bloco adesivo 76 × 76', cat: 'papel', un: 'pct', min: 4, prazo: 7, local: 'Armário 1, gaveta 2', preco: 6.9, porSemana: 1.4, final: 10, inicio: 125, apoio: 4 },
  { k: 'grampo', nome: 'Grampo 26/6', cat: 'fixacao', un: 'cx', min: 2, prazo: 5, local: 'Armário 1, gaveta 3', preco: 5.4, porSemana: 0.4, final: 8, inicio: 125 },
  { k: 'clips', nome: 'Clipes 2/0', cat: 'fixacao', un: 'cx', min: 2, prazo: 5, local: 'Armário 1, gaveta 3', preco: 3.2, porSemana: 0.5, final: 6, inicio: 125 },
  { k: 'envelope', nome: 'Envelope pardo A4', cat: 'arquivo', un: 'un', emb: 'pct', por: 100, min: 50, prazo: 7, local: 'Armário 2, prateleira do meio', preco: 0.42, porSemana: 25, final: 120, inicio: 125 },
  { k: 'pasta-suspensa', nome: 'Pasta suspensa', cat: 'arquivo', un: 'un', emb: 'cx', por: 25, min: 10, prazo: 10, local: 'Armário 2, prateleira do meio', preco: 2.3, porSemana: 4, final: 57, inicio: 125 },
  { k: 'marca-texto', nome: 'Marca-texto amarelo', cat: 'escrita', un: 'un', emb: 'cx', por: 12, min: 6, prazo: 5, local: 'Armário 1, gaveta 2', preco: 2.6, porSemana: 3, final: 20, inicio: 125 },
  { k: 'pilha-aa', nome: 'Pilha AA', cat: 'informatica', un: 'un', emb: 'pct', por: 4, min: 8, prazo: 3, local: 'Armário 2, caixa de pilhas', preco: 3.1, porSemana: 4, final: 10, inicio: 125, apoio: 4 },
  { k: 'cafe', nome: 'Café em pó 500 g', cat: 'copa', un: 'pct', min: 4, prazo: 3, local: 'Copa, armário de cima', preco: 18.5, porSemana: 5, final: 16, inicio: 125 },
  { k: 'copo-180', nome: 'Copo descartável 180 ml', cat: 'copa', un: 'pct', min: 5, prazo: 5, local: 'Copa, armário de baixo', preco: 4.9, porSemana: 6, final: 30, inicio: 125 },
  { k: 'papel-toalha', nome: 'Papel toalha interfolha', cat: 'copa', un: 'pct', min: 6, prazo: 5, local: 'Copa, armário de baixo', preco: 11.9, porSemana: 4, final: 22, inicio: 125 },
  { k: 'cartucho-664', nome: 'Cartucho HP 664 preto', cat: 'impressao', un: 'un', min: 1, prazo: 10, local: 'Armário 2', preco: 74.9, raro: [-96, -62, -29], final: 3, inicio: 125 },
  { k: 'cola', nome: 'Cola bastão 20 g', cat: 'fixacao', un: 'un', emb: 'cx', por: 12, min: 4, prazo: 5, local: 'Armário 1, gaveta 3', preco: 3.4, porSemana: 1, final: 11, inicio: 125 },
  // Parado: tem saldo e não sai nada desde junho
  { k: 'etiqueta', nome: 'Etiqueta adesiva A4 (pacote)', cat: 'arquivo', un: 'pct', min: 1, prazo: 10, local: 'Armário 2, prateleira de cima', preco: 32, raro: [-170], final: 7, inicio: 200 },
  // Recém-cadastrado: ainda sem dados para prever
  { k: 'pasta-catalogo', nome: 'Pasta catálogo 20 plásticos', cat: 'arquivo', un: 'un', min: 3, prazo: 7, local: 'Armário 2, prateleira de cima', preco: 9.8, raro: [-2], final: 13, inicio: 5 },
]

export function almoxDaDemo({ agora = new Date(), empresaMap, P, nomeDe }) {
  const e = empresaMap?.nexara
  if (!e) return []
  let semente = 11
  const sorte = () => { semente = (semente * 9301 + 49297) % 233280; return semente / 233280 }
  const inteiro = (a, b) => a + Math.floor(sorte() * (b - a + 1))
  const momento = (dias, h, m = 0) => { const d = new Date(agora); d.setDate(d.getDate() + dias); d.setHours(h, m, 0, 0); return d.getTime() }
  const util = dias => { const d = new Date(agora); d.setDate(d.getDate() + dias); return d.getDay() !== 0 && d.getDay() !== 6 }
  const caminho = (...p) => ['almox', e, ...p].join('/')
  const quem = () => (sorte() < 0.8 ? P.comprador : P.gestor)
  const docs = []

  ITENS.forEach((it, idx) => {
    const itemId = `demo-al-${it.k}`
    const fim = Date.now()
    // 1. O consumo, em ordem: retiradas dos setores e as idas à gaveta
    const ev = []
    if (it.raro) {
      for (const d of it.raro) { const [pessoa, setor] = PESSOAS[inteiro(0, PESSOAS.length - 1)]; ev.push({ t: momento(d, inteiro(9, 16), inteiro(0, 59)), tipo: 'retirada', q: 1, pessoa, setor }) }
    } else {
      const porDia = it.porSemana / 5 * (it.apoio ? 0.6 : 1)
      const qMax = Math.max(1, Math.round(porDia * 2))
      for (let d = -it.inicio + 1; d <= 0; d++) {
        if (!util(d)) continue
        if (sorte() > Math.min(0.95, porDia / ((qMax + 1) / 2))) continue
        const [pessoa, setor] = PESSOAS[inteiro(0, PESSOAS.length - 1)]
        const t = momento(d, inteiro(8, 17), inteiro(0, 59))
        if (t > fim - 600e3) continue
        ev.push({ t, tipo: 'retirada', q: inteiro(1, qMax), pessoa, setor })
      }
    }
    // A gaveta da recepção: reposta a cada duas semanas, até o nível
    if (it.apoio) {
      let primeira = true
      for (let d = -it.inicio + 7; d <= -1; d += 14) {
        const t = momento(d, 10, 0)
        if (!primeira) ev.push({ t, tipo: 'consumo_apoio', q: inteiro(Math.ceil(it.apoio * 0.4), it.apoio) })
        ev.push({ t: t + 5 * 60e3, tipo: 'para_apoio', q: null })
        primeira = false
      }
    }
    // Uma contagem com diferença (clipes), uma devolução (pastas) e um
    // estorno (grampo lançado no item errado)
    if (it.k === 'clips') ev.push({ t: momento(-20, 17, 10), tipo: 'acerto', contadoMenos: 1, motivo: 'Perda ou avaria' })
    if (it.k === 'pasta-suspensa') ev.push({ t: momento(-9, 14, 30), tipo: 'devolucao', q: 3, pessoa: 'Bruno Lima', setor: 'Comercial', obs: 'Sobraram do arquivo morto' })
    if (it.k === 'grampo') ev.push({ t: momento(-18, 11, 5), tipo: 'retirada', q: 2, pessoa: 'Carla Dias', setor: 'RH', estornar: true })
    ev.sort((a, b) => a.t - b.t)

    // 2. O efeito no estoque central de cada evento (a gaveta repõe o que se usou)
    let apoio = 0
    for (const x of ev) {
      if (x.tipo === 'para_apoio') { x.q = it.apoio - apoio; apoio = it.apoio }
      else if (x.tipo === 'consumo_apoio') { x.q = Math.min(x.q, apoio); apoio -= x.q }
      // O lançamento estornado uma hora depois não muda o saldo
      x.dCentral = x.estornar ? 0 : x.tipo === 'retirada' || x.tipo === 'para_apoio' ? -x.q : x.tipo === 'devolucao' ? x.q : x.tipo === 'acerto' ? -x.contadoMenos : 0
    }
    // 3. As compras: de hoje para trás, quando o estoque "subiria" demais, uma
    // entrada (em embalagens fechadas) logo antes, como quem compra no ponto
    const porEmb = it.por || 1
    const porDiaReal = (it.porSemana || 0.2) / 7
    const teto = Math.ceil(porDiaReal * (it.prazo + 30) + it.min + porEmb)
    const baixo = Math.max(0, Math.round(it.min * 0.6))
    let v = it.final
    const entradas = []
    for (let k = ev.length - 1; k >= 0; k--) {
      v -= ev[k].dCentral
      if (v > teto && k > 0) {
        const E = Math.max(porEmb, Math.floor((v - baixo) / porEmb) * porEmb)
        if (v - E >= 0) {
          const t = Math.max(ev[k - 1].t + 60e3, ev[k].t - 2 * 3600e3)
          entradas.push({ t, tipo: 'entrada', q: E, dCentral: E })
          v -= E
        }
      }
    }
    const inicial = { t: momento(-it.inicio, 9, 0), tipo: 'inicial', q: v, dCentral: v }
    const todos = [inicial, ...ev, ...entradas].sort((a, b) => a.t - b.t)

    // 4. Para a frente: saldos, consumo do mês, custo médio e os documentos
    let central = 0, apoioAgora = 0, custo = null
    const consumoMes = {}
    const apoioMap = {}
    let ultimoId = ''
    let estornoPendente = null
    todos.forEach((x, n) => {
      const id = `demo-mv-${idx}-${String(n).padStart(3, '0')}`
      const mes = mesDe(x.t)
      const por = quem()
      const base = { itemId, itemNome: it.nome, unidade: it.un, porId: por, porNome: nomeDe[por] || '', em: Timestamp.fromMillis(x.t), mes }
      let dados
      if (x.tipo === 'acerto') {
        const antes = central
        const contado = central - x.contadoMenos
        dados = { ...base, tipo: 'acerto', q: x.contadoMenos, ...efeitoDoMovimento('acerto', x.contadoMenos, { antes, contado }), antes, contado, motivo: x.motivo }
      } else {
        const ef = efeitoDoMovimento(x.tipo, x.q)
        dados = { ...base, tipo: x.tipo, q: x.q, ...ef }
        if (x.tipo === 'retirada' || x.tipo === 'devolucao') Object.assign(dados, { recebidoPor: x.pessoa, setor: x.setor, ...(custo ? { valorUnit: custo } : {}), ...(x.obs ? { obs: x.obs } : {}) })
        if (x.tipo === 'entrada' || x.tipo === 'inicial') {
          const valor = Math.round(it.preco * (0.94 + sorte() * 0.12) * 100) / 100
          if (x.q > 0) custo = custoMedioNovo(central + apoioAgora, custo, x.q, valor)
          if (x.tipo === 'entrada') Object.assign(dados, { valorUnit: valor, nota: String(inteiro(10000, 99999)) })
        }
        if (x.tipo === 'para_apoio' || x.tipo === 'consumo_apoio') Object.assign(dados, { ponto: PONTO_DEMO.id, pontoNome: PONTO_DEMO.nome })
      }
      central += dados.dCentral
      apoioAgora += dados.dApoio
      if (dados.ponto) apoioMap[dados.ponto] = (apoioMap[dados.ponto] || 0) + dados.dApoio
      if (dados.dConsumo) consumoMes[mes] = (consumoMes[mes] || 0) + dados.dConsumo
      docs.push({ caminho: caminho('movs', id), dados })
      ultimoId = id
      // O grampo lançado errado: estornado uma hora depois
      if (x.estornar) estornoPendente = { original: { id, ...dados }, t: x.t + 3600e3 }
      if (estornoPendente && (todos[n + 1]?.t ?? Infinity) > estornoPendente.t) {
        const o = estornoPendente.original
        const eid = `demo-mv-${idx}-est`
        const est = {
          itemId, itemNome: it.nome, unidade: it.un, tipo: 'estorno', q: o.q, dCentral: -o.dCentral, dApoio: -o.dApoio, dConsumo: -o.dConsumo,
          mes: o.mes, estornoDe: o.id, estornoTipo: o.tipo, setor: o.setor, motivo: 'Lançado no item errado (era clipe)',
          porId: P.comprador, porNome: nomeDe[P.comprador] || '', em: Timestamp.fromMillis(estornoPendente.t),
        }
        docs.find(d => d.caminho === caminho('movs', o.id)).dados.estornadoPor = eid
        central += est.dCentral
        consumoMes[o.mes] = (consumoMes[o.mes] || 0) + est.dConsumo
        docs.push({ caminho: caminho('movs', eid), dados: est })
        ultimoId = eid
        estornoPendente = null
      }
    })
    docs.push({ caminho: caminho('itens', itemId), dados: {
      nome: it.nome, categoria: it.cat, unidade: it.un, ...(it.emb ? { embalagem: it.emb, porEmbalagem: it.por } : {}),
      minimo: it.min, prazo: it.prazo, local: it.local, central, apoioTotal: apoioAgora, apoio: apoioMap,
      nivelApoio: it.apoio ? { [PONTO_DEMO.id]: it.apoio } : {}, consumoMes, ...(custo ? { custoMedio: custo } : {}),
      ativo: true, criadoEm: Timestamp.fromMillis(momento(-it.inicio, 9, 0)), atualizadoEm: Timestamp.fromMillis(Date.now()), ultimoMovId: ultimoId,
    } })
  })

  docs.push({ caminho: caminho('pontos', PONTO_DEMO.id), dados: {
    nome: PONTO_DEMO.nome, local: PONTO_DEMO.local, ativo: true, criadoEm: Timestamp.fromMillis(momento(-118, 9)), atualizadoEm: Timestamp.fromMillis(Date.now()),
  } })
  docs.push({ caminho: caminho(), dados: {
    setores: SETORES, pessoas: PESSOAS.map(([nome, setor]) => ({ nome, setor })), atualizadoEm: Timestamp.fromMillis(Date.now()),
  } })
  return docs
}
