// Almoxarifado: a ficha de um item (04/12/2026). Responde "quanto tem, quanto
// dura, quando comprar e para onde vai": o cartão de decisão com a próxima
// ação, os números (estoque central, ponto de apoio, consumo do mês), a régua
// de quanto o saldo dura contra o prazo da compra, o consumo dos últimos
// meses, os setores que mais levam e a ficha de movimentos (kardex), com o
// saldo depois de cada um e o estorno. A etiqueta da prateleira abre esta
// tela já com a retirada (?acao=retirar).
import { renderTopbar, initTopbarEvents, renderFooter, atualizarLateral, navegar, rotaAnterior, registrarLimpador } from './app.js'
import { sessao } from './estado.js'
import { renderNotificacoes } from './notificacoes.js'
import { t, idioma } from './constants.js'
import { esc, formatCurrency, dataAbsoluta } from './utils.js'
import { tf } from './config-comum.js'
import { icone } from './icones.js'
import { papelCompras, mexeNoAlmox, papelAlmox } from './modulos.js'
import {
  situacaoDoItem, consumoDosMeses, comSaldoDepois, consumoPorSetor, saldoDoItem, podeEstornar, COBRIR_DIAS,
} from './almox-regras.js'
import { ouvirMovsDoItem } from './almox-dados.js'
import { menuAcoesHTML, ligarMenuAcoes } from './menu-acoes.js'
import { A, rotuloCategoria, fmtQ, textoDaDuracao, aplicarMedidas, linhaDoMov, msDoMov, pedirCompra } from './almox-comum.js'
import { abrirAlmox } from './almoxarifado.js'
import { htmlDasFolhas, ligarFolhas, abrirRetirada, abrirEntrada, abrirDevolucao, abrirTransferencia, abrirEstorno, abrirReposicao } from './almox-folhas.js'
import { htmlDoCadastro, ligarCadastro, abrirEditarItem, abrirContagem, baixarEtiquetasAlmox } from './almox-cadastro.js'

