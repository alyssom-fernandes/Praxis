// Almoxarifado (04/12/2026): o material de escritório de cada empresa. Esta é
// a tela de cima, feita para responder de relance "o que está acabando?":
// os quatro números da situação (que também filtram), os itens em ordem de
// urgência com quanto ainda duram, a busca, os movimentos recentes e para
// onde vai o material. A ficha de cada item está em js/almox-item.js; as
// janelas (retirada, entrada, cadastro, contagem, ponto de apoio), em
// js/almox-folhas.js e js/almox-cadastro.js.
import { renderTopbar, initTopbarEvents, renderFooter, atualizarLateral, navegar, registrarLimpador } from './app.js'
import { sessao } from './estado.js'
import { prxToast, prxEscolha } from './ui.js'
import { renderNotificacoes } from './notificacoes.js'
import { botaoFiltrosHTML, ligarFolhaFiltros } from './folha-filtros.js'
import { t } from './constants.js'
import { esc, formatCurrency, baixarCSV, hojeISO } from './utils.js'
import { tf } from './config-comum.js'
import { icone } from './icones.js'
import { ilustracao } from './ilustracoes.js'
import { mexeNoAlmox, papelCompras } from './modulos.js'
import {
  NIVEIS, ICONE_DA_CATEGORIA, situacaoDoItem, ordenarPorUrgencia, casaComBusca, consumoPorSetor, saldoDoItem,
} from './almox-regras.js'
import {
  empresasDoAlmox, empresaGuardada, guardarEmpresa, ouvirItens, ouvirPontos, lerConfig, ouvirMovsRecentes, movsDesde,
} from './almox-dados.js'
import {
  A, rotuloCategoria, itensComSituacao, fmtQ, paraComprar, textoDaDuracao, seloDoNivel, barraDeCobertura, aplicarMedidas,
  diaDoMov, linhaDoMov, msDoMov, pedirCompra,
} from './almox-comum.js'
import { htmlDasFolhas, ligarFolhas, abrirRetirada, abrirEntrada, abrirReposicao } from './almox-folhas.js'
import { htmlDoCadastro, ligarCadastro, abrirNovoItem, abrirColar, abrirContagem, baixarEtiquetasAlmox } from './almox-cadastro.js'

export async function renderAlmoxarifado() {
  const u = sessao.usuario
  const mexe = mexeNoAlmox(u)
  const app = document.getElementById('app')
  app.innerHTML = `
    <div class="main-layout">
      ${renderTopbar('almoxarifado')}
      <main class="main-content sv-tela al-tela">
        <header class="pedidos-head sv-head al-head">
          <div class="pedidos-head-top">
            <div class="pedidos-head-titulo">
              <h1 class="titulo-pagina"><span class="nome-largo">${t('modAlmoxarifado')}</span><span class="nome-curto">${t('modAlmoxarifadoBarra')}</span></h1>
              <p class="pedidos-resumo" id="al-resumo" aria-live="polite">&nbsp;</p>
            </div>
            <div class="pedidos-head-acoes al-head-acoes">
              <button type="button" class="btn-secondary al-mais" id="al-mais" aria-haspopup="dialog" aria-label="${t('alMaisAcoes')}">${icone('menu', 18)}<span class="so-largo">${t('alMais')}</span></button>
              ${mexe ? `
              <button type="button" class="btn-secondary" id="al-entrada" aria-label="${t('alEntrada')}">${icone('alEntrada', 16)}<span class="so-largo">${t('alEntrada')}</span></button>
              <button type="button" class="btn-primary" id="al-retirada">${t('alRetirada')}</button>` : ''}
            </div>
          </div>
          <div class="al-niveis" role="group" aria-label="${t('alSituacao')}">
            ${NIVEIS.map(n => `
            <button type="button" class="al-nivel al-nv-${n}" data-nivel="${n}" aria-pressed="false">
              <span class="al-nivel-n" data-n-nivel="${n}">·</span>
              <span class="al-nivel-rot">${t(`alNivel_${n}`)}</span>
            </button>`).join('')}
          </div>
          <div class="pedidos-controles sv-controles al-controles">
            <div class="search-input-wrap pedidos-busca">
              ${icone('busca', 15)}
              <input type="search" id="al-busca" placeholder="${t('alBuscar')}" aria-label="${t('alBuscar')}" autocomplete="off" enterkeyhint="search">
            </div>
            ${botaoFiltrosHTML('al-filtros-btn')}
            <div class="pedidos-rapidos" role="group" aria-label="${t('alVistas')}">
              ${['itens', 'movimentos', 'setores'].map(v => `<button type="button" class="rapido" data-vista="${v}" aria-pressed="${v === A.vista}"><span class="rapido-rotulo">${t(`alVista_${v}`)}</span></button>`).join('')}
            </div>
            <select id="al-empresa" class="al-empresa" aria-label="${t('alEmpresaDoAlmox')}" hidden></select>
          </div>
        </header>
        <div id="al-lista" class="sv-lista al-lista" aria-busy="true">
          <div class="grupo-lista">${'<div class="sv-item is-esqueleto"><span class="skeleton skeleton-text"></span><span class="skeleton skeleton-text"></span></div>'.repeat(6)}</div>
        </div>
      </main>
      ${renderFooter()}
    </div>
    ${htmlDasFolhas()}
    ${htmlDoCadastro()}`
  initTopbarEvents(false)
  atualizarLateral({ ativo: 'almoxarifado' })
  renderNotificacoes()
  ligarFolhas(() => _desenhar())
  ligarCadastro(() => _desenhar())
  _ligar(mexe)
  A.aoMudar = () => _desenhar()
  registrarLimpador(() => { A.aoMudar = null })
  await abrirAlmox(new URLSearchParams(location.search).get('e') || '')
  // De volta da ficha: a vista, o filtro e a busca de antes (as escutas recomeçam)
  document.getElementById('al-busca').value = A.busca
  if (A.vista !== 'itens') _trocarVista(A.vista)
  _desenhar()
  _acaoDoEndereco(mexe)
}

