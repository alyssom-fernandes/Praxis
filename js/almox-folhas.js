// Almoxarifado: as janelas do dia a dia (04/12/2026). Retirada, entrada e
// devolução numa janela só, para vários itens de uma vez, feita para ser
// rápida (a maior queixa de quem usa apps de estoque são os toques a mais):
// a busca já aberta, os itens mais usados à mão, o saldo de cada um à vista,
// o + e − de quantidade, Enter no computador (e no leitor de código, que
// digita e tecla Enter) e as pessoas e setores já usados como sugestão. A
// entrada também chega de um pedido de Compras entregue, linha a linha. A
// reposição do ponto de apoio, a transferência e o estorno ficam aqui também.
import { prxToast, abrirModal, fecharModal, initModal, avisoNoFormulario, mostrarSpinner, esconderSpinner, exigirConexao } from './ui.js'
import { t } from './constants.js'
import { esc } from './utils.js'
import { tf } from './config-comum.js'
import { icone } from './icones.js'
import {
  ICONE_DA_CATEGORIA, casaComBusca, normalizarAlmox, custoMedioNovo, saldoDoItem, reposicaoDoPonto, situacaoDoItem,
} from './almox-regras.js'
import { gravarMovimento, estornar, salvarPonto, lembrarDestino, lerPedido } from './almox-dados.js'
import { A, rotuloCategoria, fmtQ, textoDoMov, sinalDoMov } from './almox-comum.js'

let _aoMudar = () => {}
const opc = rot => `${rot} <span class="np-opcional">${t('opcional')}</span>`
const _itemPorId = id => A.itens.find(i => i.id === id)
const _ativos = () => A.itens.filter(i => i.ativo !== false)
const _int = v => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? Math.round(n) : NaN }
const _num = v => { const s = String(v ?? '').trim().replace(/\./g, '').replace(',', '.'); if (s === '') return null; const n = Number(s); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : NaN }

function _erroDeGravacao(err) {
  console.error(err)
  return err?.code === 'permission-denied' ? t('alErroSaldoMudou') : err?.code === 'unavailable' ? t('alErroSemConexao') : t('erroSalvar')
}

