// Barra de baixo do celular (30/11/2026). Saiu de js/app.js, que chegava a
// 1.182 linhas, e trouxe junto a barra de quem usa mais de um módulo, que
// morava em js/nav-modulos.js.
//
// Só abas, como a barra do iPhone (estética 08/12): a barra navega e não faz
// ações. Quem só tem Compras: Pedidos · Minha fila · Buscar. Quem tem mais de
// um módulo (ou não tem Compras): um item por módulo e Buscar. A fila não
// some para essa pessoa: a contagem dela vai sobre Pedidos e "Minha fila" é a
// primeira cápsula do quadro (js/pedidos.js). O "+" do módulo em que a pessoa
// está e a Conta (as iniciais) sobem para o alto, ao lado do sino; os ids
// ficam os mesmos (#bnav-novo, #bnav-conta).
import { t } from './constants.js'
import { esc, gerarIniciais } from './utils.js'
import { icone } from './icones.js'
import { sessao, navegar } from './estado.js'
import { abrirCommandPalette } from './ui.js'
import { papelCompras, papelServicos, papelEquip, mexeNoAlmox, modulosDe, moduloDaTela, MODULOS } from './modulos.js'
import { ROTULO_MODULO } from './nav-modulos.js'

// Só Compras: a barra de sempre, com "Minha fila" e "Buscar"
export const soCompras = usuario => {
  const mods = modulosDe(usuario)
  return mods.length === 1 && mods[0] === MODULOS.COMPRAS
}

// Quem tem Compras e outro módulo: a fila sai da barra e vai para o quadro
export const filaForaDaBarra = usuario => !!papelCompras(usuario) && !soCompras(usuario)

// O "+" cria no módulo da tela atual: pedido (Compras), chamado (Serviços),
// equipamento (Equipamentos) ou retirada (Almoxarifado, o registro de todo
// dia). O prestador não abre chamado: sem "+"
const NOVO_DO_MODULO = {
  [MODULOS.COMPRAS]: u => !!papelCompras(u),
  [MODULOS.SERVICOS]: u => ['solicitante', 'financeiro', 'gestor'].includes(papelServicos(u)),
  [MODULOS.EQUIPAMENTOS]: u => ['responsavel', 'gestor'].includes(papelEquip(u)),
  [MODULOS.ALMOXARIFADO]: u => mexeNoAlmox(u),
}

// Na barra, só o que espera a pessoa, e só quando há
export function contadorBarra(chave) {
  const n = sessao.lateral.contagens[chave]
  return Number.isFinite(n) && n > 0 ? (n > 99 ? '99+' : String(n)) : ''
}
export function atualizarContagensDaBarra() {
  document.querySelectorAll('#bottom-nav [data-n]').forEach(el => { el.textContent = contadorBarra(el.dataset.n) })
}

// item(destino, ativo, ícone, rótulo, contagem): a contagem é a chave em
// sessao.lateral.contagens (a mesma da lateral no computador)
const item = (chave, ativo, ico, rotulo, contagem) => `
    <button type="button" class="bottom-nav-item ${ativo ? 'active' : ''}" data-bnav="${chave}" ${ativo ? 'aria-current="page"' : ''}>
      ${ico}<span>${rotulo}</span>${contagem ? `<span class="bnav-contagem" data-n="${contagem}">${contadorBarra(contagem)}</span>` : ''}
    </button>`

const buscar = ICO => `
    <button type="button" class="bottom-nav-item" id="bnav-buscar" aria-label="${t('tooltipPaleta')}">
      ${ICO.busca(22)}<span>${t('navBuscar')}</span>
    </button>`

// O alto do celular: o "+" (só nas telas de cada módulo) e a Conta
const conta = usuario => `
    <button type="button" class="lateral-icone topo-conta" id="bnav-conta" aria-haspopup="menu" aria-expanded="false" aria-controls="user-menu">
      <span class="bnav-avatar" aria-hidden="true">${esc(gerarIniciais(usuario.nome))}</span><span class="sr-only">${esc(t('navConta'))}: ${esc(usuario.nome)}</span>
    </button>`
const novo = (ICO, modulo, rotulo) => `
    <button type="button" class="lateral-icone topo-novo" id="bnav-novo"${modulo ? ` data-modulo="${modulo}"` : ''} aria-haspopup="dialog" aria-label="${esc(rotulo)}" data-tooltip="${esc(rotulo)}">${ICO.mais(24)}</button>`