// Empresas, a escolhida e as escutas dela (itens e pontos de apoio)
export async function abrirAlmox(empresaPedida = '') {
  try {
    A.empresas = await empresasDoAlmox()
  } catch (e) {
    console.error(e)
    prxToast(t('erroCarregar'), 'error')
    A.empresas = []
  }
  const ids = A.empresas.map(e => e.id)
  const escolhida = [empresaPedida, A.empresaId, empresaGuardada()].find(id => id && ids.includes(id)) || ids[0] || ''
  await _trocarEmpresa(escolhida)
}

let _escutas = []
function _pararEscutas() { _escutas.forEach(p => p()); _escutas = [] }
async function _trocarEmpresa(id) {
  _pararEscutas()
  Object.assign(A, { empresaId: id, itens: [], pontos: [], config: {}, carregou: false, movs: [], movsCarregou: false, setores: null })
  if (!id) { A.carregou = true; return }
  guardarEmpresa(id)
  let primeira = true
  await new Promise(resolve => {
    _escutas.push(ouvirItens(id, itens => {
      A.itens = itens
      A.carregou = true
      _contarParaComprar()
      if (primeira) { primeira = false; resolve() } else A.aoMudar?.()
    }, err => { console.error(err); A.carregou = true; prxToast(t('erroCarregar'), 'error'); resolve() }))
    _escutas.push(ouvirPontos(id, p => { A.pontos = p.filter(x => x.ativo !== false); A.aoMudar?.() }, () => {}))
  })
  lerConfig(id).then(c => { A.config = c }).catch(() => {})
  registrarLimpador(_pararEscutas)
}

// A contagem da lateral e da barra de baixo: o que acabou ou é para comprar já
function _contarParaComprar() {
  atualizarLateral({ contagens: { almoxarifado: paraComprar(itensComSituacao()) } })
}

