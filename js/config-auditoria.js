// Administração › Auditoria: quem mudou usuário, convite, empresa, categoria,
// fornecedor, alçada, unidade e, no Almoxarifado, o item e o ponto de apoio,
// quando, e o que mudou (antes → depois). Os registros nascem com
// cada mudança (js/auditoria.js) e não mudam nem somem (firestore.rules).
//
// O supremo lê todos; o gestor, os que tocam as empresas dele (a consulta
// filtra por empresaIds, como as regras exigem). Sem orderBy: a ordem é feita
// aqui, para a consulta não pedir índice composto.

import { db, collection, getDocs, query, where, consulta, eContaDemo } from './firebase.js'
import { renderTopbar, initTopbarEvents, renderFooter } from './app.js'
import { sessao } from './estado.js'
import { prxToast, abrirModal, initModal } from './ui.js'
import { icone } from './icones.js'
import { renderNotificacoes } from './notificacoes.js'
import { PERFIS, PERFIS_LABEL, t } from './constants.js'
import { dataEHora, empresasDoUsuario, hojeISO, baixarCSV, formatCurrency } from './utils.js'
import { textoAlcada } from './config-alcadas.js'
import { tf, cabecalho, linhaVazia, linhasEsqueleto, esc, revelarItemLateral, completarContagensLateral, linhasComMais } from './config-comum.js'

const COLUNAS = 4
const PERIODOS = { 30: 30, 90: 90, tudo: null }
let _registros = []
let _empresas = {}
let _filtro = { pessoa: '', entidade: '', periodo: '90' }

const _ENTIDADE_ROTULO = () => ({
  usuario: t('audUsuario'), convite: t('audConvite'), empresa: t('audEmpresa'), unidade: t('unColUnidade'),
  categoria: t('audCategoria'), fornecedor: t('audFornecedor'), alcada: t('audAlcada'),
  item: t('audItemAlmox'), ponto: t('audPontoApoio'),
})
const _ACAO_ROTULO = () => ({ criar: t('audCriou'), editar: t('audEditou'), apagar: t('audApagou') })
const _CAMPO_ROTULO = () => ({
  nome: t('cfgNome'), email: t('cfgEmail'), perfil: t('cfgColPerfil'), empresas: t('cfgColEmpresas'),
  ativo: t('audAtivo'), ativa: t('audAtivo'), cnpj: 'CNPJ', segmento: t('audSegmento'), centrosCusto: t('cfgCentrosCusto'),
  requisicao: t('cfgRequisicao'), autoAprovacao: t('cfgAutoAprovacao'), faturaMensal: t('cfgFaturaMensal'), cor: t('audCor'),
  expiraEm: t('audExpira'), tipo: t('audTipo'), faixas: t('alcFaixas'),
  // Item do Almoxarifado
  categoria: t('alCategoria'), unidade: t('alUnidade'), codigo: t('alCodigo'), local: t('alLocal'), embalagem: t('alEmbalagem'),
  porEmbalagem: t('alPorEmbalagem'), minimo: t('alMinimo'), prazo: t('alPrazoCompra'), nivelApoio: t('audNivelApoio'),
})
// Campos que repetem outro no registro (o fornecedor guarda o nome em três formas)
const _CAMPOS_OCULTOS = new Set(['nomeOriginal', 'nomeExibicao'])

const _ms = v => (v?.toMillis ? v.toMillis() : v ? new Date(v).getTime() : 0)

function _valor(campo, v) {
  if (v == null || v === '') return '—'
  if (campo === 'perfil') return PERFIS_LABEL[v] || v
  if (campo === 'empresas' && Array.isArray(v)) return v.map(id => _empresas[id] || id).join(', ') || '—'
  if (campo === 'faixas') return textoAlcada(v)
  if (typeof v === 'boolean') return v ? t('sim') : t('nao')
  // Opções da empresa (requisição, autoaprovação): ligada, com o limite
  if (campo === 'faturaMensal' && typeof v === 'object') return v.ativa ? t('sim') : t('nao')
  if (['requisicao', 'autoAprovacao'].includes(campo) && typeof v === 'object') {
    return !v.ativa ? t('nao') : v.limite != null ? `${t('sim')}, ${t('cfgAteValor', { valor: formatCurrency(v.limite) })}` : `${t('sim')}, ${t('cfgSemLimite')}`
  }
  if (campo === 'centrosCusto' && Array.isArray(v)) return v.join(', ') || '—'
  // Item do Almoxarifado: a categoria e o nível em cada ponto (pelo nome)
  if (campo === 'categoria' && typeof v === 'string') return t(`alCat_${v}`)
  if (campo === 'nivelApoio' && typeof v === 'object') return Object.entries(v).filter(([, n]) => n != null).map(([p, n]) => `${p}: ${n}`).join(', ') || '—'
  if (campo === 'expiraEm' || (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v))) return dataEHora(v)
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

