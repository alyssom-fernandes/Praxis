// Almoxarifado: cadastro, carga inicial, contagem e etiquetas (04/12/2026).
// A carga inicial é a parte lenta de todo controle de estoque: aqui a lista
// colada da planilha (nome, unidade, quantidade, mínimo) vira os itens com o
// saldo de abertura de uma vez, e a categoria sai do nome. A contagem é a da
// prateleira: digita-se o que há, e a diferença vira acerto com motivo. As
// etiquetas levam o QR (abre a retirada do item), o nome e o mínimo, que é o
// que a pessoa precisa ver na prateleira para saber se é hora de comprar.
import { sessao } from './estado.js'
import { prxToast, abrirModal, fecharModal, initModal, avisoNoFormulario, mostrarSpinner, esconderSpinner, exigirConexao, carregarBiblioteca } from './ui.js'
import { t } from './constants.js'
import { esc, hojeISO } from './utils.js'
import { ajuda } from './ajuda.js'
import { tf, botaoHistorico, prepararHistorico } from './config-comum.js'
import { icone } from './icones.js'
import { papelAlmox } from './modulos.js'
import {
  CATEGORIAS_ALMOX, ICONE_DA_CATEGORIA, UNIDADES_ALMOX, categoriaPeloNome, errosDoItem, lerListaColada, normalizarAlmox, casaComBusca,
} from './almox-regras.js'
import { criarItem, editarItem, gravarMovimento } from './almox-dados.js'
import { A, rotuloCategoria, fmtQ } from './almox-comum.js'
import { matrizQR } from './qr.js'

let _aoMudar = () => {}
const opc = rot => `${rot} <span class="np-opcional">${t('opcional')}</span>`
const _int = v => { if (String(v ?? '').trim() === '') return null; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? Math.round(n) : NaN }

