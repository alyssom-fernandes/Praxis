// Folha "Filtros" do celular (estética 08/12): os seletores de uma lista
// (unidade e tipo nos Equipamentos, empresa no Almoxarifado) saem do alto da
// tela e abrem numa folha de baixo, como os filtros dos Pedidos. O bloco é o
// mesmo elemento da tela: vai para a folha e volta ao fechar, com os ouvintes
// de "change" que a tela já ligou. No computador, o botão não aparece.
import { t } from './constants.js'
import { icone } from './icones.js'
import { empilharVoltar, desempilharVoltar } from './ui.js'

// O botão (só ícone) que fica ao lado da busca
export const botaoFiltrosHTML = id => `
  <button type="button" class="btn-secondary btn-filtros-folha" id="${id}" aria-haspopup="dialog" aria-label="${t('filtros')}" title="${t('filtros')}" hidden>${icone('filtros', 18)}</button>`

// ativo(): true quando algum filtro está ligado (o botão acende)
export function ligarFolhaFiltros(btn, bloco, { ativo = () => false } = {}) {
  if (!btn || !bloco) return { atualizar: () => {} }
  // O bloco pode ser o próprio seletor (a empresa do Almoxarifado)
  const seletores = () => (bloco.matches('select') ? [bloco] : [...bloco.querySelectorAll('select')])
  const atualizar = () => {
    btn.hidden = bloco.hidden || !seletores().some(s => !s.hidden)
    btn.classList.toggle('tem-filtro', !!ativo())
  }
  btn.addEventListener('click', () => _abrir(btn, bloco, atualizar))
  bloco.addEventListener('change', atualizar)
  atualizar()
  return { atualizar }
}

function _abrir(btn, bloco, atualizar) {
  const casa = bloco.parentNode
  const depois = bloco.nextSibling
  const fundo = document.createElement('div')
  fundo.className = 'ff-fundo'
  const folha = document.createElement('div')
  folha.className = 'ff-folha'
  folha.setAttribute('role', 'dialog')
  folha.setAttribute('aria-modal', 'true')
  folha.setAttribute('aria-labelledby', 'ff-titulo')
  folha.innerHTML = `
    <div class="ff-cab">
      <h2 id="ff-titulo">${t('filtros')}</h2>
      <button type="button" class="btn-icon ff-fechar" aria-label="${t('fechar')}">${icone('x', 18)}</button>
    </div>
    <div class="ff-corpo"></div>`
  folha.querySelector('.ff-corpo').appendChild(bloco)
  document.body.append(fundo, folha)
  btn.setAttribute('aria-expanded', 'true')

  let voltar = null
  const tecla = e => { if (e.key === 'Escape') { e.stopPropagation(); fechar() } }
  function fechar(peloVoltar = false) {
    casa.insertBefore(bloco, depois)
    fundo.remove(); folha.remove()
    document.removeEventListener('keydown', tecla, true)
    btn.setAttribute('aria-expanded', 'false')
    if (!peloVoltar && voltar) desempilharVoltar(voltar)
    atualizar()
    btn.focus({ preventScroll: true })
  }
  voltar = empilharVoltar(() => { voltar = null; fechar(true) }, 'folha-filtros')
  fundo.addEventListener('click', () => fechar())
  folha.querySelector('.ff-fechar').addEventListener('click', () => fechar())
  document.addEventListener('keydown', tecla, true)
  ;(bloco.matches('select') ? bloco : folha.querySelector('select'))?.focus({ preventScroll: true })
}