function _ligar(mexe) {
  const busca = document.getElementById('al-busca')
  let tm
  busca.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { A.busca = busca.value.trim(); _desenhar() }, 100) })
  document.querySelectorAll('[data-nivel]').forEach(b => b.addEventListener('click', () => {
    A.nivel = A.nivel === b.dataset.nivel ? '' : b.dataset.nivel
    if (A.vista !== 'itens') _trocarVista('itens')
    _desenhar()
  }))
  document.querySelectorAll('[data-vista]').forEach(b => b.addEventListener('click', () => _trocarVista(b.dataset.vista)))
  // Celular: a empresa numa folha "Filtros" (js/folha-filtros.js)
  _folhaFiltros = ligarFolhaFiltros(document.getElementById('al-filtros-btn'), document.getElementById('al-empresa'))
  document.getElementById('al-empresa').addEventListener('change', async e => {
    await _trocarEmpresa(e.target.value)
    _desenhar()
  })
  document.getElementById('al-mais').addEventListener('click', _menuMais)
  if (mexe) {
    document.getElementById('al-retirada').addEventListener('click', () => abrirRetirada())
    document.getElementById('al-entrada').addEventListener('click', () => abrirEntrada())
  }
  // A lista: a linha abre a ficha do item; no vazio, os botões de começar
  document.getElementById('al-lista').addEventListener('click', e => {
    const acao = e.target.closest('[data-al-acao]')
    if (acao) {
      const a = acao.dataset.alAcao
      if (a === 'novo') abrirNovoItem()
      else if (a === 'colar') abrirColar()
      else if (a === 'comprar') pedirCompra(itensComSituacao().filter(i => ['acabou', 'ja'].includes(i.sit.nivel)))
      return
    }
    const linha = e.target.closest('[data-al-item]')
    if (!linha || e.ctrlKey || e.metaKey || e.shiftKey || e.button > 0) return
    e.preventDefault()
    navegar('almox-item', { id: linha.dataset.alItem, e: A.empresaId })
  })
}

