// Almoxarifado: o estado da tela aberta e os desenhos que a lista, a ficha do
// item e as janelas compartilham (04/12/2026).
import { t, idioma } from './constants.js'
import { esc, formatCurrency, dataAbsoluta } from './utils.js'
import { tf } from './config-comum.js'
import { icone } from './icones.js'
import { situacaoDoItem, linhaDeCompra } from './almox-regras.js'
import { navegar } from './estado.js'

// O estado do Almoxarifado aberto (também lido pela ficha e pelas janelas)
export const A = {
  empresas: [], empresaId: '', itens: [], pontos: [], config: {}, carregou: false,
  nivel: '', vista: 'itens', busca: '', movs: [], movsCarregou: false, setores: null,
}
export const rotuloCategoria = c => t(`alCat_${c}`)
export const nomeDaEmpresa = id => {
  const e = A.empresas.find(x => x.id === id)
  return e ? (e.nomeExibicao || e.nome || '') : ''
}
// Os itens com a situação calculada agora (ativos)
export function itensComSituacao() {
  const agora = Date.now()
  return A.itens.filter(i => i.ativo !== false).map(i => ({ ...i, sit: situacaoDoItem(i, agora) }))
}
export const fmtQ = n => Number(n || 0).toLocaleString(idioma() === 'en' ? 'en-US' : 'pt-BR', { maximumFractionDigits: 1 })
export const paraComprar = lista => lista.filter(i => i.sit.nivel === 'acabou' || i.sit.nivel === 'ja').length

// "dura cerca de 4 dias", "dura 2 meses", "sem dados ainda", "parado"
export function textoDaDuracao(sit) {
  if (sit.nivel === 'acabou') return t('alSemSaldo')
  if (sit.semDados) return t('alSemDadosAinda')
  if (sit.parado) return t('alParado')
  if (sit.dias == null) return t('alNaoSai')
  const d = Math.floor(sit.dias)
  if (d < 1) return t('alDuraMenosDeUmDia')
  if (d < 60) return d === 1 ? t('alDura1Dia') : tf('alDuraDias', { n: d })
  return tf('alDuraMeses', { n: Math.floor(d / 30) })
}
export function seloDoNivel(nivel) {
  if (nivel === 'dia') return ''
  const cls = { acabou: 'sv-st-encerrado', ja: 'sv-st-alerta', logo: 'sv-st-espera' }[nivel]
  return `<span class="sv-estado al-selo ${cls}">${t(`alNivel_${nivel}`)}</span>`
}
// A barra de quanto o saldo dura (escala de 60 dias). O prazo da compra fica
// na régua da ficha do item, com a legenda
export function barraDeCobertura(sit) {
  if (sit.semDados || sit.dias == null || sit.nivel === 'acabou') return ''
  const pct = Math.max(2, Math.min(100, sit.dias / 60 * 100))
  return `<span class="al-cob" aria-hidden="true"><span class="al-cob-cheia" data-pct="${pct.toFixed(1)}"></span></span>`
}
// Larguras e posições vêm em data-* e entram pelo CSSOM (a política de
// segurança não aceita estilo escrito no HTML)
export function aplicarMedidas(raiz) {
  raiz.querySelectorAll('[data-pct]').forEach(el => el.style.setProperty('width', `${el.dataset.pct}%`))
  raiz.querySelectorAll('[data-esq]').forEach(el => el.style.setProperty('left', `${el.dataset.esq}%`))
  raiz.querySelectorAll('[data-alt]').forEach(el => el.style.setProperty('height', `${el.dataset.alt}%`))
}

