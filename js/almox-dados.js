// Almoxarifado: leitura e gravação no Firestore (04/12/2026). Tudo da empresa
// fica em almox/{empresaId}: os itens, os movimentos e os pontos de apoio, e o
// próprio documento guarda os setores e as pessoas já usados nas retiradas.
//
// Cada movimento vai num lote com o item: o movimento novo e o item com os
// números somados (increment) e ultimoMovId apontando para ele. As regras
// (firestore.rules, almox) conferem que a conta fecha e que nada fica negativo.
// Um lote por item: com vários itens de uma vez, cada um vai no seu lote
// (as regras param em 20 leituras por lote).
import {
  auth, db, collection, doc, getDoc, getDocs, query, where, orderBy, limit, onSnapshot,
  writeBatch, serverTimestamp, increment, arrayUnion, Timestamp, consulta,
} from './firebase.js'
import { sessao } from './estado.js'
import { empresasDoUsuario } from './utils.js'
import { efeitoDoMovimento, efeitoDoEstorno, mesDe } from './almox-regras.js'
import { gravarAuditado } from './auditoria.js'

export const almoxRef = e => doc(db, 'almox', e)
export const itensRef = e => collection(db, 'almox', e, 'itens')
export const movsRef = e => collection(db, 'almox', e, 'movs')
export const pontosRef = e => collection(db, 'almox', e, 'pontos')
const _idNovo = col => doc(col).id

// As empresas em que a pessoa pode ter almoxarifado (o supremo, todas)
export async function empresasDoAlmox() {
  const u = sessao.usuario
  const s = await getDocs(consulta(collection(db, 'empresas')))
  const minhas = new Set(empresasDoUsuario(u))
  return s.docs.map(d => ({ id: d.id, ...d.data() }))
    .filter(e => e.ativa !== false && (u?.perfil === 'supremo' || minhas.has(e.id)))
    .sort((a, b) => String(a.nomeExibicao || a.nome || '').localeCompare(String(b.nomeExibicao || b.nome || ''), 'pt-BR'))
}

// A empresa escolhida fica neste navegador
const _CHAVE = 'praxis_almox_empresa'
export function empresaGuardada() { try { return localStorage.getItem(_CHAVE) || '' } catch { return '' } }
export function guardarEmpresa(id) { try { localStorage.setItem(_CHAVE, id) } catch { /* sem armazenamento */ } }

// ── Leitura ────────────────────────────────────────────────────────
export function ouvirItens(e, cb, erro) {
  return onSnapshot(itensRef(e), s => cb(s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))), erro)
}
export function ouvirPontos(e, cb, erro) {
  return onSnapshot(pontosRef(e), s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))), erro)
}
export async function lerConfig(e) {
  const s = await getDoc(almoxRef(e))
  return s.exists() ? s.data() : {}
}
// A ficha de um item: os últimos movimentos, do mais novo para o mais velho
export function ouvirMovsDoItem(e, itemId, cb, erro, n = 200) {
  return onSnapshot(query(movsRef(e), where('itemId', '==', itemId), orderBy('em', 'desc'), limit(n)),
    s => cb(s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))), erro)
}
// Os movimentos recentes de todos os itens (a aba Movimentos)
export function ouvirMovsRecentes(e, cb, erro, n = 60) {
  return onSnapshot(query(movsRef(e), orderBy('em', 'desc'), limit(n)),
    s => cb(s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))), erro)
}
// Os movimentos desde uma data (para onde vai o material)
export async function movsDesde(e, ms) {
  const s = await getDocs(query(movsRef(e), where('em', '>=', Timestamp.fromMillis(ms))))
  return s.docs.map(d => ({ id: d.id, ...d.data() }))
}

// ── Gravação ───────────────────────────────────────────────────────
const _autor = () => ({ porId: auth.currentUser?.uid || '', porNome: sessao.usuario?.nome || '' })
const _limpo = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ''))

// O item novo, com o saldo de abertura (movimento "inicial", mesmo com zero)
export async function criarItem(e, dados, qInicial = 0) {
  const lote = writeBatch(db)
  const itemRef = doc(itensRef(e))
  const movRef = doc(movsRef(e))
  const agora = serverTimestamp()
  const q = Math.max(0, Math.round(qInicial) || 0)
  lote.set(itemRef, {
    ..._limpo(dados), central: q, apoioTotal: 0, apoio: {}, nivelApoio: dados.nivelApoio || {}, consumoMes: {},
    ativo: true, criadoEm: agora, atualizadoEm: agora, ultimoMovId: movRef.id,
  })
  lote.set(movRef, {
    itemId: itemRef.id, itemNome: dados.nome, unidade: dados.unidade, tipo: 'inicial', q,
    ...efeitoDoMovimento('inicial', q), mes: mesDe(Date.now()), ..._autor(), em: agora,
  })
  await lote.commit()
  return itemRef.id
}

// Cadastro (sem mexer em quantidade), com o registro da auditoria no mesmo
// lote (as regras exigem). antes: o item como estava; nomesDosPontos: {id:
// nome}, para o registro mostrar "Gaveta da recepção: 10" e não o ID
const _CAMPOS_DO_CADASTRO = ['nome', 'categoria', 'unidade', 'codigo', 'local', 'embalagem', 'porEmbalagem', 'minimo', 'prazo', 'nivelApoio', 'ativo']
export async function editarItem(e, itemId, dados, antes = {}, nomesDosPontos = {}) {
  const campos = Object.fromEntries(_CAMPOS_DO_CADASTRO.filter(k => k in dados).map(k => [k, dados[k] ?? null]))
  const comNomes = d => d && d.nivelApoio
    ? { ...d, nivelApoio: Object.fromEntries(Object.entries(d.nivelApoio).map(([p, n]) => [nomesDosPontos[p] || p, n])) }
    : d
  await gravarAuditado({
    ref: doc(itensRef(e), itemId), entidade: 'item', tipo: 'editar', antes, nome: campos.nome || antes?.nome,
    dados: { ...campos, atualizadoEm: serverTimestamp() }, empresaIds: [e], registro: comNomes,
  })
}