// ── HTML das janelas ───────────────────────────────────────────────
export function htmlDasFolhas() {
  const m = (id, corpo, rodape, classe = '') => `
    <div class="modal-overlay" id="${id}" role="dialog" aria-modal="true" aria-labelledby="${id}-t">
      <div class="modal np-modal sv-modal al-folha ${classe}">
        <div class="modal-header"><div><h2 id="${id}-t"></h2><p class="np-sub" id="${id}-sub"></p></div>
          <button class="btn-icon" data-close-modal aria-label="${t('fechar')}">${icone('x', 16)}</button></div>
        <div class="modal-body">${corpo}</div>
        <div class="modal-footer">${rodape}</div>
      </div>
    </div>`
  const ok = id => `<button class="btn-secondary" data-close-modal>${t('btnCancelar')}</button><button class="btn-primary" id="${id}-ok"></button>`
  return [
    m('al-m-mov', `
      <div class="search-input-wrap al-busca-folha">
        ${icone('busca', 15)}
        <input type="search" id="al-mov-busca" placeholder="${t('alBuscarItem')}" aria-label="${t('alBuscarItem')}" autocomplete="off" enterkeyhint="done" aria-controls="al-mov-res">
      </div>
      <p class="al-dica-res" id="al-mov-dica-res"></p>
      <div class="al-resultados" id="al-mov-res" aria-live="polite"></div>
      <div class="al-linhas" id="al-mov-linhas"></div>
      <p class="al-sem-ligacao" id="al-mov-sem" hidden></p>
      <div class="np-linhas al-destino" id="al-mov-destino">
        <div class="form-group" data-campo="al-mov-quem"><label for="al-mov-quem" id="al-mov-quem-rot"></label>
          <input type="text" id="al-mov-quem" list="al-dl-pessoas" maxlength="80" autocomplete="off" autocapitalize="words" placeholder="${t('alQuemExemplo')}"></div>
        <div class="form-group" data-campo="al-mov-setor"><label for="al-mov-setor">${t('alSetor')}</label>
          <input type="text" id="al-mov-setor" list="al-dl-setores" maxlength="60" autocomplete="off" placeholder="${t('alSetorExemplo')}"></div>
      </div>
      <div class="np-linhas" id="al-mov-compra">
        <div class="form-group" data-campo="al-mov-nota"><label for="al-mov-nota">${opc(t('alNotaFiscal'))}</label>
          <input type="text" id="al-mov-nota" maxlength="60" autocomplete="off"></div>
      </div>
      <div class="np-linhas">
        <div class="form-group" data-campo="al-mov-obs"><label for="al-mov-obs">${opc(t('alObservacao'))}</label>
          <input type="text" id="al-mov-obs" maxlength="200" autocomplete="off"></div>
      </div>
      <datalist id="al-dl-pessoas"></datalist><datalist id="al-dl-setores"></datalist>`, ok('al-m-mov')),
    m('al-m-apoio', `
      <div id="al-apoio-novo" class="np-linhas" hidden>
        <div class="form-group" data-campo="al-apoio-nome"><label for="al-apoio-nome">${t('alNomeDoPonto')}</label>
          <input type="text" id="al-apoio-nome" maxlength="60" placeholder="${t('alNomeDoPontoExemplo')}"></div>
        <div class="form-group" data-campo="al-apoio-local"><label for="al-apoio-local">${opc(t('alOndeFica'))}</label>
          <input type="text" id="al-apoio-local" maxlength="60"></div>
      </div>
      <div id="al-apoio-uso">
        <div class="np-linhas" id="al-apoio-escolha">
          <div class="form-group" data-campo="al-apoio-ponto"><label for="al-apoio-ponto">${t('alPontoDeApoio')}</label>
            <select id="al-apoio-ponto"></select></div>
        </div>
        <p class="np-dica">${t('alReposicaoDica')}</p>
        <div class="al-repor" id="al-apoio-linhas"></div>
        <div class="search-input-wrap al-busca-folha">
          ${icone('novo', 15)}
          <input type="search" id="al-apoio-busca" placeholder="${t('alLevarOutroItem')}" aria-label="${t('alLevarOutroItem')}" autocomplete="off" enterkeyhint="done">
        </div>
        <div class="al-resultados" id="al-apoio-res"></div>
        <button type="button" class="btn-ghost al-novo-ponto" id="al-apoio-criar">${t('alNovoPonto')}</button>
      </div>`, ok('al-m-apoio')),
    m('al-m-transf', `
      <div class="np-linhas">
        <div class="form-group" data-campo="al-tr-ponto"><label for="al-tr-ponto">${t('alPontoDeApoio')}</label><select id="al-tr-ponto"></select></div>
        <div class="form-group" data-campo="al-tr-q"><label for="al-tr-q" id="al-tr-q-rot"></label>
          <input type="number" id="al-tr-q" min="1" step="1" inputmode="numeric"></div>
      </div>
      <p class="np-dica" id="al-tr-dica"></p>`, ok('al-m-transf'), 'cfg-modal-sm'),
    m('al-m-estorno', `
      <div class="al-estorno-resumo" id="al-est-resumo"></div>
      <div class="np-linhas">
        <div class="form-group" data-campo="al-est-motivo"><label for="al-est-motivo">${t('alMotivo')}</label>
          <input type="text" id="al-est-motivo" maxlength="120" placeholder="${t('alMotivoEstornoExemplo')}"></div>
      </div>
      <p class="np-dica">${t('alEstornoDica')}</p>`, ok('al-m-estorno'), 'cfg-modal-sm'),
  ].join('')
}

export function ligarFolhas(aoMudar) {
  _aoMudar = aoMudar || (() => {})
  ;['al-m-mov', 'al-m-apoio', 'al-m-transf', 'al-m-estorno'].forEach(initModal)
  _ligarMov()
  _ligarApoio()
  document.getElementById('al-m-transf-ok').addEventListener('click', _salvarTransf)
  document.getElementById('al-m-estorno-ok').addEventListener('click', _salvarEstorno)
}

// ══ Retirada, entrada e devolução ══════════════════════════════════
const F = { modo: 'retirada', linhas: [], pedido: null, semLigacao: [] }

export function abrirRetirada(itemIds = []) { _abrirMov('retirada', itemIds) }
export function abrirDevolucao(itemIds = []) { _abrirMov('devolucao', itemIds) }
export async function abrirEntrada({ itemIds = [], pedidoId = '' } = {}) {
  _abrirMov('entrada', itemIds)
  if (pedidoId) await _carregarPedido(pedidoId)
}

function _abrirMov(modo, itemIds) {
  F.modo = modo
  F.linhas = itemIds.map(_itemPorId).filter(Boolean).map(item => ({ item, q: 1, valor: null }))
  F.pedido = null
  F.semLigacao = []
  const titulo = { retirada: 'alRetiradaTitulo', entrada: 'alEntradaTitulo', devolucao: 'alDevolucaoTitulo' }[modo]
  const sub = { retirada: 'alRetiradaSub', entrada: 'alEntradaSub', devolucao: 'alDevolucaoSub' }[modo]
  document.getElementById('al-m-mov-t').textContent = t(titulo)
  document.getElementById('al-m-mov-sub').textContent = t(sub)
  document.getElementById('al-mov-quem-rot').innerHTML = modo === 'devolucao' ? opc(t('alQuemDevolveu')) : esc(t('alQuemRecebeu'))
  document.getElementById('al-mov-destino').hidden = modo === 'entrada'
  document.getElementById('al-mov-compra').hidden = modo !== 'entrada'
  ;['al-mov-busca', 'al-mov-quem', 'al-mov-setor', 'al-mov-nota', 'al-mov-obs'].forEach(id => { document.getElementById(id).value = '' })
  document.getElementById('al-mov-sem').hidden = true
  // As sugestões: pessoas (com o último setor) e setores já usados, e as unidades
  const pessoas = (A.config.pessoas || []).map(p => p.nome)
  document.getElementById('al-dl-pessoas').innerHTML = pessoas.map(n => `<option value="${esc(n)}"></option>`).join('')
  const setores = [...new Set([...(A.config.setores || []), ...(A.config.pessoas || []).map(p => p.setor).filter(Boolean)])]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
  document.getElementById('al-dl-setores').innerHTML = setores.map(s => `<option value="${esc(s)}"></option>`).join('')
  _desenharLinhas()
  _desenharResultados()
  abrirModal('al-m-mov')
}

