// Testes das regras do Firestore do Almoxarifado (04/12/2026), no emulador.
//
//   npm run testar-regras
//
// O saldo é a soma dos movimentos: toda mudança de quantidade num item vem
// com o movimento novo do mesmo lote, e a conta fecha (estoque central,
// ponto de apoio e consumo do mês). As contas não têm claims: o papel vem do
// documento da pessoa em /usuarios.

import { test, before, after, beforeEach } from 'node:test'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, writeBatch, serverTimestamp, increment, deleteDoc } from 'firebase/firestore'
import { efeitoDoMovimento, mesDe } from '../js/almox-regras.js'

let env
const PESSOAS = {
  'u-alm': { nome: 'Almoxarife', perfil: 'nenhum', almoxarifado: 'almoxarife', empresas: ['e1'] },
  'u-ges': { nome: 'Gestor', perfil: 'nenhum', almoxarifado: 'gestor', empresas: ['e1'] },
  'u-con': { nome: 'Consulta', perfil: 'comprador', almoxarifado: 'consulta', empresas: ['e1'] },
  'u-sem': { nome: 'Sem módulo', perfil: 'comprador', empresas: ['e1'] },
  'u-e2': { nome: 'Outra empresa', perfil: 'nenhum', almoxarifado: 'almoxarife', empresas: ['e2'] },
  'u-sup': { nome: 'Supremo', perfil: 'supremo', empresas: [] },
  'u-cg': { nome: 'Gestor de compras', perfil: 'gestor', empresas: ['e1'] },
  'u-inat': { nome: 'Inativo', perfil: 'nenhum', almoxarifado: 'gestor', empresas: ['e1'], ativo: false },
}
const db = uid => env.authenticatedContext(uid, { email: `${uid}@x.com` }).firestore()
const demo = () => env.authenticatedContext('u-demo', { email: 'demo@praxis.app' }).firestore()
const MES = () => mesDe(Date.now())
let _seq = 0

const ITEM = { nome: 'Caneta azul', categoria: 'escrita', unidade: 'un', minimo: 10, prazo: 5, ativo: true }

// Como o app grava (js/almox-dados.js): o item novo com o movimento "inicial"
function criar(uid, e, id, q = 20, extra = {}) {
  const f = db(uid)
  const lote = writeBatch(f)
  const mid = `m-${++_seq}`
  lote.set(doc(f, `almox/${e}/itens/${id}`), {
    ...ITEM, ...extra, central: q, apoioTotal: 0, apoio: {}, nivelApoio: {}, consumoMes: {},
    criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ultimoMovId: mid,
  })
  lote.set(doc(f, `almox/${e}/movs/${mid}`), {
    itemId: id, itemNome: ITEM.nome, unidade: 'un', tipo: 'inicial', q, ...efeitoDoMovimento('inicial', q), mes: MES(),
    porId: uid, porNome: 'X', em: serverTimestamp(),
  })
  return lote.commit()
}
// Um movimento: o documento e o item com os números somados
function mover(uid, e, id, tipo, q, { ponto = null, antes, contado, extra = {}, ef = null, mes = MES(), mudaItem = null, semItem = false, semMov = false } = {}) {
  const f = db(uid)
  const lote = writeBatch(f)
  const mid = `m-${++_seq}`
  const efeito = ef || efeitoDoMovimento(tipo, q, { antes, contado })
  if (!semMov) {
    lote.set(doc(f, `almox/${e}/movs/${mid}`), {
      itemId: id, itemNome: ITEM.nome, unidade: 'un', tipo, q, ...efeito, mes,
      ...(ponto ? { ponto, pontoNome: 'Gaveta' } : {}), ...(tipo === 'acerto' ? { antes, contado } : {}),
      ...(tipo === 'retirada' ? { setor: 'RH', recebidoPor: 'Ana' } : {}), ...extra, porId: uid, porNome: 'X', em: serverTimestamp(),
    })
  }
  if (!semItem) {
    const muda = mudaItem || { central: increment(efeito.dCentral), apoioTotal: increment(efeito.dApoio), ultimoMovId: mid, atualizadoEm: serverTimestamp() }
    if (!mudaItem && ponto) muda[`apoio.${ponto}`] = increment(efeito.dApoio)
    if (!mudaItem && efeito.dConsumo) muda[`consumoMes.${mes}`] = increment(efeito.dConsumo)
    lote.update(doc(f, `almox/${e}/itens/${id}`), muda)
  }
  return lote.commit().then(() => mid)
}
const lerItem = async (e, id) => {
  let d
  await env.withSecurityRulesDisabled(async c => { d = (await getDoc(doc(c.firestore(), `almox/${e}/itens/${id}`))).data() })
  return d
}

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-praxis-almox',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})
after(async () => { await env?.cleanup() })
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async c => {
    const f = c.firestore()
    for (const [id, p] of Object.entries(PESSOAS)) await setDoc(doc(f, `usuarios/${id}`), { email: `${id}@x.com`, ativo: true, ...p })
    await setDoc(doc(f, 'empresas/e1'), { nome: 'Empresa 1' })
    await setDoc(doc(f, 'empresas/e2'), { nome: 'Empresa 2' })
  })
})