// ── Movimentos recentes ────────────────────────────────────────────
export const ICONE_DO_MOV = {
  inicial: 'alEntrada', entrada: 'alEntrada', devolucao: 'alEntrada', retirada: 'alRetirada', para_apoio: 'alApoio',
  do_apoio: 'alApoio', consumo_apoio: 'alRetirada', acerto: 'contagem', estorno: 'alEstorno',
}
export const horaDe = ms => new Date(ms).toLocaleTimeString(idioma() === 'en' ? 'en-US' : 'pt-BR', { hour: '2-digit', minute: '2-digit' })
export const msDoMov = v => (v?.toMillis ? v.toMillis() : typeof v === 'number' ? v : Date.now())
export function diaDoMov(ms) {
  const d = new Date(ms); d.setHours(0, 0, 0, 0)
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0)
  const dias = Math.round((hoje - d) / 864e5)
  return dias === 0 ? t('alHoje') : dias === 1 ? t('relOntem') : dataAbsoluta(d)
}
// O que o movimento mudou no total do item: −3, +10, 0 (transferência)
export function sinalDoMov(m) {
  const total = (m.dCentral || 0) + (m.dApoio || 0)
  // Levar ao ponto de apoio (ou trazer) não muda o total: mostra o que andou
  if (!total && (m.tipo === 'para_apoio' || m.tipo === 'do_apoio')) return fmtQ(m.q)
  return total > 0 ? `+${fmtQ(total)}` : total < 0 ? `−${fmtQ(-total)}` : '0'
}
export function textoDoMov(m) {
  const partes = []
  if (m.tipo === 'retirada' || m.tipo === 'devolucao') partes.push([m.recebidoPor, m.setor].filter(Boolean).join(' · '))
  if (m.tipo === 'entrada') partes.push([m.pedidoNum ? tf('alDoPedido', { n: m.pedidoNum }) : '', m.nota ? tf('alNota', { n: m.nota }) : '', m.valorUnit ? tf('alPorUnidade', { v: formatCurrency(m.valorUnit) }) : ''].filter(Boolean).join(' · '))
  if (['para_apoio', 'do_apoio', 'consumo_apoio'].includes(m.tipo)) partes.push(m.pontoNome || '')
  if (m.tipo === 'acerto') partes.push(tf('alContadoDe', { antes: fmtQ(m.antes), contado: fmtQ(m.contado) }))
  if (m.motivo) partes.push(m.motivo)
  if (m.obs) partes.push(m.obs)
  if (m.porNome) partes.push(tf('alPor', { nome: m.porNome }))
  return partes.filter(Boolean).join(' · ')
}
export function linhaDoMov(m, { comItem = true, comSaldo = false, comData = false } = {}) {
  const ms = msDoMov(m.em)
  const quando = comData ? `${diaDoMov(ms)} · ${horaDe(ms)}` : ''
  const estornado = !!m.estornadoPor
  const total = (m.dCentral || 0) + (m.dApoio || 0)
  return `
    <div class="al-mov al-mov-${m.tipo}${estornado ? ' al-estornado' : ''}" data-mov="${esc(m.id)}">
      <span class="al-mov-ico" aria-hidden="true">${icone(ICONE_DO_MOV[m.tipo] || 'caixa', 16)}</span>
      <span class="al-mov-tit">${esc(t(`alMov_${m.tipo}`))}${comItem ? ` · <a href="?tela=almox-item&id=${encodeURIComponent(m.itemId)}&e=${encodeURIComponent(A.empresaId)}" data-navegar="almox-item" data-id="${esc(m.itemId)}" data-e="${esc(A.empresaId)}">${esc(m.itemNome || '')}</a>` : ''}${estornado ? ` <span class="sv-estado sv-st-fim">${t('alEstornado')}</span>` : ''}</span>
      <span class="al-mov-sub">${esc([quando, textoDoMov(m)].filter(Boolean).join(' · '))}</span>
      <span class="al-mov-q ${total > 0 ? 'mais' : total < 0 ? 'menos' : ''}">${sinalDoMov(m)} <span class="al-saldo-un">${esc(m.unidade || '')}</span></span>
      <span class="al-mov-quando">${comSaldo ? `${t('alSaldo')} ${fmtQ(m.saldoDepois)}` : horaDe(ms)}</span>
    </div>`
}


// O pedido de reposição no Compras, já com os itens e as quantidades
// sugeridas (o Compras abre a janela do pedido novo preenchida)
export async function pedirCompra(itens) {
  const { agendarDuplicar } = await import('./pedidos.js')
  agendarDuplicar({
    empresaId: A.empresaId,
    itens: itens.map(i => linhaDeCompra(i, i.sit)),
    descricao: t('alPedidoObs'),
  }, { origem: 'almox' })
  navegar('pedidos')
}
