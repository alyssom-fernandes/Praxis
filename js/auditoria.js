// Auditoria administrativa: quem mudou usuário, perfil, convite, empresa,
// categoria, fornecedor (pelo cadastro), alçada de aprovação, unidade e, no
// Almoxarifado, o cadastro do item e o ponto de apoio, e quando.
//
// Cada mudança vai num lote com o seu registro em /auditoria. As regras
// (firestore.rules, "auditada") recusam a mudança sem um registro novo que
// aponte para ela, assinado por quem grava e com a hora do servidor; o
// registro não muda nem some. Ao criar e editar, o documento leva auditoriaId;
// ao apagar, o registro tem ID fixo (apagou-{entidade}-{id}-{auditoriaId}).
//
// O registro guarda só o que mudou (antes e depois) e as empresas que a
// mudança toca, para o gestor ler o que é das empresas dele.

import { auth, db, doc, collection, writeBatch, serverTimestamp, eContaDemo } from './firebase.js'
import { sessao } from './estado.js'

export const ENTIDADES = { usuarios: 'usuario', convites: 'convite', empresas: 'empresa', categorias: 'categoria', fornecedores: 'fornecedor', alcadas: 'alcada', unidades: 'unidade' }
// As que moram dentro de outro documento (almox/{empresa}/itens…) vêm com a
// referência e o nome da entidade
export const ENTIDADES_INTERNAS = ['item', 'ponto']

// Campos que não contam como mudança: datas de controle e a própria ligação
const _IGNORADOS = new Set(['auditoriaId', 'atualizadoEm', 'criadoEm', 'criadaEm', 'ultimoAcesso', 'criadoPor', 'criadoPorNome', 'isDemo'])

// Valor que cabe no registro: o que não é dado simples (data do servidor,
// Timestamp) vira texto
function _valor(v) {
  // Campo vazio e campo ausente são a mesma coisa (sem isso, o código vazio
  // de um item virava mudança de "—" para "—")
  if (v == null || v === '') return null
  if (typeof v?.toDate === 'function') return v.toDate().toISOString()
  if (Array.isArray(v)) return v.map(_valor)
  if (typeof v === 'object') return typeof v._methodName === 'string' ? null : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, _valor(x)]))
  return v
}

// Só o que mudou entre antes e depois
export function diferenca(antes = {}, depois = {}) {
  const a = {}
  const d = {}
  for (const k of new Set([...Object.keys(antes || {}), ...Object.keys(depois || {})])) {
    if (_IGNORADOS.has(k) || !(k in (depois || {}))) continue
    const va = _valor(antes?.[k])
    const vd = _valor(depois[k])
    // Lista de IDs (empresas) vale como conjunto: a ordem não é mudança
    const igual = Array.isArray(va) && Array.isArray(vd)
      ? JSON.stringify([...va].sort()) === JSON.stringify([...vd].sort())
      : JSON.stringify(va) === JSON.stringify(vd)
    if (igual) continue
    a[k] = va
    d[k] = vd
  }
  return { antes: a, depois: d }
}

function _limpo(dados) {
  return Object.fromEntries(Object.entries(dados || {}).filter(([k]) => !_IGNORADOS.has(k)).map(([k, v]) => [k, _valor(v)]))
}

// Grava a mudança com o seu registro, num lote só.
//   tipo: 'criar' (set de documento novo), 'editar' (update ou set sobre um
//   que existe) ou 'apagar'. antes: o documento como estava (para editar e
//   apagar). Devolve o ID do documento.
//   ref + entidade: no lugar de colecao, para o documento de dentro de outro.
//   registro: como o antes e o depois aparecem no registro (os níveis do
//   item por ponto de apoio vão com o nome do ponto, não com o ID).
export async function gravarAuditado({ colecao, ref: refDada = null, entidade: entidadeDada = null, id = null, tipo, dados = {}, antes = null, nome = '', empresaIds = [], sobrescrever = false, registro = x => x }) {
  const entidade = entidadeDada && ENTIDADES_INTERNAS.includes(entidadeDada) ? entidadeDada : ENTIDADES[colecao]
  if (!entidade) throw new Error(`coleção sem auditoria: ${colecao || entidadeDada}`)
  const ref = refDada || (id ? doc(db, colecao, id) : doc(collection(db, colecao)))
  const aid = tipo === 'apagar'
    ? `apagou-${entidade}-${ref.id}-${antes?.auditoriaId || '0'}`
    : doc(collection(db, 'auditoria')).id
  const mudanca = tipo === 'apagar' ? { antes: _limpo(registro(antes)), depois: null }
    : tipo === 'criar' ? { antes: null, depois: _limpo(registro(dados)) }
    : diferenca(registro(antes), registro(dados))

  const lote = writeBatch(db)
  lote.set(doc(db, 'auditoria', aid), {
    autorId:    auth.currentUser?.uid || '',
    autorNome:  sessao.usuario?.nome || '',
    em:         serverTimestamp(),
    entidade,
    entidadeId: ref.id,
    nome:       String(nome || '').slice(0, 120),
    acao:       tipo,
    antes:      mudanca.antes,
    depois:     mudanca.depois,
    empresaIds: [...new Set([...(entidade === 'empresa' ? [ref.id] : []), ...empresaIds].filter(Boolean))].slice(0, 30),
    ...(eContaDemo() ? { isDemo: true } : {}),
  })
  if (tipo === 'apagar') lote.delete(ref)
  else if (tipo === 'criar' || sobrescrever) lote.set(ref, { ...dados, auditoriaId: aid })
  else lote.update(ref, { ...dados, auditoriaId: aid })
  await lote.commit()
  return ref.id
}