test('almoxarifado: só almoxarife e gestor cadastram; a consulta e quem não tem o módulo, não', async () => {
  await assertSucceeds(criar('u-alm', 'e1', 'i1'))
  await assertSucceeds(criar('u-ges', 'e1', 'i2'))
  await assertSucceeds(criar('u-sup', 'e1', 'i3'))
  await assertFails(criar('u-con', 'e1', 'i4'))
  await assertFails(criar('u-sem', 'e1', 'i5'))
  await assertFails(criar('u-cg', 'e1', 'i6'), 'gestor de Compras não é gestor do Almoxarifado')
  await assertFails(criar('u-e2', 'e1', 'i7'), 'outra empresa')
  await assertFails(criar('u-inat', 'e1', 'i8'))
  // O saldo de abertura bate com o movimento; sem ele, nada
  const f = db('u-alm')
  const lote = writeBatch(f)
  lote.set(doc(f, 'almox/e1/itens/i9'), { ...ITEM, central: 50, apoioTotal: 0, apoio: {}, nivelApoio: {}, consumoMes: {}, criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ultimoMovId: 'mx' })
  lote.set(doc(f, 'almox/e1/movs/mx'), { itemId: 'i9', itemNome: 'C', unidade: 'un', tipo: 'inicial', q: 20, dCentral: 20, dApoio: 0, dConsumo: 0, mes: MES(), porId: 'u-alm', porNome: 'X', em: serverTimestamp() })
  await assertFails(lote.commit(), 'saldo de 50 com abertura de 20')
  await assertFails(setDoc(doc(db('u-alm'), 'almox/e1/itens/i10'), { ...ITEM, central: 5, apoioTotal: 0, apoio: {}, nivelApoio: {}, consumoMes: {}, criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ultimoMovId: 'nada' }))
})

test('almoxarifado: quem lê é quem tem o módulo na empresa', async () => {
  await criar('u-alm', 'e1', 'i1')
  await assertSucceeds(getDoc(doc(db('u-con'), 'almox/e1/itens/i1')))
  await assertSucceeds(getDocs(collection(db('u-con'), 'almox/e1/movs')))
  await assertFails(getDoc(doc(db('u-sem'), 'almox/e1/itens/i1')))
  await assertFails(getDocs(collection(db('u-e2'), 'almox/e1/itens')))
  await assertSucceeds(getDocs(collection(db('u-sup'), 'almox/e1/itens')))
  // Quem tem o módulo lê a empresa (o nome no seletor)
  await assertSucceeds(getDoc(doc(db('u-alm'), 'empresas/e1')))
})