function _ligarMov() {
  const busca = document.getElementById('al-mov-busca')
  busca.addEventListener('input', _desenharResultados)
  // Enter: o primeiro resultado entra na lista (o leitor de código também tecla Enter)
  busca.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    const primeiro = document.querySelector('#al-mov-res [data-add]')
    if (primeiro) _adicionar(primeiro.dataset.add)
  })
  document.getElementById('al-mov-res').addEventListener('click', e => {
    const b = e.target.closest('[data-add]')
    if (b) _adicionar(b.dataset.add)
  })
  const linhas = document.getElementById('al-mov-linhas')
  linhas.addEventListener('click', e => {
    const l = e.target.closest('[data-linha]')
    if (!l) return
    const linha = F.linhas.find(x => x.item.id === l.dataset.linha)
    if (!linha) return
    if (e.target.closest('[data-tirar]')) { F.linhas = F.linhas.filter(x => x !== linha); _desenharLinhas(); _desenharResultados(); busca.focus(); return }
    const passo = e.target.closest('[data-passo]')
    if (passo) {
      const k = Number(passo.dataset.passo)
      linha.q = Math.max(1, (Number.isFinite(linha.q) ? linha.q : 1) + k)
      l.querySelector('.al-q').value = linha.q
      _avisoDaLinha(l, linha)
    }
  })
  linhas.addEventListener('input', e => {
    const l = e.target.closest('[data-linha]')
    const linha = l && F.linhas.find(x => x.item.id === l.dataset.linha)
    if (!linha) return
    if (e.target.classList.contains('al-q')) { linha.q = _int(e.target.value); _avisoDaLinha(l, linha) }
    if (e.target.classList.contains('al-valor')) linha.valor = _num(e.target.value)
  })
  // Enter na quantidade volta para a busca (o próximo item)
  linhas.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('.al-q, .al-valor')) { e.preventDefault(); busca.focus() }
  })
  // A pessoa escolhida traz o setor dela
  document.getElementById('al-mov-quem').addEventListener('change', e => {
    const p = (A.config.pessoas || []).find(x => x.nome === e.target.value.trim())
    const setor = document.getElementById('al-mov-setor')
    if (p?.setor && !setor.value.trim()) setor.value = p.setor
  })
  document.getElementById('al-m-mov-ok').addEventListener('click', _salvarMov)
}

function _adicionar(id) {
  const item = _itemPorId(id)
  if (!item) return
  const ja = F.linhas.find(x => x.item.id === id)
  if (ja) ja.q = (Number.isFinite(ja.q) ? ja.q : 0) + 1
  else F.linhas.push({ item, q: 1, valor: null })
  const busca = document.getElementById('al-mov-busca')
  busca.value = ''
  _desenharLinhas()
  _desenharResultados()
  busca.focus()
}

// Sem busca: os itens que mais saem (retirada) ou os que estão acabando (entrada)
function _desenharResultados() {
  const q = document.getElementById('al-mov-busca').value.trim()
  const escolhidos = new Set(F.linhas.map(x => x.item.id))
  const agora = Date.now()
  let lista = _ativos().filter(i => !escolhidos.has(i.id))
  let dica = ''
  if (q) lista = lista.filter(i => casaComBusca(i, q, rotuloCategoria(i.categoria)))
  else if (F.linhas.length) lista = []
  else if (F.modo === 'entrada') {
    lista = lista.map(i => ({ i, s: situacaoDoItem(i, agora) })).filter(x => ['acabou', 'ja', 'logo'].includes(x.s.nivel)).map(x => x.i)
    dica = lista.length ? t('alSugestaoEntrada') : ''
  } else {
    lista = lista.map(i => ({ i, s: situacaoDoItem(i, agora) })).filter(x => x.s.porDia > 0 && saldoDoItem(x.i) > 0)
      .sort((a, b) => b.s.porDia - a.s.porDia).map(x => x.i)
    dica = lista.length ? t('alSugestaoRetirada') : ''
  }
  document.getElementById('al-mov-dica-res').textContent = dica
  const res = document.getElementById('al-mov-res')
  res.innerHTML = lista.slice(0, 6).map(i => `
    <button type="button" class="al-res" data-add="${esc(i.id)}">
      <span class="al-ico" aria-hidden="true">${icone(ICONE_DA_CATEGORIA[i.categoria] || 'caixa', 16)}</span>
      <span class="al-res-nome">${esc(i.nome)}</span>
      <span class="al-res-saldo">${esc(tf('alSaldoCurto', { n: fmtQ(F.modo === 'retirada' ? i.central : saldoDoItem(i)), un: i.unidade }))}</span>
      ${icone('novo', 14)}
    </button>`).join('') || (q ? `<p class="al-nada-res">${t('alNadaBusca')}</p>` : '')
}