export function htmlDoCadastro() {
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
  const g = (id, rot, html, dica = '', explica = '') => `<div class="form-group" data-campo="${id}"><label for="${id}">${rot}</label>${explica ? ajuda(explica, rot) : ''}${html}${dica ? `<span class="form-hint">${dica}</span>` : ''}</div>`
  return [
    m('al-m-item', `
      <div class="np-linhas">
        ${g('al-it-nome', t('alNomeDoItem'), `<input type="text" id="al-it-nome" maxlength="80" autocomplete="off" placeholder="${t('alNomeDoItemExemplo')}">`)}
      </div>
      <span class="np-secao">${t('alCategoria')}</span>
      <div class="al-cats" id="al-it-cats" role="radiogroup" aria-label="${t('alCategoria')}">
        ${CATEGORIAS_ALMOX.map(c => `<button type="button" class="al-cat" role="radio" aria-checked="false" data-cat="${c}">${icone(ICONE_DA_CATEGORIA[c], 16)}<span>${t(`alCat_${c}`)}</span></button>`).join('')}
      </div>
      <div class="np-linhas">
        ${g('al-it-unidade', t('alUnidade'), `<input type="text" id="al-it-unidade" maxlength="12" list="al-dl-unidades" autocomplete="off" autocapitalize="none">`)}
        <div class="form-group al-so-novo" data-campo="al-it-qtd"><label for="al-it-qtd">${t('alQuantidadeAgora')}</label>
          <input type="number" id="al-it-qtd" min="0" step="1" inputmode="numeric"></div>
        ${g('al-it-minimo', t('alMinimo'), '<input type="number" id="al-it-minimo" min="0" step="1" inputmode="numeric">', '', t('alMinimoDica'))}
        ${g('al-it-prazo', t('alPrazoCompra'), '<input type="number" id="al-it-prazo" min="1" max="180" step="1" inputmode="numeric">', '', t('alPrazoCompraDica'))}
      </div>
      <details class="al-mais-campos" id="al-it-mais">
        <summary>${t('alMaisDetalhes')}</summary>
        <div class="np-linhas">
          ${g('al-it-emb', opc(t('alEmbalagem')), `<input type="text" id="al-it-emb" maxlength="20" placeholder="${t('alEmbalagemExemplo')}">`)}
          ${g('al-it-poremb', opc(t('alPorEmbalagem')), '<input type="number" id="al-it-poremb" min="1" step="1" inputmode="numeric">')}
          ${g('al-it-local', opc(t('alLocal')), `<input type="text" id="al-it-local" maxlength="60" placeholder="${t('alLocalExemplo')}">`)}
          ${g('al-it-codigo', opc(t('alCodigo')), '<input type="text" id="al-it-codigo" maxlength="30" autocomplete="off">')}
        </div>
        <div class="np-linhas" id="al-it-niveis"></div>
      </details>
      <label class="emp-opcao-check al-it-ativo" id="al-it-ativo-linha" hidden><input type="checkbox" id="al-it-ativo"> <span>${t('alItemAtivo')}</span></label>
      <datalist id="al-dl-unidades">${UNIDADES_ALMOX.map(u => `<option value="${u}"></option>`).join('')}</datalist>`, botaoHistorico() + ok('al-m-item')),
    m('al-m-colar', `
      <p class="np-dica">${t('alColarDica')}</p>
      <div class="form-group" data-campo="al-colar-txt"><label for="al-colar-txt">${t('alColarRotulo')}</label>
        <textarea id="al-colar-txt" rows="7" spellcheck="false" placeholder="${t('alColarExemplo')}"></textarea></div>
      <div class="np-linhas">
        ${g('al-colar-prazo', t('alPrazoCompra'), '<input type="number" id="al-colar-prazo" min="1" max="180" step="1" inputmode="numeric" value="7">', '', t('alPrazoPadraoDica'))}
      </div>
      <div class="al-previa" id="al-colar-previa" aria-live="polite"></div>`, ok('al-m-colar')),
    m('al-m-contagem', `
      <div class="search-input-wrap al-busca-folha">
        ${icone('busca', 15)}
        <input type="search" id="al-ct-busca" placeholder="${t('alBuscarItem')}" aria-label="${t('alBuscarItem')}" autocomplete="off">
      </div>
      <div class="al-contagem" id="al-ct-linhas"></div>
      <div class="np-linhas">
        ${g('al-ct-motivo', t('alMotivoDaDiferenca'), `<select id="al-ct-motivo">${['rotina', 'perda', 'semRegistro', 'entradaSemRegistro', 'erro'].map(k => `<option value="${k}">${t(`alMotivo_${k}`)}</option>`).join('')}</select>`)}
      </div>`, ok('al-m-contagem')),
  ].join('')
}

export function ligarCadastro(aoMudar) {
  _aoMudar = aoMudar || (() => {})
  ;['al-m-item', 'al-m-colar', 'al-m-contagem'].forEach(initModal)
  // A categoria acompanha o nome até a pessoa escolher uma
  document.getElementById('al-it-nome').addEventListener('input', e => {
    if (I.catManual) return
    _marcarCategoria(categoriaPeloNome(e.target.value))
  })
  document.getElementById('al-it-cats').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]')
    if (!b) return
    I.catManual = true
    _marcarCategoria(b.dataset.cat)
  })
  document.getElementById('al-m-item-ok').addEventListener('click', _salvarItem)
  const txt = document.getElementById('al-colar-txt')
  let tm
  txt.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(_previaColar, 150) })
  document.getElementById('al-m-colar-ok').addEventListener('click', _salvarColar)
  document.getElementById('al-ct-busca').addEventListener('input', _desenharContagem)
  document.getElementById('al-ct-linhas').addEventListener('input', e => {
    const el = e.target.closest('[data-ct]')
    if (!el) return
    const v = _int(e.target.value)
    C.contados[el.dataset.ct] = v
    const item = A.itens.find(i => i.id === el.dataset.ct)
    const d = Number.isInteger(v) && item ? v - (item.central || 0) : null
    const dif = el.querySelector('.al-ct-dif')
    dif.textContent = d == null ? '' : d === 0 ? t('alConfere') : d > 0 ? `+${fmtQ(d)}` : `−${fmtQ(-d)}`
    dif.className = `al-ct-dif${d > 0 ? ' mais' : d < 0 ? ' menos' : d === 0 ? ' igual' : ''}`
    _rotuloContagem()
  })
  document.getElementById('al-m-contagem-ok').addEventListener('click', _salvarContagem)
}