test('almoxarifado: retirada, entrada, devolução; a conta tem que fechar e nada fica negativo', async () => {
  await criar('u-alm', 'e1', 'i1', 20)
  await assertSucceeds(mover('u-alm', 'e1', 'i1', 'retirada', 3))
  let it = await lerItem('e1', 'i1')
  if (it.central !== 17 || it.consumoMes[MES()] !== 3) throw new Error(`conta errada: ${JSON.stringify(it)}`)
  await assertSucceeds(mover('u-alm', 'e1', 'i1', 'entrada', 10, { extra: { valorUnit: 1.2 } }))
  await assertSucceeds(mover('u-alm', 'e1', 'i1', 'devolucao', 1, { extra: { setor: 'RH' } }))
  it = await lerItem('e1', 'i1')
  if (it.central !== 28 || it.consumoMes[MES()] !== 2) throw new Error(`conta errada: ${JSON.stringify(it)}`)
  // Negativo, efeito trocado, item sem movimento, movimento sem item
  await assertFails(mover('u-alm', 'e1', 'i1', 'retirada', 29), 'saldo negativo')
  await assertFails(mover('u-alm', 'e1', 'i1', 'retirada', 3, { ef: { dCentral: -1, dApoio: 0, dConsumo: 3 } }), 'efeito que não é o do tipo')
  await assertFails(updateDoc(doc(db('u-alm'), 'almox/e1/itens/i1'), { central: 99, atualizadoEm: serverTimestamp() }), 'saldo editado à mão')
  await assertFails(mover('u-alm', 'e1', 'i1', 'retirada', 2, { semItem: true }), 'movimento solto')
  await assertFails(mover('u-alm', 'e1', 'i1', 'retirada', 2, { semMov: true, mudaItem: { central: increment(-2), ultimoMovId: 'inventado', atualizadoEm: serverTimestamp() } }), 'item sem movimento')
  await assertFails(mover('u-alm', 'e1', 'i1', 'retirada', 2, { mudaItem: { central: increment(-5), apoioTotal: increment(0), ultimoMovId: `m-${_seq + 1}`, atualizadoEm: serverTimestamp() } }), 'item com conta diferente do movimento')
  // Retirada pede quem recebeu e o setor
  await assertFails(mover('u-alm', 'e1', 'i1', 'retirada', 1, { extra: { setor: '', recebidoPor: '' } }))
  // O mês do consumo é o de agora
  await assertFails(mover('u-alm', 'e1', 'i1', 'retirada', 1, { mes: '2020-01' }), 'mês velho')
  // A consulta não registra
  await assertFails(mover('u-con', 'e1', 'i1', 'retirada', 1))
})

test('almoxarifado: ponto de apoio — levar, usar (pela contagem) e trazer', async () => {
  await criar('u-alm', 'e1', 'i1', 20)
  await assertSucceeds(mover('u-alm', 'e1', 'i1', 'para_apoio', 8, { ponto: 'p1' }))
  await assertSucceeds(mover('u-alm', 'e1', 'i1', 'consumo_apoio', 5, { ponto: 'p1' }))
  await assertSucceeds(mover('u-alm', 'e1', 'i1', 'do_apoio', 1, { ponto: 'p1' }))
  const it = await lerItem('e1', 'i1')
  if (it.central !== 13 || it.apoioTotal !== 2 || it.apoio.p1 !== 2 || it.consumoMes[MES()] !== 5) throw new Error(JSON.stringify(it))
  await assertFails(mover('u-alm', 'e1', 'i1', 'consumo_apoio', 3, { ponto: 'p1' }), 'mais do que havia no ponto')
  await assertFails(mover('u-alm', 'e1', 'i1', 'para_apoio', 1), 'sem dizer o ponto')
})