function _desenharLinhas() {
  const alvo = document.getElementById('al-mov-linhas')
  const ent = F.modo === 'entrada'
  alvo.innerHTML = F.linhas.map(({ item: i, q, valor }) => {
    const porEmb = Math.max(1, Number(i.porEmbalagem) || 1)
    return `
    <div class="al-linha" data-linha="${esc(i.id)}">
      <span class="al-linha-nome">${esc(i.nome)}
        <small>${esc(F.modo === 'retirada' ? tf('alNoEstoqueAgora', { n: fmtQ(i.central), un: i.unidade }) : tf('alSaldoAgora', { n: fmtQ(saldoDoItem(i)), un: i.unidade }))}</small></span>
      <span class="al-passo" role="group" aria-label="${esc(tf('alQuantidadeDe', { item: i.nome }))}">
        <button type="button" class="btn-icon" data-passo="-1" aria-label="${t('alMenos')}">${icone('menos', 16)}</button>
        <input type="number" class="al-q" min="1" step="1" inputmode="numeric" value="${Number.isFinite(q) ? q : ''}" aria-label="${esc(tf('alQuantidadeEm', { un: i.unidade }))}">
        <button type="button" class="btn-icon" data-passo="1" aria-label="${t('alMaisUm')}">${icone('novo', 16)}</button>
      </span>
      ${ent ? `<div class="al-linha-extra">
        ${porEmb > 1 ? `<button type="button" class="btn-ghost al-emb" data-passo="${porEmb}">${esc(tf('alMaisEmbalagem', { emb: i.embalagem || t('alEmbalagem'), n: porEmb }))}</button>` : ''}
        <input type="text" class="al-valor" inputmode="decimal" value="${valor != null && !Number.isNaN(valor) ? String(valor).replace('.', ',') : ''}" placeholder="${esc(tf('alValorPor', { un: i.unidade }))}" aria-label="${esc(tf('alValorUnitarioDe', { item: i.nome }))}">
      </div>` : ''}
      <button type="button" class="btn-icon al-tirar" data-tirar aria-label="${esc(tf('alTirarDaLista', { item: i.nome }))}">${icone('x', 14)}</button>
      <span class="al-linha-aviso" role="status"></span>
    </div>`
  }).join('')
  alvo.querySelectorAll('[data-linha]').forEach(l => _avisoDaLinha(l, F.linhas.find(x => x.item.id === l.dataset.linha)))
  const n = F.linhas.length
  const rot = { retirada: ['alRegistrarRetirada', 'alRegistrarRetiradaN'], entrada: ['alRegistrarEntrada', 'alRegistrarEntradaN'], devolucao: ['alRegistrarDevolucao', 'alRegistrarDevolucaoN'] }[F.modo]
  document.getElementById('al-m-mov-ok').textContent = n > 1 ? tf(rot[1], { n }) : t(rot[0])
}

// Na retirada, a linha avisa na hora quando passa do que há no estoque central
function _avisoDaLinha(l, linha) {
  const aviso = l?.querySelector('.al-linha-aviso')
  if (!aviso || !linha) return
  const passou = F.modo === 'retirada' && Number.isFinite(linha.q) && linha.q > (linha.item.central || 0)
  aviso.textContent = passou ? tf('alSoHa', { n: fmtQ(linha.item.central), un: linha.item.unidade }) : ''
  l.classList.toggle('passou', passou)
}