function _trocarVista(v) {
  A.vista = v
  document.querySelectorAll('[data-vista]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.vista === v)))
  // Os quatro números só filtram a lista de itens: nas outras vistas, saem (no celular tomavam a primeira tela)
  const niveis = document.querySelector('.al-niveis')
  if (niveis) niveis.hidden = v !== 'itens'
  if (v === 'movimentos' && !A.movsCarregou) {
    A.movsCarregou = true
    _escutas.push(ouvirMovsRecentes(A.empresaId, movs => { A.movs = movs; if (A.vista === 'movimentos') _desenhar() },
      err => { console.error(err); prxToast(t('erroCarregar'), 'error') }))
  }
  if (v === 'setores' && !A.setores) {
    A.setores = 'carregando'
    movsDesde(A.empresaId, Date.now() - 90 * 864e5)
      .then(m => { A.setores = m; if (A.vista === 'setores') _desenhar() })
      .catch(err => { console.error(err); A.setores = []; prxToast(t('erroCarregar'), 'error') })
  }
  _desenhar()
}

// O que o endereço pede ao chegar: a janela de retirada ("+" da barra), a
// entrada de um pedido de Compras ou o cadastro
function _acaoDoEndereco(mexe) {
  const p = new URLSearchParams(location.search)
  const novo = p.get('novo')
  if (!novo || !mexe) return
  const url = new URL(location)
  ;['novo', 'pedido'].forEach(k => url.searchParams.delete(k))
  history.replaceState(history.state, '', url)
  if (novo === 'retirada') abrirRetirada()
  else if (novo === 'entrada') abrirEntrada({ pedidoId: p.get('pedido') || '' })
  else if (novo === 'item') abrirNovoItem()
}

async function _menuMais() {
  const mexe = mexeNoAlmox(sessao.usuario)
  const temItens = A.itens.some(i => i.ativo !== false)
  const op = (valor, ico, rotulo, desc) => ({ valor, rotulo, desc, icone: icone(ico, 18) })
  const opcoes = [
    mexe && op('novo', 'novo', t('alNovoItem'), t('alNovoItemDesc')),
    mexe && op('colar', 'lista', t('alColarLista'), t('alColarListaDesc')),
    mexe && temItens && op('apoio', 'alApoio', t('alReporPonto'), t('alReporPontoDesc')),
    mexe && temItens && op('contagem', 'contagem', t('alContagem'), t('alContagemDesc')),
    temItens && op('etiquetas', 'qr', t('alEtiquetas'), t('alEtiquetasDesc')),
    temItens && op('planilha', 'baixar', t('alPlanilha'), t('alPlanilhaDesc')),
  ].filter(Boolean)
  if (!opcoes.length) return
  const v = await prxEscolha(t('alMaisAcoes'), '', opcoes)
  if (v === 'novo') abrirNovoItem()
  else if (v === 'colar') abrirColar()
  else if (v === 'apoio') abrirReposicao()
  else if (v === 'contagem') abrirContagem()
  else if (v === 'etiquetas') baixarEtiquetasAlmox(itensComSituacao())
  else if (v === 'planilha') _baixarPlanilha()
}

// ── Desenho ────────────────────────────────────────────────────────
let _folhaFiltros = null
function _desenhar() {
  const alvo = document.getElementById('al-lista')
  if (!alvo) return
  alvo.removeAttribute('aria-busy')
  const sel = document.getElementById('al-empresa')
  if (A.empresas.length > 1) {
    sel.hidden = false
    _folhaFiltros?.atualizar()
    sel.innerHTML = A.empresas.map(e => `<option value="${esc(e.id)}"${e.id === A.empresaId ? ' selected' : ''}>${esc(e.nomeExibicao || e.nome || '')}</option>`).join('')
  }
  const lista = itensComSituacao()
  const porNivel = Object.fromEntries(NIVEIS.map(n => [n, lista.filter(i => i.sit.nivel === n).length]))
  document.querySelectorAll('[data-n-nivel]').forEach(el => {
    el.textContent = A.carregou ? String(porNivel[el.dataset.nNivel]) : '·'
    el.closest('.al-nivel').classList.toggle('zero', A.carregou && !porNivel[el.dataset.nNivel])
  })
  document.querySelectorAll('[data-nivel]').forEach(b => b.setAttribute('aria-pressed', String(A.nivel === b.dataset.nivel)))
  const comprar = porNivel.acabou + porNivel.ja
  document.getElementById('al-resumo').textContent = !A.empresaId ? t('alSemEmpresa')
    : !lista.length ? t('alResumoVazio')
      : [lista.length === 1 ? t('alUmItem') : tf('alNItens', { n: lista.length }), comprar ? tf('alNParaComprar', { c: comprar }) : t('alTudoEmDia')].join(' · ')
  if (A.vista === 'movimentos') { alvo.innerHTML = _vistaMovimentos(); return }
  if (A.vista === 'setores') { alvo.innerHTML = _vistaSetores(); aplicarMedidas(alvo); return }
  alvo.innerHTML = _vistaItens(lista)
  aplicarMedidas(alvo)
}

function _vazio(titulo, texto, ilus = 'coluna', acao = '') {
  return `<div class="sv-vazio-bloco">${ilustracao(ilus)}<p class="sv-vazio-tit">${titulo}</p><p>${texto}</p>${acao}</div>`
}

function _vistaItens(lista) {
  if (!A.empresaId) return _vazio(t('alSemEmpresa'), t('alSemEmpresaTexto'))
  const mexe = mexeNoAlmox(sessao.usuario)
  if (!lista.length) {
    const acoes = mexe ? `<div class="al-vazio-acoes"><button type="button" class="btn-primary" data-al-acao="novo">${t('alNovoItem')}</button>
      <button type="button" class="btn-secondary" data-al-acao="colar">${t('alColarLista')}</button></div>` : ''
    return _vazio(t('alVazioTitulo'), mexe ? t('alVazioTexto') : t('alVazioTextoConsulta'), 'coluna', acoes)
  }
  const q = A.busca
  // A busca acha também os desativados, que a lista esconde
  const base = q ? A.itens.filter(i => casaComBusca(i, q, rotuloCategoria(i.categoria))).map(i => ({ ...i, sit: situacaoDoItem(i) })) : lista
  const filtrados = ordenarPorUrgencia(base.filter(i => !A.nivel || i.sit.nivel === A.nivel))
  if (!filtrados.length) return _vazio(t('alNadaAqui'), q ? t('alNadaBusca') : t(`alNadaNivel_${A.nivel}`), 'lupa')
  if (q || A.nivel) return `<div class="grupo-lista">${filtrados.map(i => linhaDoItem(i)).join('')}</div>`
  // O que é para comprar vira um pedido de reposição, de uma vez
  const comprar = paraComprar(lista)
  const faixa = comprar && papelCompras(sessao.usuario) ? `
    <div class="al-comprar">
      <p class="al-comprar-txt">${esc(tf(comprar === 1 ? 'alFaixaComprar1' : 'alFaixaComprar', { n: comprar }))}</p>
      <button type="button" class="btn-secondary" data-al-acao="comprar">${t('alPedirCompra')}</button>
    </div>` : ''
  return faixa + NIVEIS.map(n => {
    const doNivel = filtrados.filter(i => i.sit.nivel === n)
    if (!doNivel.length) return ''
    return `
      <section class="sv-grupo al-grupo al-g-${n}">
        <h2 class="sv-grupo-cab"><span>${t(`alNivel_${n}`)}</span><span>${doNivel.length}</span></h2>
        <div class="grupo-lista">${doNivel.map(i => linhaDoItem(i, { semSelo: true })).join('')}</div>
      </section>`
  }).join('')
}

// Nos grupos, o título do grupo já diz a situação: a linha não repete o selo
export function linhaDoItem(i, { semSelo = false } = {}) {
  const s = i.sit
  const sub = [
    i.apoioTotal > 0 ? tf('alNoEstoqueEApoio', { c: fmtQ(i.central), a: fmtQ(i.apoioTotal) }) : '',
    textoDaDuracao(s),
    i.local || '',
  ].filter(Boolean).join(' · ')
  return `
    <a class="sv-item al-item al-${s.nivel}${i.ativo === false ? ' al-inativo' : ''}" href="?tela=almox-item&id=${encodeURIComponent(i.id)}&e=${encodeURIComponent(A.empresaId)}" data-al-item="${esc(i.id)}">
      <span class="al-ico" aria-hidden="true">${icone(ICONE_DA_CATEGORIA[i.categoria] || 'caixa', 18)}</span>
      <span class="sv-item-tit">${esc(i.nome)}</span>
      <span class="sv-item-sub">${esc(sub)}</span>
      ${barraDeCobertura(s)}
      <span class="al-saldo"><span class="al-saldo-n">${fmtQ(saldoDoItem(i))}</span><span class="al-saldo-un">${esc(i.unidade)}</span></span>
      <span class="sv-item-dir">${i.ativo === false ? `<span class="sv-estado sv-st-fim">${t('alDesativado')}</span>` : semSelo ? '' : seloDoNivel(s.nivel)}</span>
      ${icone('setaDir', 14)}
    </a>`
}

function _vistaMovimentos() {
  if (!A.movs.length) return _vazio(t('alSemMovimentos'), t('alSemMovimentosTexto'), 'lupa')
  const dias = new Map()
  for (const m of A.movs) {
    const k = diaDoMov(msDoMov(m.em))
    if (!dias.has(k)) dias.set(k, [])
    dias.get(k).push(m)
  }
  return [...dias].map(([dia, movs]) => `
    <section class="sv-grupo">
      <h2 class="sv-grupo-cab"><span>${esc(dia)}</span><span>${movs.length}</span></h2>
      <div class="grupo-lista">${movs.map(m => linhaDoMov(m)).join('')}</div>
    </section>`).join('')
}

// ── Para onde vai (90 dias) ────────────────────────────────────────
function _vistaSetores() {
  if (A.setores === 'carregando' || !Array.isArray(A.setores)) return '<div class="grupo-lista"><div class="sv-item is-esqueleto"><span class="skeleton skeleton-text"></span><span class="skeleton skeleton-text"></span></div></div>'
  const movs = A.setores
  const setores = consumoPorSetor(movs)
  if (!setores.length) return _vazio(t('alSemSetores'), t('alSemSetoresTexto'), 'lupa')
  // Valor: quantidade × custo da hora da retirada (quando o item tem preço)
  const valorDe = setor => movs.filter(m => m.setor === setor && m.valorUnit > 0 && ['retirada', 'devolucao'].includes(m.tipo))
    .reduce((s, m) => s + (m.tipo === 'retirada' ? 1 : -1) * m.q * m.valorUnit, 0)
  const itensDe = setor => {
    const porItem = new Map()
    for (const m of movs) if (m.setor === setor && m.tipo === 'retirada') porItem.set(m.itemNome, (porItem.get(m.itemNome) || 0) + m.q)
    return [...porItem].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, q]) => `${n} ×${fmtQ(q)}`).join(' · ')
  }
  const retiradasDe = setor => movs.filter(m => m.setor === setor && m.tipo === 'retirada' && !m.estornadoPor).length
  const linhas = setores.map(([setor]) => ({ setor, valor: Math.max(0, valorDe(setor)), n: retiradasDe(setor), itens: itensDe(setor) }))
  const comValor = linhas.some(l => l.valor > 0)
  // Na ordem do que a linha mostra: o valor, ou as retiradas
  linhas.sort((a, b) => (comValor ? b.valor - a.valor : b.n - a.n) || a.setor.localeCompare(b.setor, 'pt-BR'))
  const maior = Math.max(...linhas.map(l => (comValor ? l.valor : l.n)), 1)
  const total = linhas.reduce((s, l) => s + l.valor, 0)
  const pessoas = new Map()
  for (const m of movs) if (m.tipo === 'retirada' && !m.estornadoPor && m.recebidoPor) pessoas.set(m.recebidoPor, (pessoas.get(m.recebidoPor) || 0) + 1)
  const topPessoas = [...pessoas].sort((a, b) => b[1] - a[1]).slice(0, 5)
  return `
    <p class="al-nota-vista">${comValor ? tf('alSetoresNotaValor', { v: formatCurrency(total) }) : t('alSetoresNota')}</p>
    <section class="sv-grupo">
      <h2 class="sv-grupo-cab"><span>${t('alPorSetor')}</span><span>${linhas.length}</span></h2>
      <div class="grupo-lista">${linhas.map(l => `
        <div class="al-setor">
          <span class="al-setor-nome">${esc(l.setor)}</span>
          <span class="al-setor-num">${comValor ? formatCurrency(l.valor) : tf(l.n === 1 ? 'alRetiradas1' : 'alRetiradas', { n: l.n })}</span>
          <span class="al-setor-barra" aria-hidden="true"><span data-pct="${((comValor ? l.valor : l.n) / maior * 100).toFixed(1)}"></span></span>
          <span class="al-setor-itens">${esc(l.itens)}</span>
        </div>`).join('')}</div>
    </section>
    ${topPessoas.length ? `
    <section class="sv-grupo">
      <h2 class="sv-grupo-cab"><span>${t('alQuemMaisRetira')}</span><span>${topPessoas.length}</span></h2>
      <div class="grupo-lista">${topPessoas.map(([nome, n]) => `
        <div class="al-setor al-pessoa"><span class="al-setor-nome">${esc(nome)}</span><span class="al-setor-num">${tf(n === 1 ? 'alRetiradas1' : 'alRetiradas', { n })}</span></div>`).join('')}</div>
    </section>` : ''}`
}

