// O "⋯" das fichas (aparelho, item do almoxarifado): as ações secundárias
// fora do cartão de decisão, que fica com no máximo duas. É o mesmo menu do
// pedido (css .menu-acoes): suspenso no computador, folha de baixo no celular.
// Cada item leva data-acao; a tela liga os cliques como liga os do cartão.
import { t } from './constants.js'
import { esc } from './utils.js'
import { icone } from './icones.js'
import { empilharVoltar, desempilharVoltar } from './ui.js'
import { registrarLimpador } from './app.js'

// itens: [{ acao, rotulo, icone?, perigo? }]
export function menuAcoesHTML(itens) {
  if (!itens.length) return ''
  return `
    <div class="menu-acoes-wrap">
      <button type="button" class="btn-secondary btn-mais" id="btn-mais-acoes" aria-haspopup="menu" aria-expanded="false" aria-controls="menu-mais-acoes" aria-label="${t('dtMaisAcoes')}" title="${t('dtMaisAcoes')}">${icone('menu', 16)}</button>
      <div class="menu-acoes" id="menu-mais-acoes" role="menu" hidden>
        ${itens.map((m, i) => `
          ${m.perigo && i > 0 ? '<div class="menu-acoes-sep" role="separator"></div>' : ''}
          <button type="button" class="menu-acoes-item${m.perigo ? ' perigo' : ''}" role="menuitem" data-acao="${esc(m.acao)}">${m.icone ? icone(m.icone, 16) : ''}<span>${esc(m.rotulo)}</span></button>`).join('')}
      </div>
    </div>`
}

let _fecharDoc = null

export function ligarMenuAcoes() {
  const btn = document.getElementById('btn-mais-acoes')
  const menu = document.getElementById('menu-mais-acoes')
  if (_fecharDoc) { document.removeEventListener('click', _fecharDoc); document.removeEventListener('keydown', _fecharDoc); _fecharDoc = null }
  if (!btn || !menu) return
  const fechar = () => {
    menu.hidden = true; btn.setAttribute('aria-expanded', 'false')
    if (menu._voltar) { desempilharVoltar(menu._voltar); menu._voltar = null }
  }
  btn.addEventListener('click', e => {
    e.stopPropagation()
    if (!menu.hidden) { fechar(); return }
    menu.hidden = false
    btn.setAttribute('aria-expanded', 'true')
    // Celular: o voltar do Android fecha o menu, sem sair da ficha
    menu._voltar = empilharVoltar(() => { menu._voltar = null; fechar() }, 'menu-mais-acoes')
    menu.querySelector('.menu-acoes-item')?.focus()
  })
  menu.addEventListener('click', e => { if (e.target.closest('.menu-acoes-item')) fechar() })
  menu.addEventListener('keydown', e => {
    const itens = [...menu.querySelectorAll('.menu-acoes-item')]
    const i = itens.indexOf(document.activeElement)
    if (e.key === 'ArrowDown') { e.preventDefault(); itens[(i + 1) % itens.length]?.focus() }
    if (e.key === 'ArrowUp') { e.preventDefault(); itens[(i - 1 + itens.length) % itens.length]?.focus() }
  })
  _fecharDoc = e => {
    if (e.type === 'keydown' && e.key !== 'Escape') return
    if (e.type === 'click' && e.target.closest?.('.menu-acoes-wrap')) return
    if (!menu.hidden) { fechar(); if (e.type === 'keydown') btn.focus() }
  }
  document.addEventListener('click', _fecharDoc)
  document.addEventListener('keydown', _fecharDoc)
  registrarLimpador(() => {
    if (_fecharDoc) { document.removeEventListener('click', _fecharDoc); document.removeEventListener('keydown', _fecharDoc); _fecharDoc = null }
  })
}