// ── Entrada de um pedido de Compras ────────────────────────────────
// Cada linha do pedido procura o item do almoxarifado pelo nome; a que não
// acha fica listada, para cadastrar
function _parecido(desc, item) {
  const a = normalizarAlmox(desc), b = normalizarAlmox(item.nome)
  if (!a || !b) return 0
  if (a.includes(b) || b.includes(a)) return 1
  const pa = new Set(a.split(' ').filter(p => p.length > 2))
  const pb = b.split(' ').filter(p => p.length > 2)
  if (!pb.length) return 0
  return pb.filter(p => pa.has(p)).length / pb.length
}
async function _carregarPedido(id) {
  try {
    const p = await lerPedido(id)
    if (!p) return
    F.pedido = p
    const itens = Array.isArray(p.itens) && p.itens.length ? p.itens : [{ descricao: p.titulo, quantidade: p.quantidade || 1, unidade: p.unidade || 'un' }]
    for (const li of itens) {
      const melhor = _ativos().map(item => ({ item, s: _parecido(li.descricao, item) })).sort((a, b) => b.s - a.s)[0]
      if (!melhor || melhor.s < 0.5) { F.semLigacao.push(li.descricao); continue }
      const item = melhor.item
      // "2 cx" de um item que se conta em unidades e vem em caixa de 50: 100
      const porEmb = Math.max(1, Number(item.porEmbalagem) || 1)
      const emEmb = porEmb > 1 && normalizarAlmox(li.unidade) === normalizarAlmox(item.embalagem || '')
      const fator = emEmb ? porEmb : 1
      const q = Math.max(1, Math.round((Number(li.quantidade) || 1) * fator))
      const valor = Number(li.valorUnitario) > 0 ? Math.round(Number(li.valorUnitario) / fator * 100) / 100 : null
      const ja = F.linhas.find(x => x.item.id === item.id)
      if (ja) ja.q += q
      else F.linhas.push({ item, q, valor })
    }
    document.getElementById('al-m-mov-sub').textContent = tf('alEntradaDoPedidoSub', { n: p.numeroPedido || '', forn: p.fornecedorNome || '' })
    const sem = document.getElementById('al-mov-sem')
    sem.hidden = !F.semLigacao.length
    sem.textContent = F.semLigacao.length ? tf('alSemLigacao', { itens: F.semLigacao.join(' · ') }) : ''
    _desenharLinhas()
    _desenharResultados()
  } catch (err) {
    console.error(err)
    prxToast(t('alErroPedido'), 'error')
  }
}

async function _salvarMov() {
  const modal = document.getElementById('al-m-mov')
  const quem = document.getElementById('al-mov-quem').value.trim()
  const setor = document.getElementById('al-mov-setor').value.trim()
  const nota = document.getElementById('al-mov-nota').value.trim()
  const obs = document.getElementById('al-mov-obs').value.trim()
  if (!F.linhas.length) { avisoNoFormulario(modal, t('alEscolhaItem')); document.getElementById('al-mov-busca').focus(); return }
  const ruim = F.linhas.find(x => !Number.isInteger(x.q) || x.q < 1)
  if (ruim) { avisoNoFormulario(modal, tf('alQuantidadeInvalida', { item: ruim.item.nome })); return }
  if (F.modo === 'retirada') {
    const passou = F.linhas.find(x => x.q > (x.item.central || 0))
    if (passou) { avisoNoFormulario(modal, tf('alSoHaItem', { n: fmtQ(passou.item.central), un: passou.item.unidade, item: passou.item.nome })); return }
    if (!quem) { avisoNoFormulario(modal, t('alDigaQuem')); document.getElementById('al-mov-quem').focus(); return }
  }
  if (F.modo !== 'entrada' && !setor) { avisoNoFormulario(modal, t('alDigaSetor')); document.getElementById('al-mov-setor').focus(); return }
  if (F.modo === 'entrada' && F.linhas.some(x => Number.isNaN(x.valor))) { avisoNoFormulario(modal, t('alValorInvalido')); return }
  if (!exigirConexao()) return
  mostrarSpinner()
  let feitos = 0
  try {
    for (const linha of [...F.linhas]) {
      const { item, q } = linha
      const extra = F.modo === 'entrada'
        ? { valorUnit: linha.valor ?? undefined, nota, obs, pedidoId: F.pedido?.id, pedidoNum: F.pedido?.numeroPedido }
        : { recebidoPor: quem, setor, obs, valorUnit: item.custoMedio > 0 ? item.custoMedio : undefined }
      const custoMedio = F.modo === 'entrada' && linha.valor != null ? custoMedioNovo(saldoDoItem(item), item.custoMedio, q, linha.valor) : undefined
      await gravarMovimento(A.empresaId, item, F.modo, q, { extra, custoMedio })
      F.linhas = F.linhas.filter(x => x !== linha)
      feitos++
    }
    if (F.modo !== 'entrada' && (setor || quem)) A.config = await lembrarDestino(A.empresaId, A.config, { setor, pessoa: quem }).catch(() => A.config)
    fecharModal('al-m-mov')
    const chave = { retirada: ['alOkRetirada', 'alOkRetiradaN'], entrada: ['alOkEntrada', 'alOkEntradaN'], devolucao: ['alOkDevolucao', 'alOkDevolucaoN'] }[F.modo]
    prxToast(feitos > 1 ? tf(chave[1], { n: feitos }) : t(chave[0]), 'success')
    _aoMudar()
  } catch (err) {
    _desenharLinhas()
    avisoNoFormulario(modal, feitos ? tf('alParteGravada', { n: feitos, erro: _erroDeGravacao(err) }) : _erroDeGravacao(err))
  } finally {
    esconderSpinner()
  }
}

