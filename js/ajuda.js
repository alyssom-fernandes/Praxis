// Ajuda "?" (toggletip) dos títulos de campos e opções. Saiu de js/ui.js,
// que passava das 1.200 linhas; quem usa ajuda() importa daqui (e isso liga
// os eventos uma vez só)
import { t } from './constants.js'
import { esc } from './utils.js'

// A explicação de um campo ou opção fica num "?" ao lado do título, e não num
// parágrafo fixo (10/12/2026, pedido do dono: menos texto na tela). Abre com
// toque, clique ou Enter, e não ao passar o mouse (no celular não há passar o
// mouse); fecha com Esc, toque fora ou de novo no "?". O texto vai também para
// uma região que o leitor de tela anuncia.
//   ajuda(texto, rotulo): o HTML do botão; rotulo é o nome do campo
export function ajuda(texto, rotulo = '') {
  return `<button type="button" class="ajuda" aria-expanded="false" aria-label="${esc(t('ajudaSobre', { nome: rotulo }))}" data-ajuda="${esc(texto)}"><span aria-hidden="true">?</span></button>`
}
// O título (de tela, janela ou campo) com o "?" ao lado, numa linha.
//   comAjuda(html, texto, rotulo): html é o título já montado (h1, h2, label…)
export function comAjuda(html, texto, rotulo = '') {
  return `<div class="com-ajuda">${html}${ajuda(texto, rotulo)}</div>`
}
let _ajudaAberta = null
function _bolhaAjuda() {
  let b = document.getElementById('ajuda-bolha')
  if (!b) {
    b = document.createElement('div')
    b.id = 'ajuda-bolha'
    b.className = 'ajuda-bolha'
    b.setAttribute('role', 'status')
    b.hidden = true
    document.body.appendChild(b)
  }
  return b
}
function _fecharAjuda() {
  if (!_ajudaAberta) return
  _ajudaAberta.setAttribute('aria-expanded', 'false')
  _ajudaAberta = null
  const b = document.getElementById('ajuda-bolha')
  if (b) { b.hidden = true; b.textContent = '' }
}
document.addEventListener('click', e => {
  const btn = e.target.closest?.('.ajuda')
  if (!btn) { if (_ajudaAberta && !e.target.closest?.('#ajuda-bolha')) _fecharAjuda(); return }
  e.preventDefault()
  e.stopPropagation()
  if (_ajudaAberta === btn) { _fecharAjuda(); return }
  _fecharAjuda()
  const b = _bolhaAjuda()
  // A bolha fica dentro da janela aberta, se houver (o fundo dela é inerte)
  const casa = btn.closest('.modal-overlay, [role="dialog"]') || document.body
  if (b.parentElement !== casa) casa.appendChild(b)
  b.textContent = btn.dataset.ajuda
  b.hidden = false
  const r = btn.getBoundingClientRect()
  const larg = Math.min(300, window.innerWidth - 24)
  const esq = Math.max(12, Math.min(r.left + r.width / 2 - larg / 2, window.innerWidth - larg - 12))
  const abaixo = r.bottom + 8 + b.offsetHeight < window.innerHeight
  b.style.setProperty('--ajuda-larg', `${larg}px`)
  b.style.setProperty('--ajuda-esq', `${Math.round(esq)}px`)
  b.style.setProperty('--ajuda-topo', `${Math.round(abaixo ? r.bottom + 8 : r.top - 8 - b.offsetHeight)}px`)
  btn.setAttribute('aria-expanded', 'true')
  _ajudaAberta = btn
}, true)
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && _ajudaAberta) { e.stopPropagation(); const b = _ajudaAberta; _fecharAjuda(); b.focus() }
}, true)
document.addEventListener('scroll', e => { if (_ajudaAberta && !e.target?.closest?.('#ajuda-bolha')) _fecharAjuda() }, true)