// ══ Item: cadastro e edição ════════════════════════════════════════
const I = { item: null, cat: 'outros', catManual: false }
function _marcarCategoria(c) {
  I.cat = c
  document.querySelectorAll('#al-it-cats [data-cat]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.cat === c)))
}

export function abrirNovoItem(sugestao = {}) { _abrirItem(null, sugestao) }
export function abrirEditarItem(item) { _abrirItem(item) }

function _abrirItem(item, sug = {}) {
  I.item = item
  I.catManual = !!item
  const d = item || { nome: sug.nome || '', unidade: sug.unidade || 'un', minimo: 0, prazo: 7 }
  document.getElementById('al-m-item-t').textContent = item ? t('alEditarItem') : t('alNovoItem')
  document.getElementById('al-m-item-sub').textContent = item ? item.nome : t('alNovoItemSub')
  const val = (id, v) => { document.getElementById(id).value = v ?? '' }
  val('al-it-nome', d.nome); val('al-it-unidade', d.unidade); val('al-it-qtd', sug.quantidade ?? '')
  val('al-it-minimo', d.minimo); val('al-it-prazo', d.prazo)
  val('al-it-emb', d.embalagem); val('al-it-poremb', d.porEmbalagem); val('al-it-local', d.local); val('al-it-codigo', d.codigo)
  _marcarCategoria(item ? item.categoria : categoriaPeloNome(d.nome))
  document.querySelectorAll('#al-m-item .al-so-novo').forEach(g => { g.hidden = !!item })
  // O nível de cada ponto de apoio (quanto deixar lá)
  document.getElementById('al-it-niveis').innerHTML = A.pontos.map(p => `
    <div class="form-group" data-campo="al-it-nivel-${esc(p.id)}"><label for="al-it-nivel-${esc(p.id)}">${opc(esc(tf('alNivelNoPonto', { ponto: p.nome })))}</label>
      <input type="number" id="al-it-nivel-${esc(p.id)}" data-nivel-ponto="${esc(p.id)}" min="0" step="1" inputmode="numeric" value="${item?.nivelApoio?.[p.id] ?? ''}"></div>`).join('')
  document.getElementById('al-it-mais').open = !!(item && (item.embalagem || item.local || item.codigo))
  // Desativar é do gestor
  const gestor = papelAlmox(sessao.usuario) === 'gestor'
  document.getElementById('al-it-ativo-linha').hidden = !item || !gestor
  document.getElementById('al-it-ativo').checked = item ? item.ativo !== false : true
  document.getElementById('al-m-item-ok').textContent = item ? t('salvarLabel') : t('alCadastrar')
  prepararHistorico('al-m-item', 'item', item?.id, item?.nome)
  abrirModal('al-m-item')
}

function _lerItem() {
  const v = id => document.getElementById(id).value.trim()
  const niveis = {}
  document.querySelectorAll('[data-nivel-ponto]').forEach(el => { const n = _int(el.value); if (n > 0) niveis[el.dataset.nivelPonto] = n })
  const porEmb = _int(v('al-it-poremb'))
  return {
    nome: v('al-it-nome'), categoria: I.cat, unidade: v('al-it-unidade').toLowerCase() || 'un',
    minimo: _int(v('al-it-minimo')) ?? 0, prazo: _int(v('al-it-prazo')) ?? 7,
    embalagem: v('al-it-emb'), porEmbalagem: porEmb && porEmb > 1 ? porEmb : null,
    local: v('al-it-local'), codigo: v('al-it-codigo'), nivelApoio: niveis,
  }
}

async function _salvarItem() {
  const modal = document.getElementById('al-m-item')
  const d = _lerItem()
  const erros = errosDoItem(d)
  if (erros.length) { avisoNoFormulario(modal, t(erros[0][1])); document.getElementById({ nome: 'al-it-nome', unidade: 'al-it-unidade', minimo: 'al-it-minimo', prazo: 'al-it-prazo', porEmbalagem: 'al-it-poremb' }[erros[0][0]] || 'al-it-nome')?.focus(); return }
  const qtd = _int(document.getElementById('al-it-qtd').value)
  if (!I.item && (Number.isNaN(qtd) || (qtd != null && qtd < 0))) { avisoNoFormulario(modal, t('alErroQuantidade')); return }
  // Nome repetido: provavelmente o mesmo item
  const repetido = A.itens.find(i => i.id !== I.item?.id && normalizarAlmox(i.nome) === normalizarAlmox(d.nome))
  if (repetido) { avisoNoFormulario(modal, tf('alItemRepetido', { item: repetido.nome })); return }
  if (!exigirConexao()) return
  mostrarSpinner()
  try {
    if (I.item) {
      const ativo = document.getElementById('al-it-ativo-linha').hidden ? I.item.ativo !== false : document.getElementById('al-it-ativo').checked
      await editarItem(A.empresaId, I.item.id, { ...d, ativo }, I.item, Object.fromEntries(A.pontos.map(p => [p.id, p.nome])))
      prxToast(t('alItemSalvo'), 'success')
    } else {
      await criarItem(A.empresaId, d, qtd || 0)
      prxToast(t('alItemCadastrado'), 'success')
    }
    fecharModal('al-m-item')
    _aoMudar()
  } catch (err) {
    console.error(err)
    avisoNoFormulario(modal, err?.code === 'permission-denied' ? t('alSemPermissao') : t('erroSalvar'))
  } finally {
    esconderSpinner()
  }
}

// ══ Lista colada da planilha ═══════════════════════════════════════
export function abrirColar() {
  document.getElementById('al-m-colar-t').textContent = t('alColarLista')
  document.getElementById('al-m-colar-sub').textContent = t('alColarSub')
  document.getElementById('al-colar-txt').value = ''
  _previaColar()
  abrirModal('al-m-colar')
}
function _lidos() {
  const { itens, erros } = lerListaColada(document.getElementById('al-colar-txt').value)
  const existentes = new Set(A.itens.map(i => normalizarAlmox(i.nome)))
  return { novos: itens.filter(i => !existentes.has(normalizarAlmox(i.nome))), jaExistem: itens.filter(i => existentes.has(normalizarAlmox(i.nome))), erros }
}
function _previaColar() {
  const { novos, jaExistem, erros } = _lidos()
  const btn = document.getElementById('al-m-colar-ok')
  btn.textContent = novos.length === 1 ? t('alCadastrar1') : novos.length ? tf('alCadastrarN', { n: novos.length }) : t('alCadastrar')
  btn.disabled = !novos.length
  document.getElementById('al-colar-previa').innerHTML = `
    ${novos.length ? `<ul class="al-previa-lista">${novos.slice(0, 60).map(i => `
      <li><span class="al-ico" aria-hidden="true">${icone(ICONE_DA_CATEGORIA[i.categoria], 14)}</span><span class="al-previa-nome">${esc(i.nome)}</span>
        <span class="al-previa-dado">${esc(tf('alPreviaDado', { q: fmtQ(i.quantidade), un: i.unidade, min: fmtQ(i.minimo) }))}</span>
        <span class="al-previa-cat">${esc(rotuloCategoria(i.categoria))}</span></li>`).join('')}</ul>` : ''}
    ${jaExistem.length ? `<p class="al-previa-aviso">${esc(tf('alJaExistem', { itens: jaExistem.map(i => i.nome).join(' · ') }))}</p>` : ''}
    ${erros.length ? `<p class="al-previa-aviso erro">${esc(tf('alLinhasComErro', { linhas: erros.map(e => e.linha).join(', ') }))}</p>` : ''}`
}
async function _salvarColar() {
  const modal = document.getElementById('al-m-colar')
  const { novos } = _lidos()
  const prazo = _int(document.getElementById('al-colar-prazo').value)
  if (!novos.length) { avisoNoFormulario(modal, t('alNadaParaCadastrar')); return }
  if (!Number.isInteger(prazo) || prazo < 1 || prazo > 180) { avisoNoFormulario(modal, t('alErroPrazo')); return }
  if (!exigirConexao()) return
  let feitos = 0
  try {
    for (const i of novos) {
      mostrarSpinner(tf('alCadastrando', { n: feitos + 1, total: novos.length }))
      await criarItem(A.empresaId, { nome: i.nome, categoria: i.categoria, unidade: i.unidade, minimo: i.minimo, prazo, nivelApoio: {} }, i.quantidade)
      feitos++
    }
    fecharModal('al-m-colar')
    prxToast(tf(feitos === 1 ? 'alCadastrados1' : 'alCadastrados', { n: feitos }), 'success')
    _aoMudar()
  } catch (err) {
    console.error(err)
    avisoNoFormulario(modal, tf('alCadastradosAte', { n: feitos }))
  } finally {
    esconderSpinner()
  }
}

// ══ Contagem da prateleira ═════════════════════════════════════════
const C = { ids: null, contados: {} }
export function abrirContagem(itemIds = null) {
  C.ids = itemIds
  C.contados = {}
  document.getElementById('al-m-contagem-t').textContent = t('alContagem')
  document.getElementById('al-m-contagem-sub').textContent = t('alContagemSub')
  document.getElementById('al-ct-busca').value = ''
  document.getElementById('al-ct-busca').closest('.search-input-wrap').hidden = !!itemIds
  document.getElementById('al-ct-motivo').value = 'rotina'
  _desenharContagem()
  _rotuloContagem()
  abrirModal('al-m-contagem')
}
function _desenharContagem() {
  const q = document.getElementById('al-ct-busca').value.trim()
  const lista = A.itens.filter(i => i.ativo !== false && (!C.ids || C.ids.includes(i.id)) && casaComBusca(i, q, rotuloCategoria(i.categoria)))
    .sort((a, b) => String(a.local || '').localeCompare(String(b.local || ''), 'pt-BR') || a.nome.localeCompare(b.nome, 'pt-BR'))
  document.getElementById('al-ct-linhas').innerHTML = lista.map(i => {
    const v = C.contados[i.id]
    return `
    <div class="al-ct-linha" data-ct="${esc(i.id)}">
      <span class="al-linha-nome">${esc(i.nome)}<small>${esc([tf('alNoSistema', { n: fmtQ(i.central), un: i.unidade }), i.local].filter(Boolean).join(' · '))}</small></span>
      <input type="number" min="0" step="1" inputmode="numeric" class="al-ct-q" value="${Number.isInteger(v) ? v : ''}" aria-label="${esc(tf('alContadoDeItem', { item: i.nome }))}" placeholder="${t('alContado')}">
      <span class="al-ct-dif" aria-live="polite"></span>
    </div>`
  }).join('') || `<p class="sv-vazio">${t('alNadaBusca')}</p>`
}
function _rotuloContagem() {
  const n = Object.values(C.contados).filter(Number.isInteger).length
  document.getElementById('al-m-contagem-ok').textContent = n ? tf(n === 1 ? 'alRegistrarContagem1' : 'alRegistrarContagemN', { n }) : t('alRegistrarContagem')
}
async function _salvarContagem() {
  const modal = document.getElementById('al-m-contagem')
  const contados = Object.entries(C.contados).filter(([, v]) => v != null)
  if (!contados.length) { avisoNoFormulario(modal, t('alNadaContado')); return }
  if (contados.some(([, v]) => !Number.isInteger(v) || v < 0)) { avisoNoFormulario(modal, t('alErroContado')); return }
  const motivo = t(`alMotivo_${document.getElementById('al-ct-motivo').value}`)
  if (!exigirConexao()) return
  mostrarSpinner()
  let feitos = 0, diferencas = 0
  try {
    for (const [id, contado] of contados) {
      const item = A.itens.find(i => i.id === id)
      if (!item) continue
      const antes = item.central || 0
      if (contado !== antes) diferencas++
      await gravarMovimento(A.empresaId, item, 'acerto', Math.abs(contado - antes), { antes, contado, extra: { motivo: contado !== antes ? motivo : t('alConferido') } })
      feitos++
      delete C.contados[id]
    }
    fecharModal('al-m-contagem')
    prxToast(diferencas === 1 ? t('alOkContagemDif1') : diferencas ? tf('alOkContagemDif', { d: diferencas }) : t('alOkContagem'), 'success')
    _aoMudar()
  } catch (err) {
    console.error(err)
    _desenharContagem()
    avisoNoFormulario(modal, err?.code === 'permission-denied' ? tf('alContagemMudou', { n: feitos }) : t('erroSalvar'))
  } finally {
    esconderSpinner()
  }
}

// ══ Etiquetas da prateleira (PDF) ══════════════════════════════════
// Folha A4 com 3 × 8 etiquetas de 63,5 × 33,9 mm (a folha adesiva comum de
// 24, a mesma das etiquetas de Equipamentos). O QR abre a retirada do item
export const enderecoDoQrDoItem = (empresaId, item) =>
  `${location.origin}/?tela=almox-item&id=${encodeURIComponent(item.id)}&e=${encodeURIComponent(empresaId)}&acao=retirar`
export async function baixarEtiquetasAlmox(lista) {
  if (!lista.length) return
  mostrarSpinner(t('alGerandoEtiquetas'))
  try {
    const { jsPDF } = await carregarBiblioteca('jspdf')
    const pdf = new jsPDF({ format: 'a4', unit: 'mm' })
    const L = 63.5, AL = 33.9, mx = 7.2, my = 12.9, gx = 2.5, porFolha = 24
    const semAcento = s => String(s || '').normalize('NFC')
    lista.forEach((item, k0) => {
      if (k0 && k0 % porFolha === 0) pdf.addPage()
      const k = k0 % porFolha, col = k % 3, lin = Math.floor(k / 3)
      const x = mx + col * (L + gx), y = my + lin * AL
      const { matriz } = matrizQR(enderecoDoQrDoItem(A.empresaId, item))
      const lado = AL - 6, m = lado / matriz.length
      pdf.setFillColor(0, 0, 0)
      matriz.forEach((linha, yy) => linha.forEach((escuro, xx) => { if (escuro) pdf.rect(x + 3 + xx * m, y + 3 + yy * m, m + 0.01, m + 0.01, 'F') }))
      const tx = x + lado + 6, larg = L - lado - 9
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10)
      pdf.text(pdf.splitTextToSize(semAcento(item.nome), larg).slice(0, 2), tx, y + 8)
      pdf.setFont('helvetica', 'normal'); pdf.setFontSize(7.5)
      pdf.text(tf('alEtiquetaMinimo', { n: fmtQ(item.minimo || 0), un: item.unidade }), tx, y + 18)
      pdf.text(tf('alEtiquetaPrazo', { n: item.prazo || 7 }), tx, y + 22)
      pdf.setFontSize(6.5)
      if (item.local) pdf.text(pdf.splitTextToSize(semAcento(item.local), larg).slice(0, 1), tx, y + 26)
      pdf.text('PRAXIS', tx, y + 30)
    })
    pdf.save(`${t('alArquivoEtiquetas')}-${hojeISO()}.pdf`)
  } catch (err) {
    console.error(err)
    prxToast(t('erroExportarPDF'), 'error')
  } finally {
    esconderSpinner()
  }
}