test('almoxarifado: a contagem parte do saldo de agora', async () => {
  await criar('u-alm', 'e1', 'i1', 12)
  await assertSucceeds(mover('u-alm', 'e1', 'i1', 'acerto', 2, { antes: 12, contado: 10, extra: { motivo: 'Perda' } }))
  await assertSucceeds(mover('u-alm', 'e1', 'i1', 'acerto', 0, { antes: 10, contado: 10, extra: { motivo: 'Conferido' } }))
  await assertFails(mover('u-alm', 'e1', 'i1', 'acerto', 3, { antes: 12, contado: 9 }), 'antes diferente do saldo')
  await assertFails(mover('u-alm', 'e1', 'i1', 'acerto', 1, { antes: 10, contado: 8 }), 'q diferente da diferença')
})

test('almoxarifado: estorno desfaz uma vez, no mês do original, e marca o original', async () => {
  await criar('u-alm', 'e1', 'i1', 20)
  const mid = await mover('u-alm', 'e1', 'i1', 'retirada', 4)
  const estornar = (uid, extra = {}) => {
    const f = db(uid)
    const lote = writeBatch(f)
    const eid = `m-${++_seq}`
    lote.set(doc(f, `almox/e1/movs/${eid}`), {
      itemId: 'i1', itemNome: 'C', unidade: 'un', tipo: 'estorno', q: 4, dCentral: 4, dApoio: 0, dConsumo: -4, mes: MES(),
      estornoDe: mid, estornoTipo: 'retirada', setor: 'RH', motivo: 'Errado', porId: uid, porNome: 'X', em: serverTimestamp(), ...extra,
    })
    lote.update(doc(f, 'almox/e1/itens/i1'), { central: increment(4), apoioTotal: increment(0), [`consumoMes.${MES()}`]: increment(-4), ultimoMovId: eid, atualizadoEm: serverTimestamp() })
    lote.update(doc(f, `almox/e1/movs/${mid}`), { estornadoPor: eid })
    return lote.commit()
  }
  await assertFails(estornar('u-alm', { q: 3, dCentral: 3, dConsumo: -3 }), 'estorno pela metade')
  await assertSucceeds(estornar('u-alm'))
  const it = await lerItem('e1', 'i1')
  if (it.central !== 20 || it.consumoMes[MES()] !== 0) throw new Error(JSON.stringify(it))
  await assertFails(estornar('u-alm'), 'segundo estorno do mesmo')
  // O movimento não muda nem se apaga
  await assertFails(updateDoc(doc(db('u-alm'), `almox/e1/movs/${mid}`), { q: 1 }))
  await assertFails(deleteDoc(doc(db('u-ges'), `almox/e1/movs/${mid}`)))
})