function htmlSoCompras(usuario, tela, filtro, ICO) {
  const naFila = tela === 'pedidos' && filtro === 'pendentes'
  const ativoPedidos = (tela === 'pedidos' && !naFila) || tela === 'detalhe'
  return {
    abas: `
    ${item('pedidos', ativoPedidos, ICO.quadro(22), t('navPedidos'))}
    ${item('fila', naFila, ICO.fila(22), t('navMinhaFila'), 'fila')}
    ${buscar(ICO)}`,
    topo: `${novo(ICO, '', t('novoPedido'))}${conta(usuario)}`,
  }
}

function htmlDeModulos(usuario, mods, tela, ICO) {
  const atual = moduloDaTela(tela) || mods[0]
  // O rótulo curto, como as abas do iOS ("Equipamentos" não cabia num quinto
  // de 360 px); o título da tela no celular usa o mesmo nome (estética
  // 08/12: um nome só para a aba e a tela). Pedidos leva a contagem
  // da fila; Serviços, a dos chamados com a pessoa; Almoxarifado, a do que
  // é para comprar já
  const ROT = {
    compras: ['pedidos', ICO.quadro(22), t('navPedidos'), 'fila'],
    servicos: ['servicos', icone('servicos', 22), papelServicos(usuario) === 'prestador' ? t('svChamadosDaPrestadora') : t('modServicos'), 'servicos'],
    equipamentos: ['equipamentos', icone('equipamentos', 22), t('modEquipamentosBarra'), null],
    almoxarifado: ['almoxarifado', icone('almoxarifado', 22), t('modAlmoxarifadoBarra'), 'almoxarifado'],
  }
  const itens = mods.map(m => item(ROT[m][0], moduloDaTela(tela) === m, ROT[m][1], ROT[m][2], ROT[m][3]))
  const comNovo = mods.find(m => m === atual && NOVO_DO_MODULO[m](usuario)) || mods.find(m => NOVO_DO_MODULO[m](usuario))
  const rotuloNovo = comNovo === 'almoxarifado' ? t('alRetirada') : t('navNovoEm', { modulo: t(ROTULO_MODULO[comNovo] || '') })
  return {
    abas: `${itens.join('')}${buscar(ICO)}`,
    topo: `${comNovo ? novo(ICO, comNovo, rotuloNovo) : ''}${conta(usuario)}`,
  }
}

// Desenha (ou tira, sem sessão) a barra. app.js passa o que é dele: os
// ícones, o "+" de Compras e o menu da conta
export function renderBarraDeBaixo({ ICO, escolherNovo, alternarMenuUsuario }) {
  const { usuario } = sessao
  if (!usuario) { document.getElementById('bottom-nav')?.remove(); return }

  const params = new URLSearchParams(window.location.search)
  const tela = params.get('tela') || 'pedidos'

  let nav = document.getElementById('bottom-nav')
  if (!nav) {
    nav = document.createElement('nav')
    nav.id = 'bottom-nav'
    nav.className = 'bottom-nav'
    nav.setAttribute('aria-label', t('navNavegacao'))
    document.body.appendChild(nav)
  }

  const so = soCompras(usuario)
  const { abas, topo } = so ? htmlSoCompras(usuario, tela, params.get('filtro'), ICO) : htmlDeModulos(usuario, modulosDe(usuario), tela, ICO)
  nav.innerHTML = abas
  const alto = document.getElementById('topo-acoes')
  if (alto) alto.innerHTML = topo

  nav.querySelectorAll('[data-bnav]').forEach(btn => btn.addEventListener('click', () => {
    if (btn.dataset.bnav === 'fila') navegar('pedidos', { filtro: 'pendentes' })
    else navegar(btn.dataset.bnav)
  }))
  document.getElementById('bnav-novo')?.addEventListener('click', e => novoNoModulo(e.currentTarget.dataset.modulo, escolherNovo))
  document.getElementById('bnav-buscar')?.addEventListener('click', () => abrirCommandPalette())
  document.getElementById('bnav-conta')?.addEventListener('click', e => {
    e.stopPropagation()
    alternarMenuUsuario(e.currentTarget)
  })
}

function novoNoModulo(modulo, escolherNovo) {
  if (modulo === MODULOS.SERVICOS) return navegar('servicos', { novo: 'chamado' })
  if (modulo === MODULOS.EQUIPAMENTOS) return navegar('equipamentos', { novo: 'equipamento' })
  if (modulo === MODULOS.ALMOXARIFADO) return navegar('almoxarifado', { novo: 'retirada' })
  return escolherNovo()
}
