// Navegação por módulo (27/11/2026): os grupos da lateral de quem usa mais de
// um módulo (js/modulos.js) e o voltar pela borda do app instalado no iPhone.
// Saiu de js/app.js, que passava das 1.200 linhas. A barra de baixo mora em
// js/barra-baixo.js
import { t } from './constants.js'
import { esc } from './utils.js'
import { papelCompras, papelServicos, papelEquip, papelAlmox, cuidaDasUnidades, adminDaPrestadora } from './modulos.js'

export const ROTULO_MODULO = { compras: 'modCompras', servicos: 'modServicos', equipamentos: 'modEquipamentos', almoxarifado: 'modAlmoxarifado' }

// Os grupos da lateral, um por módulo que a pessoa tem (acesso por módulo,
// js/modulos.js), separados só pela linha; a administração por último. Quem
// só tem Compras vê a lateral de sempre
export function gruposDaLateral(usuario, pode, item) {
  const grupo = (id, rotulo, conteudo, primeiro) => !conteudo.trim() ? '' : primeiro ? conteudo
    : `<div class="lateral-grupo" id="lateral-${id}" role="group" aria-label="${esc(rotulo)}">${conteudo}</div>`
  const partes = []
  if (papelCompras(usuario)) {
    partes.push(['compras', t('modCompras'), `
      ${item('pedidos', 'pedidos', t('navPedidos'), { filtro: 'todos' })}
      ${item('fila', 'pedidos', t('navMinhaFila'), { filtro: 'pendentes' })}
      ${pode.relatorios ? item('relatorios', 'relatorios', t('navRelatorios')) : ''}`])
  }
  const ps = papelServicos(usuario)
  if (ps) {
    partes.push(['servicos', t('modServicos'), `
      ${item('servicos', 'servicos', ps === 'prestador' ? t('svChamadosDaPrestadora') : t('modServicos'))}
      ${['gestor', 'financeiro'].includes(ps) ? item('conferencia', 'conferencia', t('navConferencia')) : ''}
      ${ps === 'gestor' || adminDaPrestadora(usuario) ? item('prestadoras', 'prestadora', adminDaPrestadora(usuario) ? t('svTecnicos') : t('svPrestadoras')) : ''}`])
  }
  const pe = papelEquip(usuario)
  if (pe) {
    partes.push(['equipamentos', t('modEquipamentos'), `
      ${item('equipamentos', 'equipamentos', t('modEquipamentos'))}
      ${['responsavel', 'gestor'].includes(pe) ? item('contagem', 'contagem', t('eqContagem')) : ''}`])
  }
  // Almoxarifado: a contagem ao lado é a do que acabou ou é para comprar já
  if (papelAlmox(usuario)) {
    partes.push(['almoxarifado', t('modAlmoxarifado'), `
      ${item('almoxarifado', 'almoxarifado', t('modAlmoxarifado'))}`])
  }
  if (pode.config || cuidaDasUnidades(usuario)) {
    partes.push(['cadastros', t('navAdministracao'), `
      ${pode.config ? item('cad-empresas', 'config-cadastros', t('secaoEmpresas'), { aba: 'empresas' }) : ''}
      ${item('unidades', 'unidades', t('unUnidades'))}
      ${pode.config ? `
      ${item('cad-categorias', 'config-cadastros', t('secaoCategorias'), { aba: 'categorias' })}
      ${item('cad-fornecedores', 'config-cadastros', t('secaoFornecedores'), { aba: 'fornecedores' })}
      ${item('usuarios', 'config-usuarios', t('configUsuarios'))}
      ${item('alcadas', 'config-alcadas', t('alcTitulo'))}
      ${item('auditoria', 'config-auditoria', t('audTitulo'))}` : ''}`])
  }
  // Sistema 2.0 (3.12): com mais de um grupo, cada um tem o rótulo do módulo; o
  // primeiro não tem caixa (quem só tem Compras vê a lateral de sempre) e leva
  // o rótulo num elemento próprio
  const rotuloPrimeiro = partes.length > 1 ? `<span class="lateral-rotulo" aria-hidden="true">${esc(partes[0][1])}</span>` : ''
  return rotuloPrimeiro + partes.map(([id, rotulo, html], i) => grupo(id, rotulo, html, i === 0)).join('')
}

// ── Voltar pela borda (app instalado no iPhone) ───────────────
// No Safari o próprio navegador volta ao deslizar da borda esquerda; no app
// instalado na tela de início não há esse gesto. Aqui, num pedido, deslizar da
// borda leva a tela junto com o dedo e, passado o ponto, toca o "‹ Voltar"
const _ehAppIphone = () => /iP(hone|ad|od)/.test(navigator.userAgent) &&
  (window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true)
let _borda = null
document.addEventListener('touchstart', e => {
  if (e.touches.length !== 1 || e.touches[0].clientX > 22 || !_ehAppIphone()) return
  const voltar = document.querySelector('.detalhe-voltar')
  const tela = document.querySelector('.main-content')
  if (!voltar || !tela || document.querySelector('.modal-overlay.visible, .dialog-overlay.visible')) return
  _borda = { x0: e.touches[0].clientX, y0: e.touches[0].clientY, t0: performance.now(), dx: 0, tela, voltar, horizontal: null }
}, { passive: true })
document.addEventListener('touchmove', e => {
  if (!_borda) return
  const dx = e.touches[0].clientX - _borda.x0, dy = e.touches[0].clientY - _borda.y0
  if (_borda.horizontal == null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) _borda.horizontal = Math.abs(dx) > Math.abs(dy)
  if (!_borda.horizontal) return
  _borda.dx = Math.max(0, dx)
  _borda.tela.classList.add('arrastando-borda')
  _borda.tela.style.setProperty('transform', `translateX(${_borda.dx}px)`)
}, { passive: true })
const _soltarBorda = () => {
  if (!_borda) return
  const { dx, t0, tela, voltar } = _borda
  _borda = null
  tela.classList.remove('arrastando-borda')
  const v = dx / Math.max(1, performance.now() - t0)
  if (dx > window.innerWidth * 0.33 || (dx > 40 && v > 0.5)) {
    tela.style.setProperty('transform', 'translateX(100%)')
    setTimeout(() => voltar.click(), 180)
  } else tela.style.removeProperty('transform')
}
document.addEventListener('touchend', _soltarBorda)
document.addEventListener('touchcancel', _soltarBorda)