const I = { id: '', movs: [], movsCarregou: false, mostrar: 20 }
const ESTORNO_DIAS = 30
const _item = () => A.itens.find(i => i.id === I.id)
const _data = ms => (ms ? new Date(ms).toLocaleDateString(idioma() === 'en' ? 'en-US' : 'pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '')

export async function renderAlmoxItem(id) {
  if (!id) { navegar('almoxarifado'); return }
  Object.assign(I, { id, movs: [], movsCarregou: false, mostrar: 20 })
  const app = document.getElementById('app')
  app.innerHTML = `
    <div class="main-layout">
      ${renderTopbar('almox-item')}
      <main class="main-content">
        <div id="al-item-root" class="sv-chamado al-ficha"><div class="sv-carregando"><span class="skeleton skeleton-title"></span><span class="skeleton skeleton-text"></span></div></div>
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
  const p = new URLSearchParams(location.search)
  await abrirAlmox(p.get('e') || '')
  A.aoMudar = () => _desenhar()
  registrarLimpador(() => { if (A.aoMudar) A.aoMudar = null })
  if (!_item()) { _naoEncontrado(); return }
  const parar = ouvirMovsDoItem(A.empresaId, id, movs => { I.movs = movs; I.movsCarregou = true; _desenhar() },
    err => { console.error(err); I.movsCarregou = true; _desenhar() })
  registrarLimpador(parar)
  _desenhar()
  // A etiqueta da prateleira: a retirada já aberta com o item
  if (p.get('acao') === 'retirar') {
    const url = new URL(location); url.searchParams.delete('acao'); history.replaceState(history.state, '', url)
    if (mexeNoAlmox(sessao.usuario)) abrirRetirada([id])
  }
}

function _naoEncontrado() {
  const r = document.getElementById('al-item-root')
  if (r) r.innerHTML = `<div class="sv-vazio-bloco"><p class="sv-vazio-tit">${t('alItemNaoEncontrado')}</p>
    <button type="button" class="btn-secondary" data-navegar="almoxarifado">${t('alVoltar')}</button></div>`
}

function _desenhar() {
  const r = document.getElementById('al-item-root')
  const i = _item()
  if (!r) return
  if (!i) { _naoEncontrado(); return }
  const s = situacaoDoItem(i)
  const ant = rotaAnterior()
  const voltar = ant?.tela === 'almoxarifado' ? 'href="?tela=almoxarifado" data-voltar-historico' : 'href="?tela=almoxarifado" data-navegar="almoxarifado"'
  r.innerHTML = `
    <div class="detalhe-layout">
      <div class="detalhe-head-linha">
        <nav class="detalhe-trilha" aria-label="${t('dtTrilhaAria')}">
          <a class="detalhe-voltar" ${voltar}>${icone('setaEsq', 20)}<span><span class="nome-largo">${t('modAlmoxarifado')}</span><span class="nome-curto">${t('modAlmoxarifadoBarra')}</span></span></a>
        </nav>
        ${i.ativo === false ? `<span class="sv-estado sv-st-fim">${t('alDesativado')}</span>` : ''}
        ${menuAcoesHTML(_maisAcoes(i, s))}
      </div>
      <header class="detalhe-head">
        <h1 class="detalhe-titulo">${esc(i.nome)}</h1>
        <p class="detalhe-meta">${[rotuloCategoria(i.categoria), i.local, i.codigo].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('<span class="detalhe-meta-sep" aria-hidden="true">·</span>')}</p>
      </header>
      <div class="detalhe-cols">
        <div class="detalhe-main">
          ${_numeros(i, s)}
          ${_regua(i, s)}
          ${_meses(i)}
          ${_setores()}
          ${_ficha(i)}
        </div>
        <aside class="detalhe-aside">
          <div class="ord-decisao">${_decisao(i, s)}</div>
          ${_dados(i, s)}
        </aside>
      </div>
    </div>`
  aplicarMedidas(r)
  r.querySelectorAll('[data-acao]').forEach(b => b.addEventListener('click', () => _acao(b.dataset.acao)))
  r.querySelectorAll('[data-estornar]').forEach(b => b.addEventListener('click', () => {
    const m = I.movs.find(x => x.id === b.dataset.estornar)
    if (m) abrirEstorno(i, m)
  }))
  r.querySelector('#al-mais-movs')?.addEventListener('click', () => { I.mostrar += 40; _desenhar() })
  ligarMenuAcoes()
}

// ── O cartão de decisão: o que este item pede agora ────────────────
function _decisao(i, s) {
  const mexe = mexeNoAlmox(sessao.usuario)
  const compra = !!papelCompras(sessao.usuario)
  const emb = Math.max(1, Number(i.porEmbalagem) || 1) > 1 && i.embalagem
  const sugestao = emb ? tf(s.embalagens === 1 ? 'alSugestaoEmb1' : 'alSugestaoEmb', { n: fmtQ(s.embalagens), emb: i.embalagem, por: fmtQ(i.porEmbalagem), un: i.unidade })
    : tf('alSugestaoUn', { n: fmtQ(s.sugestao), un: i.unidade })
  let tom = 'ok', titulo, texto
  if (i.ativo === false) {
    tom = 'neutro'; titulo = t('alDesativado'); texto = t('alDesativadoTexto')
  } else if (s.nivel === 'acabou') {
    tom = 'erro'; titulo = t('alSemSaldo'); texto = tf('alAcabouTexto', { sugestao, prazo: s.prazo })
  } else if (s.nivel === 'ja') {
    tom = 'voce'
    titulo = s.acabaEm ? tf('alAcabaPorVolta', { d: _data(s.acabaEm) }) : t('alAbaixoDoMinimo')
    texto = s.semDados ? tf('alJaSemDadosTexto', { min: fmtQ(s.minimo), un: i.unidade, sugestao })
      : tf('alJaTexto', { pc: fmtQ(s.pontoDeCompra), un: i.unidade, prazo: s.prazo, min: fmtQ(s.minimo), sugestao })
  } else if (s.nivel === 'logo') {
    tom = 'voce'
    titulo = tf('alAcabaPorVolta', { d: _data(s.acabaEm) })
    texto = tf('alLogoTexto', { d: _data(s.compraEm), sugestao })
  } else {
    titulo = s.semDados ? t('alSemDadosAinda') : s.parado ? t('alParado') : textoDaDuracao(s)
    texto = s.semDados ? tf('alSemDadosTexto', { min: fmtQ(s.minimo), un: i.unidade }) : s.parado ? t('alParadoTexto') : tf('alEmDiaTexto', { cobrir: COBRIR_DIAS })
  }
  const b = (acao, rot, cls = 'btn-secondary') => `<button type="button" class="${cls}" data-acao="${acao}">${rot}</button>`
  const comprar = ['acabou', 'ja', 'logo'].includes(s.nivel) && compra && i.ativo !== false
  const principais = !mexe && !comprar ? [] : ['acabou', 'ja'].includes(s.nivel)
    ? [mexe && b(s.nivel === 'acabou' ? 'entrada' : 'retirada', t(s.nivel === 'acabou' ? 'alEntrada' : 'alRetirada')), comprar && b('comprar', t('alPedirCompra'), 'btn-primary')]
    : [comprar && b('comprar', t('alPedirCompra')), mexe && b('retirada', t('alRetirada'), 'btn-primary')]
  return `
    <section class="decisao tom-${tom}">
      <div class="decisao-topo"><div class="decisao-texto">
        <p class="decisao-rotulo">${esc(i.ativo === false ? t('alSituacao') : t(`alNivel_${s.nivel}`))}</p>
        <h2 class="decisao-titulo">${esc(titulo)}</h2>
        ${texto ? `<p class="decisao-desc">${esc(texto)}</p>` : ''}
      </div></div>
      ${principais.filter(Boolean).length ? `<div class="decisao-acoes">${principais.filter(Boolean).join('')}</div>` : ''}
    </section>`
}

// ── Números ────────────────────────────────────────────────────────
function _numeros(i, s) {
  const porMes = s.porDia > 0 ? s.porDia * 30 : 0
  return `
    <dl class="cf-numeros al-numeros">
      <div class="cf-numero al-num-saldo${s.nivel === 'acabou' ? ' ruim' : ''}"><dt>${t('alSaldo')}</dt><dd>${fmtQ(saldoDoItem(i))}<span class="al-num-un">${esc(i.unidade)}</span></dd></div>
      <div class="cf-numero"><dt>${t('alNoEstoque')}</dt><dd>${fmtQ(i.central)}</dd></div>
      <div class="cf-numero"><dt>${t('alNoApoio')}</dt><dd>${fmtQ(i.apoioTotal)}</dd></div>
      <div class="cf-numero"><dt>${t('alSaiPorMes')}</dt><dd>${s.semDados ? '—' : fmtQ(porMes)}</dd></div>
    </dl>`
}

// ── A régua: quanto o saldo dura, contra o prazo da compra ─────────
function _regua(i, s) {
  if (s.semDados || !(s.porDia > 0) || s.nivel === 'acabou') return ''
  const escala = Math.max(30, Math.ceil(Math.max(s.dias, s.prazo * 2) * 1.15 / 10) * 10)
  const pct = d => Math.max(0, Math.min(100, d / escala * 100)).toFixed(1)
  // O traço é o ponto de compra: o mesmo dia que muda a situação do item
  const comprarEm = (s.compraEm - Date.now()) / 864e5
  return `
    <section class="dt-bloco">
      <div class="dt-card-head"><h2 class="dt-secao">${t('alQuantoDura')}</h2></div>
      <div class="al-regua al-${s.nivel}">
        <div class="al-regua-trilho" role="img" aria-label="${esc(tf('alReguaAria', { dura: textoDaDuracao(s), prazo: s.prazo }))}">
          <span class="al-regua-cheia" data-pct="${pct(s.dias)}"></span>
          <span class="al-regua-marca al-regua-compra" data-esq="${pct(Math.max(0, comprarEm))}"></span>
        </div>
        <div class="al-regua-legenda">
          <span>${t('alHoje')}</span>
          <span class="al-regua-meio">${comprarEm >= 1 ? esc(tf('alComprarAte', { d: _data(s.compraEm) })) : esc(t('alComprarAgora'))}</span>
          <span>${esc(tf('alAcabaEm', { d: _data(s.acabaEm) }))}</span>
        </div>
        <p class="eq-medidor-txt">${esc(tf('alReguaTexto', { porDia: fmtQ(s.porDia * 7), un: i.unidade, base: s.consumo.dias }))}</p>
      </div>
    </section>`
}

// ── Consumo dos últimos 6 meses (o mês de agora vai até hoje) ──────
function _meses(i) {
  const meses = consumoDosMeses(i, 6)
  const maior = Math.max(...meses.map(m => m.qtd), 0)
  if (!maior) return ''
  const nome = mes => new Date(`${mes}-15T12:00:00`).toLocaleDateString(idioma() === 'en' ? 'en-US' : 'pt-BR', { month: 'short' }).replace('.', '')
  return `
    <section class="dt-bloco">
      <div class="dt-card-head"><h2 class="dt-secao">${t('alConsumoPorMes')}</h2></div>
      <div class="al-meses" role="img" aria-label="${esc(meses.map(m => `${nome(m.mes)} ${m.qtd}`).join(', '))}">
        ${meses.map((m, k) => `
          <div class="al-mes${k === meses.length - 1 ? ' atual' : ''}">
            <span class="al-mes-n">${m.qtd ? fmtQ(m.qtd) : ''}</span>
            <span class="al-mes-barra"><span data-alt="${(m.qtd / maior * 100).toFixed(1)}"></span></span>
            <span class="al-mes-nome">${esc(nome(m.mes))}</span>
          </div>`).join('')}
      </div>
      <p class="eq-medidor-txt">${t('alMesAtualAteHoje')}</p>
    </section>`
}

// ── Para onde vai este item (últimos 90 dias) ──────────────────────
function _setores() {
  const desde = Date.now() - 90 * 864e5
  const setores = consumoPorSetor(I.movs.filter(m => msDoMov(m.em) >= desde)).slice(0, 6)
  if (!setores.length) return ''
  const maior = setores[0][1]
  return `
    <section class="dt-bloco">
      <div class="dt-card-head"><h2 class="dt-secao">${t('alParaOndeVai')}</h2></div>
      <div class="grupo-lista">${setores.map(([setor, q]) => `
        <div class="al-setor"><span class="al-setor-nome">${esc(setor)}</span><span class="al-setor-num">${fmtQ(q)}</span>
          <span class="al-setor-barra" aria-hidden="true"><span data-pct="${(q / maior * 100).toFixed(1)}"></span></span></div>`).join('')}</div>
      <p class="eq-medidor-txt">${t('alNoventaDias')}</p>
    </section>`
}

// ── Ficha de movimentos (kardex) ───────────────────────────────────
function _ficha(i) {
  if (!I.movsCarregou) return `<section class="dt-bloco"><div class="dt-card-head"><h2 class="dt-secao">${t('alMovimentos')}</h2></div><div class="grupo-lista"><div class="sv-item is-esqueleto"><span class="skeleton skeleton-text"></span><span class="skeleton skeleton-text"></span></div></div></section>`
  if (!I.movs.length) return ''
  const mexe = mexeNoAlmox(sessao.usuario)
  const todos = comSaldoDepois(I.movs, saldoDoItem(i))
  const movs = todos.slice(0, I.mostrar)
  const recente = Date.now() - ESTORNO_DIAS * 864e5
  return `
    <section class="dt-bloco">
      <div class="dt-card-head"><h2 class="dt-secao">${t('alMovimentos')}<span class="dt-contagem">${I.movs.length}</span></h2></div>
      <div class="grupo-lista">${movs.map(m => `
        <div class="al-mov-casa">${linhaDoMov(m, { comItem: false, comSaldo: true, comData: true })}
          ${mexe && podeEstornar(m) && msDoMov(m.em) >= recente ? `<button type="button" class="btn-icon al-estornar" data-estornar="${esc(m.id)}" aria-label="${esc(tf('alEstornarMov', { tipo: t(`alMov_${m.tipo}`) }))}" title="${t('alEstornar')}">${icone('alEstorno', 18)}</button>` : mexe ? '<span class="al-estornar" aria-hidden="true"></span>' : ''}
        </div>`).join('')}</div>
      ${todos.length > movs.length ? `<div class="al-mais-movs"><button type="button" class="btn-secondary" id="al-mais-movs">${esc(tf('alVerMaisMovs', { n: Math.min(40, todos.length - movs.length) }))}</button></div>` : ''}
    </section>`
}

// ── Dados ──────────────────────────────────────────────────────────
function _dados(i, s) {
  const ultimaContagem = I.movs.find(m => m.tipo === 'acerto')
  const valor = i.custoMedio > 0 ? i.custoMedio * saldoDoItem(i) : 0
  const gestor = papelAlmox(sessao.usuario) === 'gestor'
  const linhas = [
    [t('alUnidade'), i.unidade],
    [t('alEmbalagem'), Number(i.porEmbalagem) > 1 ? tf('alEmbalagemCom', { emb: i.embalagem || t('alEmbalagem'), n: fmtQ(i.porEmbalagem), un: i.unidade }) : ''],
    [t('alMinimo'), `${fmtQ(i.minimo)} ${i.unidade}`],
    [t('alPrazoCompra'), tf('alDias', { n: i.prazo })],
    [t('alPontoDeCompra'), s.semDados ? '' : tf('alPontoDeCompraValor', { n: fmtQ(s.pontoDeCompra), un: i.unidade })],
    [t('alCustoMedio'), i.custoMedio > 0 ? tf('alPorUnidade', { v: formatCurrency(i.custoMedio) }) : ''],
    [t('alValorEmEstoque'), gestor && valor ? formatCurrency(valor) : ''],
    ...A.pontos.filter(p => (i.apoio?.[p.id] || 0) > 0 || (i.nivelApoio?.[p.id] || 0) > 0).map(p => [p.nome, tf('alNoPontoENivel', { n: fmtQ(i.apoio?.[p.id] || 0), nivel: fmtQ(i.nivelApoio?.[p.id] || 0) })]),
    [t('alLocal'), i.local],
    [t('alCodigo'), i.codigo],
    [t('alUltimaContagem'), ultimaContagem ? dataAbsoluta(msDoMov(ultimaContagem.em)) : ''],
    [t('alCadastradoEm'), i.criadoEm ? dataAbsoluta(msDoMov(i.criadoEm)) : ''],
  ].filter(([, v]) => v)
  return `
    <section class="dt-bloco">
      <div class="dt-card-head"><h2 class="dt-secao">${t('alDados')}</h2></div>
      <dl class="detalhe-meta-grid">${linhas.map(([k, v]) => `<div class="meta-item"><dt class="meta-label">${esc(k)}</dt><dd class="meta-value">${esc(v)}</dd></div>`).join('')}</dl>
    </section>`
}

// ── Ações ──────────────────────────────────────────────────────────
async function _acao(a) {
  const i = _item()
  if (!i) return
  if (a === 'retirada') return abrirRetirada([i.id])
  if (a === 'entrada') return abrirEntrada({ itemIds: [i.id] })
  if (a === 'devolucao') return abrirDevolucao([i.id])
  if (a === 'levar') return abrirTransferencia(i, 'para_apoio')
  if (a === 'trazer') return abrirTransferencia(i, 'do_apoio')
  if (a === 'contar') return abrirContagem([i.id])
  if (a === 'editar') return abrirEditarItem(i)
  if (a === 'etiqueta') return baixarEtiquetasAlmox([i])
  if (a === 'comprar') return pedirCompra([{ ...i, sit: situacaoDoItem(i) }])
  if (a === 'ponto') return abrirReposicao()
}

// O "⋯" da ficha: tudo o que não é a decisão de agora (o cartão fica com duas ações)
function _maisAcoes(i, s) {
  const mexe = mexeNoAlmox(sessao.usuario)
  const ativo = i.ativo !== false
  return [
    mexe && ativo && s.nivel !== 'acabou' && { acao: 'entrada', rotulo: t('alEntrada'), icone: 'alEntrada' },
    mexe && ativo && s.nivel === 'acabou' && { acao: 'retirada', rotulo: t('alRetirada'), icone: 'alRetirada' },
    mexe && { acao: 'devolucao', rotulo: t('alDevolucao'), icone: 'alEstorno' },
    mexe && { acao: 'contar', rotulo: t('alContar'), icone: 'contagem' },
    mexe && A.pontos.length && (i.central || 0) > 0 && { acao: 'levar', rotulo: t('alLevarAoPonto'), icone: 'alApoio' },
    mexe && (i.apoioTotal || 0) > 0 && { acao: 'trazer', rotulo: t('alTrazerDoPonto'), icone: 'alApoio' },
    mexe && !A.pontos.length && { acao: 'ponto', rotulo: t('alNovoPonto'), icone: 'alApoio' },
    mexe && { acao: 'editar', rotulo: t('alEditar'), icone: 'editar' },
    { acao: 'etiqueta', rotulo: t('alEtiqueta'), icone: 'qr' },
  ].filter(Boolean)
}