// ── Planilha do estoque ────────────────────────────────────────────
function _baixarPlanilha() {
  const lista = ordenarPorUrgencia(itensComSituacao())
  const cab = [t('alColItem'), t('alColCategoria'), t('alColUnidade'), t('alColSaldo'), t('alColNoEstoque'), t('alColNoApoio'),
    t('alColMinimo'), t('alColPrazo'), t('alColPorMes'), t('alColDura'), t('alColSituacao'), t('alColComprar'), t('alColCusto'), t('alColLocal')]
  const linhas = lista.map(i => [
    i.nome, rotuloCategoria(i.categoria), i.unidade, saldoDoItem(i), i.central || 0, i.apoioTotal || 0, i.minimo || 0, i.prazo || 0,
    i.sit.porDia ? Math.round(i.sit.porDia * 30 * 10) / 10 : '', i.sit.dias != null ? Math.floor(i.sit.dias) : '',
    t(`alNivel_${i.sit.nivel}`), ['acabou', 'ja', 'logo'].includes(i.sit.nivel) ? i.sit.sugestao : '',
    i.custoMedio ? String(i.custoMedio).replace('.', ',') : '', i.local || '',
  ])
  baixarCSV(`${t('alArquivoPlanilha')}-${hojeISO()}.csv`, cab, linhas)
}