// ══ Ponto de apoio: reposição pelo nível ════════════════════════════
const R = { pontoId: '', linhas: [], criando: false }

export function abrirReposicao(pontoId = '') {
  R.pontoId = pontoId || A.pontos[0]?.id || ''
  R.criando = !A.pontos.length
  document.getElementById('al-m-apoio-t').textContent = t('alReporPonto')
  document.getElementById('al-m-apoio-sub').textContent = t('alReporPontoSub')
  _desenharApoio()
  abrirModal('al-m-apoio')
}

function _itensDoPonto(p) {
  return _ativos().filter(i => (i.apoio?.[p] || 0) > 0 || (i.nivelApoio?.[p] || 0) > 0)
}
function _desenharApoio() {
  const criando = R.criando
  document.getElementById('al-apoio-novo').hidden = !criando
  document.getElementById('al-apoio-uso').hidden = criando
  document.getElementById('al-m-apoio-ok').textContent = criando ? t('alCriarPonto') : t('alRegistrarReposicao')
  if (criando) { document.getElementById('al-apoio-nome').value = ''; document.getElementById('al-apoio-local').value = ''; return }
  const sel = document.getElementById('al-apoio-ponto')
  sel.innerHTML = A.pontos.map(p => `<option value="${esc(p.id)}"${p.id === R.pontoId ? ' selected' : ''}>${esc(p.nome)}${p.local ? ` · ${esc(p.local)}` : ''}</option>`).join('')
  document.getElementById('al-apoio-escolha').hidden = A.pontos.length < 2
  const p = R.pontoId
  const vistos = new Set(R.linhas.filter(l => l.ponto === p).map(l => l.item.id))
  R.linhas = R.linhas.filter(l => l.ponto === p)
  for (const item of _itensDoPonto(p)) if (!vistos.has(item.id)) R.linhas.push({ item, ponto: p, contado: null, levar: null })
  document.getElementById('al-apoio-busca').value = ''
  document.getElementById('al-apoio-res').innerHTML = ''
  _desenharLinhasApoio()
}
function _desenharLinhasApoio() {
  const p = R.pontoId
  document.getElementById('al-apoio-linhas').innerHTML = R.linhas.length ? R.linhas.map(l => {
    const i = l.item
    const noPonto = i.apoio?.[p] || 0
    const nivel = i.nivelApoio?.[p] || 0
    const r = Number.isInteger(l.contado) ? reposicaoDoPonto(noPonto, l.contado, nivel) : null
    return `
      <div class="al-repor-linha" data-repor="${esc(i.id)}">
        <span class="al-linha-nome">${esc(i.nome)}
          <small>${esc([tf('alDeixadoLa', { n: fmtQ(noPonto), un: i.unidade }), nivel ? tf('alNivelDoPonto', { n: fmtQ(nivel) }) : '', tf('alNoEstoqueAgora', { n: fmtQ(i.central), un: i.unidade })].filter(Boolean).join(' · '))}</small></span>
        <label class="al-repor-campo"><span>${t('alSobrou')}</span>
          <input type="number" class="al-contado" min="0" step="1" inputmode="numeric" value="${Number.isInteger(l.contado) ? l.contado : ''}" ${noPonto ? '' : 'disabled'}></label>
        <label class="al-repor-campo"><span>${t('alLevarAgora')}</span>
          <input type="number" class="al-levar" min="0" step="1" inputmode="numeric" value="${Number.isInteger(l.levar) ? l.levar : ''}"></label>
        <span class="al-repor-res" role="status">${r?.erro ? esc(t(r.erro)) : r ? esc(tf(r.consumo === 1 ? 'alUsou1' : 'alUsou', { n: fmtQ(r.consumo), un: i.unidade })) : ''}</span>
      </div>`
  }).join('') : `<p class="sv-vazio">${t('alPontoVazio')}</p>`
}