// As mudanças de um registro, campo a campo: [rótulo, antes, depois]
function _mudancas(r) {
  const rot = _CAMPO_ROTULO()
  const campos = [...new Set([...Object.keys(r.depois || {}), ...Object.keys(r.antes || {})])]
    .filter(c => !_CAMPOS_OCULTOS.has(c))
  return campos.map(c => [rot[c] || c, r.antes ? _valor(c, r.antes[c]) : '', r.depois ? _valor(c, r.depois[c]) : ''])
}

export async function renderConfigAuditoria() {
  _filtro = { pessoa: '', entidade: '', periodo: '90' }
  const ent = _ENTIDADE_ROTULO()
  const app = document.getElementById('app')
  app.innerHTML = `
    <div class="main-layout">
      ${renderTopbar('config-auditoria', true)}
      <main class="main-content cfg-pagina aud-pagina">
        ${cabecalho(t('audTitulo'), {
          resumoId: 'aud-resumo',
          acao: `<button type="button" class="btn-secondary" id="btn-aud-csv">${t('exportarCSV')}</button>`,
        })}

        <div class="cfg-toolbar aud-filtros">
          <div class="form-group">
            <label for="aud-pessoa">${t('audFiltroPessoa')}</label>
            <select id="aud-pessoa"><option value="">${t('audTodas')}</option></select>
          </div>
          <div class="form-group">
            <label for="aud-entidade">${t('audFiltroEntidade')}</label>
            <select id="aud-entidade">
              <option value="">${t('audTodos')}</option>
              ${Object.entries(ent).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label for="aud-periodo">${t('audFiltroPeriodo')}</label>
            <select id="aud-periodo">
              <option value="30">${t('audUltimos30')}</option>
              <option value="90" selected>${t('audUltimos90')}</option>
              <option value="tudo">${t('audTudo')}</option>
            </select>
          </div>
        </div>

        <div class="cfg-livro">
          <table class="cfg-tabela aud-tabela">
            <thead>
              <tr>
                <th class="c-quando">${t('audColQuando')}</th>
                <th class="c-quem">${t('audColQuem')}</th>
                <th class="c-oque">${t('audColOque')}</th>
                <th class="c-mudanca">${t('audColMudanca')}</th>
              </tr>
            </thead>
            <tbody id="tbody-auditoria">${linhasEsqueleto(COLUNAS, 6)}</tbody>
          </table>
        </div>
      </main>
      ${renderFooter()}
    </div>`

  initTopbarEvents(true)
  renderNotificacoes()
  revelarItemLateral()

  for (const [id, chave] of [['aud-pessoa', 'pessoa'], ['aud-entidade', 'entidade'], ['aud-periodo', 'periodo']]) {
    document.getElementById(id)?.addEventListener('change', e => { _filtro[chave] = e.target.value; _renderLista() })
  }
  document.getElementById('btn-aud-csv')?.addEventListener('click', _exportar)

  await _carregar()
  completarContagensLateral({})
}