test('almoxarifado: o cadastro muda sem mexer na quantidade; desativar é do gestor', async () => {
  await criar('u-alm', 'e1', 'i1', 20)
  // A edição do cadastro e o ponto de apoio vêm com o registro da auditoria
  // no mesmo lote (js/auditoria.js)
  const auditado = (uid, caminho, entidade, dados, { criar = false, empresa = 'e1', registro = true } = {}) => {
    const f = db(uid), aid = `aud-${++_seq}`, lote = writeBatch(f), id = caminho.split('/').pop()
    if (registro) lote.set(doc(f, `auditoria/${aid}`), { autorId: uid, autorNome: 'T', em: serverTimestamp(), entidade, entidadeId: id, acao: criar ? 'criar' : 'editar', antes: null, depois: null, empresaIds: [empresa] })
    if (criar) lote.set(doc(f, caminho), { ...dados, auditoriaId: aid })
    else lote.update(doc(f, caminho), { ...dados, auditoriaId: aid })
    return lote.commit()
  }
  const editar = (uid, dados, opc) => auditado(uid, 'almox/e1/itens/i1', 'item', { ...dados, atualizadoEm: serverTimestamp() }, opc)
  await assertSucceeds(editar('u-alm', { minimo: 15, prazo: 7, local: 'Armário 1', embalagem: 'cx', porEmbalagem: 50 }))
  await assertFails(updateDoc(doc(db('u-alm'), 'almox/e1/itens/i1'), { minimo: 16, atualizadoEm: serverTimestamp() }), 'edição sem registro')
  await assertFails(editar('u-alm', { minimo: 16 }, { registro: false }), 'registro que não existe')
  await assertFails(editar('u-alm', { minimo: 16 }, { empresa: 'e2' }), 'registro de outra empresa')
  await assertFails(editar('u-alm', { ativo: false }), 'almoxarife não desativa')
  await assertSucceeds(editar('u-ges', { ativo: false }))
  await assertFails(editar('u-alm', { minimo: -1 }))
  await assertFails(editar('u-alm', { categoria: 'comida' }))
  await assertFails(editar('u-alm', { minimo: 15, central: 50 }), 'quantidade pela edição')
  await assertFails(editar('u-con', { minimo: 1 }))
  // Pontos de apoio e as sugestões de setor
  const ponto = { nome: 'Gaveta da recepção', local: '', ativo: true, criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp() }
  await assertFails(setDoc(doc(db('u-alm'), 'almox/e1/pontos/p1'), ponto), 'ponto sem registro')
  await assertSucceeds(auditado('u-alm', 'almox/e1/pontos/p1', 'ponto', ponto, { criar: true }))
  await assertSucceeds(auditado('u-alm', 'almox/e1/pontos/p1', 'ponto', { local: 'Recepção', atualizadoEm: serverTimestamp() }))
  await assertFails(auditado('u-con', 'almox/e1/pontos/p2', 'ponto', { nome: 'X', ativo: true, atualizadoEm: serverTimestamp() }, { criar: true }))
  await assertSucceeds(setDoc(doc(db('u-alm'), 'almox/e1'), { setores: ['RH'], pessoas: [{ nome: 'Ana', setor: 'RH' }], atualizadoEm: serverTimestamp() }))
  await assertFails(setDoc(doc(db('u-alm'), 'almox/e1'), { outra: 1 }))
})

test('almoxarifado: a demo mexe só no almoxarifado das empresas da demonstração', async () => {
  await assertSucceeds(setDoc(doc(demo(), 'almox/demo-nexara/itens/i1'), { nome: 'X' }))
  await assertSucceeds(getDocs(collection(demo(), 'almox/demo-nexara/movs')))
  await assertFails(setDoc(doc(demo(), 'almox/e1/itens/i1'), { nome: 'X' }))
  await assertFails(getDocs(collection(demo(), 'almox/e1/itens')))
})

test('usuários: o papel no Almoxarifado é validado; o prestador não tem', async () => {
  // Como em tests/regras-modulos.test.mjs: o usuário com a auditoria no mesmo lote
  const grava = (uid, id, dados) => {
    const f = db(uid), aid = `aud-${++_seq}`, lote = writeBatch(f)
    lote.set(doc(f, `auditoria/${aid}`), { autorId: uid, autorNome: 'T', em: serverTimestamp(), entidade: 'usuario', entidadeId: id, acao: 'criar', antes: null, depois: null, empresaIds: ['e1'] })
    lote.set(doc(f, `usuarios/${id}`), { nome: 'Nova', email: `${id}@x.com`, perfil: 'nenhum', empresas: ['e1'], ativo: true, ...dados, auditoriaId: aid })
    return lote.commit()
  }
  await assertSucceeds(grava('u-sup', 'n1', { almoxarifado: 'almoxarife' }))
  await assertFails(grava('u-sup', 'n2', { almoxarifado: 'dono' }))
  await env.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), 'fornecedores/f1'), { nome: 'f' }) })
  await assertFails(grava('u-sup', 'n3', { perfil: 'prestador', fornecedorId: 'f1', almoxarifado: 'consulta' }))
})