function _ligarApoio() {
  document.getElementById('al-apoio-ponto').addEventListener('change', e => { R.pontoId = e.target.value; _desenharApoio() })
  document.getElementById('al-apoio-criar').addEventListener('click', () => { R.criando = true; _desenharApoio(); document.getElementById('al-apoio-nome').focus() })
  const linhas = document.getElementById('al-apoio-linhas')
  linhas.addEventListener('input', e => {
    const el = e.target.closest('[data-repor]')
    const l = el && R.linhas.find(x => x.item.id === el.dataset.repor)
    if (!l) return
    const v = e.target.value === '' ? null : _int(e.target.value)
    if (e.target.classList.contains('al-contado')) {
      l.contado = v
      // A sugestão de quanto levar: completar o nível (ou repor o que se usou)
      const noPonto = l.item.apoio?.[R.pontoId] || 0
      const nivel = l.item.nivelApoio?.[R.pontoId] || 0
      const r = Number.isInteger(v) ? reposicaoDoPonto(noPonto, v, nivel) : null
      if (r && !r.erro && !el.querySelector('.al-levar').dataset.mexido) {
        l.levar = Math.min(l.item.central || 0, nivel ? r.repor : r.consumo)
        el.querySelector('.al-levar').value = l.levar || ''
      }
      el.querySelector('.al-repor-res').textContent = !r ? '' : r.erro ? t(r.erro) : tf(r.consumo === 1 ? 'alUsou1' : 'alUsou', { n: fmtQ(r.consumo), un: l.item.unidade })
    } else if (e.target.classList.contains('al-levar')) {
      l.levar = v
      e.target.dataset.mexido = '1'
    }
  })
  const busca = document.getElementById('al-apoio-busca')
  busca.addEventListener('input', () => {
    const q = busca.value.trim()
    const ja = new Set(R.linhas.map(l => l.item.id))
    document.getElementById('al-apoio-res').innerHTML = !q ? '' : _ativos().filter(i => !ja.has(i.id) && casaComBusca(i, q, rotuloCategoria(i.categoria))).slice(0, 5).map(i => `
      <button type="button" class="al-res" data-add-apoio="${esc(i.id)}"><span class="al-ico" aria-hidden="true">${icone(ICONE_DA_CATEGORIA[i.categoria] || 'caixa', 16)}</span>
        <span class="al-res-nome">${esc(i.nome)}</span><span class="al-res-saldo">${esc(tf('alSaldoCurto', { n: fmtQ(i.central), un: i.unidade }))}</span>${icone('novo', 14)}</button>`).join('')
  })
  document.getElementById('al-apoio-res').addEventListener('click', e => {
    const b = e.target.closest('[data-add-apoio]')
    const item = b && _itemPorId(b.dataset.addApoio)
    if (!item) return
    R.linhas.push({ item, ponto: R.pontoId, contado: null, levar: null })
    busca.value = ''
    document.getElementById('al-apoio-res').innerHTML = ''
    _desenharLinhasApoio()
    document.querySelector(`[data-repor="${CSS.escape(item.id)}"] .al-levar`)?.focus()
  })
  document.getElementById('al-m-apoio-ok').addEventListener('click', _salvarApoio)
}

async function _salvarApoio() {
  const modal = document.getElementById('al-m-apoio')
  if (R.criando) {
    const nome = document.getElementById('al-apoio-nome').value.trim()
    if (!nome) { avisoNoFormulario(modal, t('alDigaNomeDoPonto')); return }
    if (!exigirConexao()) return
    mostrarSpinner()
    try {
      R.pontoId = await salvarPonto(A.empresaId, { nome, local: document.getElementById('al-apoio-local').value.trim() })
      A.pontos = [...A.pontos.filter(p => p.id !== R.pontoId), { id: R.pontoId, nome, ativo: true }]
      R.criando = false
      _desenharApoio()
      prxToast(t('alPontoCriado'), 'success')
    } catch (err) {
      avisoNoFormulario(modal, _erroDeGravacao(err))
    } finally {
      esconderSpinner()
    }
    return
  }
  const p = R.pontoId
  const ponto = A.pontos.find(x => x.id === p)
  const tarefas = []
  for (const l of R.linhas) {
    const noPonto = l.item.apoio?.[p] || 0
    if (l.contado != null) {
      const r = reposicaoDoPonto(noPonto, l.contado, l.item.nivelApoio?.[p] || 0)
      if (r.erro) { avisoNoFormulario(modal, `${l.item.nome}: ${t(r.erro)}`); return }
      if (r.consumo > 0) tarefas.push({ item: l.item, tipo: 'consumo_apoio', q: r.consumo })
    }
    if (l.levar != null) {
      if (!Number.isInteger(l.levar) || l.levar < 0) { avisoNoFormulario(modal, tf('alQuantidadeInvalida', { item: l.item.nome })); return }
      if (l.levar > (l.item.central || 0)) { avisoNoFormulario(modal, tf('alSoHaItem', { n: fmtQ(l.item.central), un: l.item.unidade, item: l.item.nome })); return }
      if (l.levar > 0) tarefas.push({ item: l.item, tipo: 'para_apoio', q: l.levar })
    }
  }
  if (!tarefas.length) { avisoNoFormulario(modal, t('alNadaParaRegistrar')); return }
  if (!exigirConexao()) return
  mostrarSpinner()
  let feitos = 0
  try {
    for (const tarefa of tarefas) {
      await gravarMovimento(A.empresaId, tarefa.item, tarefa.tipo, tarefa.q, { ponto: p, pontoNome: ponto?.nome || '' })
      feitos++
    }
    R.linhas = []
    fecharModal('al-m-apoio')
    prxToast(t('alOkReposicao'), 'success')
    _aoMudar()
  } catch (err) {
    avisoNoFormulario(modal, feitos ? tf('alParteGravada', { n: feitos, erro: _erroDeGravacao(err) }) : _erroDeGravacao(err))
  } finally {
    esconderSpinner()
  }
}