async function _carregar() {
  try {
    const u = sessao.usuario
    const ref = collection(db, 'auditoria')
    const empresas = empresasDoUsuario(u).slice(0, 30)
    // O supremo e a demo leem tudo (a demo, só o que é dela); o gestor, pelas empresas dele
    const q = eContaDemo() || u.perfil === PERFIS.SUPREMO ? consulta(ref)
      : empresas.length ? query(ref, where('empresaIds', 'array-contains-any', empresas)) : null
    const [snap, empSnap] = await Promise.all([q ? getDocs(q) : Promise.resolve({ docs: [] }), getDocs(consulta(collection(db, 'empresas')))])
    _empresas = Object.fromEntries(empSnap.docs.map(d => [d.id, d.data().nome || d.id]))
    _registros = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => _ms(b.em) - _ms(a.em))
    const pessoas = [...new Set(_registros.map(r => r.autorNome).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
    const sel = document.getElementById('aud-pessoa')
    if (sel) sel.insertAdjacentHTML('beforeend', pessoas.map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join(''))
    _renderLista()
  } catch (err) {
    console.error(err)
    const tbody = document.getElementById('tbody-auditoria')
    if (tbody) tbody.innerHTML = linhaVazia(COLUNAS, { titulo: t('audErroTitulo'), texto: t('verificarConexao') })
  }
}

function _filtrados() {
  const dias = PERIODOS[_filtro.periodo]
  const desde = dias ? Date.now() - dias * 864e5 : 0
  return _registros.filter(r =>
    (!_filtro.pessoa || r.autorNome === _filtro.pessoa) &&
    (!_filtro.entidade || r.entidade === _filtro.entidade) &&
    _ms(r.em) >= desde)
}

function _renderLista() {
  const tbody = document.getElementById('tbody-auditoria')
  if (!tbody) return
  const lista = _filtrados()
  const resumo = document.getElementById('aud-resumo')
  if (resumo) resumo.textContent = lista.length === 1 ? t('audResumoUm') : tf('audResumoN', { n: lista.length })
  document.getElementById('btn-aud-csv')?.toggleAttribute('disabled', !lista.length)

  if (!lista.length) {
    const comFiltro = _filtro.pessoa || _filtro.entidade || _filtro.periodo !== 'tudo'
    tbody.innerHTML = linhaVazia(COLUNAS, comFiltro && _registros.length
      ? { titulo: t('audSemResultadoTitulo'), texto: t('audSemResultadoTexto') }
      : { titulo: t('audVazioTitulo'), texto: t('audVazioTexto') })
    return
  }
  const ent = _ENTIDADE_ROTULO()
  const acao = _ACAO_ROTULO()
  tbody.innerHTML = linhasComMais(tbody, lista, COLUNAS, r => {
    const mud = _mudancas(r)
    const detalhe = r.acao === 'apagar' ? `<span class="aud-mudo">${t('audRegistroApagado')}</span>`
      : mud.length ? `<ul class="aud-mudancas">${mud.map(([campo, antes, depois]) => `
          <li><span class="aud-campo">${esc(campo)}</span>${r.acao === 'criar'
            ? `<span class="aud-depois">${esc(depois)}</span>`
            : `<span class="aud-antes">${esc(antes)}</span><span class="aud-seta" aria-label="${t('audPara')}">→</span><span class="aud-depois">${esc(depois)}</span>`}</li>`).join('')}
        </ul>` : '<span class="aud-mudo">—</span>'
    return `
      <tr>
        <td class="c-quando">${r.em ? dataEHora(r.em) : '—'}</td>
        <td class="c-quem">${esc(r.autorNome || '—')}</td>
        <td class="c-oque"><span class="aud-acao">${acao[r.acao] || esc(r.acao)} ${(ent[r.entidade] || esc(r.entidade)).toLowerCase()}</span><span class="aud-nome">${esc(r.nome || r.entidadeId)}</span></td>
        <td class="c-mudanca">${detalhe}</td>
      </tr>`
  }, _renderLista)
}

// Uma linha por campo mudado (o registro de apagar e o sem mudança, uma linha só)
function _exportar() {
  const lista = _filtrados()
  if (!lista.length) return
  const ent = _ENTIDADE_ROTULO()
  const acao = _ACAO_ROTULO()
  const linhas = lista.flatMap(r => {
    const base = [r.em ? dataEHora(r.em) : '', r.autorNome || '', ent[r.entidade] || r.entidade, r.nome || r.entidadeId, acao[r.acao] || r.acao]
    const mud = r.acao === 'apagar' ? [] : _mudancas(r)
    return mud.length ? mud.map(m => [...base, ...m]) : [[...base, '', '', '']]
  })
  baixarCSV(`praxis-auditoria-${hojeISO()}.csv`,
    [t('audColQuando'), t('audColQuem'), t('audFiltroEntidade'), t('cfgNome'), t('audColAcao'), t('audColCampo'), t('audColAntes'), t('audColDepois')],
    linhas)
  prxToast(lista.length === 1 ? t('audExportadoUm') : tf('audExportadoN', { n: lista.length }), 'success')
}

// ── Histórico de um cadastro (10/12/2026) ─────────────────────
// O botão "Histórico de alterações" da janela de cada cadastro (js/config-
// comum.js) abre os registros só daquele item: quem, quando e o que mudou.
// A consulta é a mesma da tela (o supremo e a demo leem tudo; o gestor, o que
// toca as empresas dele), filtrada aqui pelo item, sem índice novo
export async function abrirHistorico({ entidade, id, nome }) {
  const ID = 'modal-historico'
  document.getElementById(ID)?.remove()
  const ov = document.createElement('div')
  ov.className = 'modal-overlay'
  ov.id = ID
  ov.setAttribute('role', 'dialog')
  ov.setAttribute('aria-modal', 'true')
  ov.setAttribute('aria-labelledby', 'hist-titulo')
  ov.innerHTML = `
    <div class="modal cfg-modal hist-modal">
      <div class="modal-header">
        <div><h2 id="hist-titulo">${t('histAlteracoes')}</h2><p class="cfg-modal-sub">${esc(nome || '')}</p></div>
        <button class="btn-icon" data-close-modal aria-label="${t('fechar')}">${icone('x', 16)}</button>
      </div>
      <div class="modal-body" id="hist-corpo" aria-busy="true"><div class="skeleton cfg-esq"></div></div>
    </div>`
  document.body.appendChild(ov)
  initModal(ID)
  abrirModal(ID)
  const corpo = ov.querySelector('#hist-corpo')
  try {
    const u = sessao.usuario
    const ref = collection(db, 'auditoria')
    const empresas = empresasDoUsuario(u).slice(0, 30)
    const q = eContaDemo() || u.perfil === PERFIS.SUPREMO ? consulta(ref, where('entidadeId', '==', id))
      : empresas.length ? query(ref, where('empresaIds', 'array-contains-any', empresas)) : null
    const [snap, empSnap] = await Promise.all([q ? getDocs(q) : Promise.resolve({ docs: [] }), getDocs(consulta(collection(db, 'empresas')))])
    _empresas = Object.fromEntries(empSnap.docs.map(d => [d.id, d.data().nome || d.id]))
    const lista = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .filter(r => r.entidadeId === id && r.entidade === entidade)
      .sort((a, b) => _ms(b.em) - _ms(a.em))
    const acao = _ACAO_ROTULO()
    corpo.innerHTML = !lista.length ? `<p class="hist-vazio">${t('histVazio')}</p>` : `<ol class="hist-lista">${lista.map(r => {
      const mud = _mudancas(r)
      return `<li class="hist-item">
        <p class="hist-cab"><span class="hist-quando">${r.em ? dataEHora(r.em) : '—'}</span> · <span class="hist-quem">${esc(r.autorNome || '—')}</span> <span class="hist-acao">${(acao[r.acao] || esc(r.acao)).toLowerCase()}</span></p>
        ${r.acao === 'apagar' ? '' : mud.length ? `<ul class="aud-mudancas">${mud.map(([campo, antes, depois]) => `
          <li><span class="aud-campo">${esc(campo)}</span>${r.acao === 'criar'
            ? `<span class="aud-depois">${esc(depois)}</span>`
            : `<span class="aud-antes">${esc(antes)}</span><span class="aud-seta" aria-label="${t('audPara')}">→</span><span class="aud-depois">${esc(depois)}</span>`}</li>`).join('')}</ul>` : ''}
      </li>`
    }).join('')}</ol>`
  } catch (err) {
    console.error(err)
    corpo.innerHTML = `<p class="hist-vazio">${t('audErroTitulo')}. ${t('verificarConexao')}</p>`
  }
  corpo.removeAttribute('aria-busy')
}