// Um movimento num item. `extra`: quem recebeu, setor, preço, pedido,
// motivo… `ponto`: o ponto de apoio, quando o movimento passa por ele.
// `custoMedio`: o custo novo, numa entrada com preço
export async function gravarMovimento(e, item, tipo, q, { extra = {}, ponto = null, pontoNome = '', antes, contado, custoMedio } = {}) {
  const ef = efeitoDoMovimento(tipo, q, { antes, contado })
  if (!ef) throw new Error(`tipo de movimento: ${tipo}`)
  const lote = writeBatch(db)
  const movRef = doc(movsRef(e))
  const mes = mesDe(Date.now())
  const agora = serverTimestamp()
  lote.set(movRef, {
    itemId: item.id, itemNome: item.nome, unidade: item.unidade, tipo, q, ...ef, mes,
    ...(ponto ? { ponto, pontoNome } : {}),
    ...(tipo === 'acerto' ? { antes, contado } : {}),
    ..._limpo(extra), ..._autor(), em: agora,
  })
  const muda = { central: increment(ef.dCentral), apoioTotal: increment(ef.dApoio), ultimoMovId: movRef.id, atualizadoEm: agora }
  if (ponto) muda[`apoio.${ponto}`] = increment(ef.dApoio)
  if (ef.dConsumo) muda[`consumoMes.${mes}`] = increment(ef.dConsumo)
  if (tipo === 'entrada' && custoMedio != null) muda.custoMedio = custoMedio
  lote.update(doc(itensRef(e), item.id), muda)
  await lote.commit()
  return movRef.id
}

// Estorno: o movimento contrário, que aponta para o original; o original
// fica marcado (estornadoPor) no mesmo lote, para não ser estornado duas vezes.
// O consumo volta no mês do original, que é onde ele estava errado
export async function estornar(e, item, original, motivo) {
  const ef = efeitoDoEstorno(original)
  const lote = writeBatch(db)
  const movRef = doc(movsRef(e))
  const mes = original.mes || mesDe(Date.now())
  const agora = serverTimestamp()
  lote.set(movRef, {
    itemId: item.id, itemNome: item.nome, unidade: item.unidade, tipo: 'estorno', q: original.q, ...ef, mes,
    estornoDe: original.id, estornoTipo: original.tipo,
    ...(original.ponto ? { ponto: original.ponto, pontoNome: original.pontoNome || '' } : {}),
    ..._limpo({ setor: original.setor, motivo }), ..._autor(), em: agora,
  })
  const muda = { central: increment(ef.dCentral), apoioTotal: increment(ef.dApoio), ultimoMovId: movRef.id, atualizadoEm: agora }
  if (original.ponto) muda[`apoio.${original.ponto}`] = increment(ef.dApoio)
  if (ef.dConsumo) muda[`consumoMes.${mes}`] = increment(ef.dConsumo)
  lote.update(doc(itensRef(e), item.id), muda)
  lote.update(doc(movsRef(e), original.id), { estornadoPor: movRef.id })
  await lote.commit()
}

// ── Pontos de apoio ────────────────────────────────────────────────
// Com o registro da auditoria no mesmo lote. Para editar, ponto.antes é o
// ponto como estava
export async function salvarPonto(e, ponto) {
  const id = ponto.id || _idNovo(pontosRef(e))
  const dados = { nome: ponto.nome, local: ponto.local || '', ativo: ponto.ativo !== false, atualizadoEm: serverTimestamp() }
  if (!ponto.id) dados.criadoEm = serverTimestamp()
  await gravarAuditado({
    ref: doc(pontosRef(e), id), entidade: 'ponto', tipo: ponto.id ? 'editar' : 'criar', antes: ponto.antes || {},
    dados, nome: ponto.nome, empresaIds: [e],
  })
  return id
}

// ── Setores e pessoas já usados (as sugestões da retirada) ─────────
// O setor entra na lista; a pessoa fica com o último setor dela (a lista é
// regravada inteira, com as 300 mais recentes)
export async function lembrarDestino(e, config, { setor, pessoa }) {
  const muda = {}
  if (setor && !(config.setores || []).includes(setor)) muda.setores = arrayUnion(setor)
  if (pessoa) {
    const outras = (config.pessoas || []).filter(p => p.nome !== pessoa)
    const lista = [{ nome: pessoa, setor: setor || '' }, ...outras].slice(0, 300)
    const antes = (config.pessoas || []).find(p => p.nome === pessoa)
    if (!antes || antes.setor !== (setor || '') || (config.pessoas || [])[0]?.nome !== pessoa) muda.pessoas = lista
  }
  if (!Object.keys(muda).length) return config
  const lote = writeBatch(db)
  lote.set(almoxRef(e), { ...muda, atualizadoEm: serverTimestamp() }, { merge: true })
  await lote.commit()
  return {
    ...config,
    setores: setor && !(config.setores || []).includes(setor) ? [...(config.setores || []), setor] : config.setores || [],
    pessoas: muda.pessoas || config.pessoas || [],
  }
}

// O pedido de Compras de onde veio uma entrada (a pessoa já o vê no Compras)
export async function lerPedido(id) {
  const s = await getDoc(doc(db, 'pedidos', id))
  return s.exists() ? { id: s.id, ...s.data() } : null
}