// ══ Levar ao ponto de apoio / trazer de volta (um item) ═══════════════
const T = { item: null, sentido: 'para_apoio' }
export function abrirTransferencia(item, sentido = 'para_apoio') {
  if (!A.pontos.length) { abrirReposicao(); return }
  T.item = item
  T.sentido = sentido
  const sel = document.getElementById('al-tr-ponto')
  const pontos = sentido === 'do_apoio' ? A.pontos.filter(p => (item.apoio?.[p.id] || 0) > 0) : A.pontos
  sel.innerHTML = pontos.map(p => `<option value="${esc(p.id)}">${esc(p.nome)}</option>`).join('')
  document.getElementById('al-m-transf-t').textContent = t(sentido === 'do_apoio' ? 'alTrazerDoPonto' : 'alLevarAoPonto')
  document.getElementById('al-m-transf-sub').textContent = item.nome
  document.getElementById('al-tr-q-rot').textContent = tf('alQuantidadeEm', { un: item.unidade })
  document.getElementById('al-tr-q').value = ''
  document.getElementById('al-tr-dica').textContent = t(sentido === 'do_apoio' ? 'alTrazerDica' : 'alLevarDica')
  document.getElementById('al-m-transf-ok').textContent = t(sentido === 'do_apoio' ? 'alTrazer' : 'alLevar')
  abrirModal('al-m-transf')
}
async function _salvarTransf() {
  const modal = document.getElementById('al-m-transf')
  const p = document.getElementById('al-tr-ponto').value
  const q = _int(document.getElementById('al-tr-q').value)
  const item = _itemPorId(T.item.id) || T.item
  const max = T.sentido === 'do_apoio' ? (item.apoio?.[p] || 0) : (item.central || 0)
  if (!p) { avisoNoFormulario(modal, t('alEscolhaPonto')); return }
  if (!Number.isInteger(q) || q < 1) { avisoNoFormulario(modal, tf('alQuantidadeInvalida', { item: item.nome })); return }
  if (q > max) { avisoNoFormulario(modal, tf('alSoHa', { n: fmtQ(max), un: item.unidade })); return }
  if (!exigirConexao()) return
  mostrarSpinner()
  try {
    await gravarMovimento(A.empresaId, item, T.sentido, q, { ponto: p, pontoNome: A.pontos.find(x => x.id === p)?.nome || '' })
    fecharModal('al-m-transf')
    prxToast(t(T.sentido === 'do_apoio' ? 'alOkTrazido' : 'alOkLevado'), 'success')
    _aoMudar()
  } catch (err) {
    avisoNoFormulario(modal, _erroDeGravacao(err))
  } finally {
    esconderSpinner()
  }
}

// ══ Estorno ════════════════════════════════════════════════════════
const E = { item: null, mov: null }
export function abrirEstorno(item, mov) {
  E.item = item
  E.mov = mov
  document.getElementById('al-m-estorno-t').textContent = t('alEstornarTitulo')
  document.getElementById('al-m-estorno-sub').textContent = item.nome
  document.getElementById('al-est-resumo').innerHTML = `
    <p class="al-estorno-linha"><strong>${esc(t(`alMov_${mov.tipo}`))} · ${esc(sinalDoMov(mov))} ${esc(mov.unidade || item.unidade)}</strong></p>
    <p class="al-estorno-linha">${esc(textoDoMov(mov))}</p>`
  document.getElementById('al-est-motivo').value = ''
  document.getElementById('al-m-estorno-ok').textContent = t('alEstornar')
  abrirModal('al-m-estorno')
}
async function _salvarEstorno() {
  const modal = document.getElementById('al-m-estorno')
  const motivo = document.getElementById('al-est-motivo').value.trim()
  if (!motivo) { avisoNoFormulario(modal, t('alDigaMotivo')); return }
  // O estorno não deixa o saldo negativo (a retirada de algo que já saiu de novo)
  const item = _itemPorId(E.item.id) || E.item
  const volta = -((E.mov.dCentral || 0))
  if ((item.central || 0) + volta < 0 || (E.mov.ponto && (item.apoio?.[E.mov.ponto] || 0) - (E.mov.dApoio || 0) < 0)) {
    avisoNoFormulario(modal, t('alEstornoNegativo'))
    return
  }
  if (!exigirConexao()) return
  mostrarSpinner()
  try {
    await estornar(A.empresaId, item, E.mov, motivo)
    fecharModal('al-m-estorno')
    prxToast(t('alOkEstorno'), 'success')
    _aoMudar()
  } catch (err) {
    avisoNoFormulario(modal, _erroDeGravacao(err))
  } finally {
    esconderSpinner()
  }
}

