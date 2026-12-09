// Ponta a ponta mínimo: o caminho feliz de um pedido no app de verdade, num
// navegador, contra os emuladores do Firebase. A solicitante abre o pedido, a
// compradora assume, registra uma cotação e a indica, e o aprovador aprova.
//
//   npm run testar-e2e
//
// O teste sobe um servidor estático próprio em localhost (lá o app se liga
// sozinho aos emuladores, ver js/firebase.js) e entrega ao app a configuração
// de exemplo (js/config.example.js), apontada para o projeto de teste dos
// emuladores. As contas são as do seed (scripts/seed-emulator.js).

// As funções passadas a waitForFunction rodam no navegador
/* global document */

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { chromium } from 'playwright'

const RAIZ    = resolve(fileURLToPath(new URL('..', import.meta.url)))
const PROJETO = process.env.GCLOUD_PROJECT || 'demo-praxis-e2e'
const CONFIG_EXEMPLO = await readFile(join(RAIZ, 'js', 'config.example.js'), 'utf8')
// Todas as contas do seed usam a mesma senha de teste da conta demo
const SENHA   = CONFIG_EXEMPLO.match(/password:\s*'([^']+)'/)[1]
const TITULO  = `Teste de ponta a ponta ${new Date().toISOString().slice(0, 19)}`

// firebase-admin vem das dependências das Functions, como no seed
const doFunctions = createRequire(join(RAIZ, 'functions', 'package.json'))
process.env.FIRESTORE_EMULATOR_HOST ||= 'localhost:9090'
const { initializeApp } = doFunctions('firebase-admin/app')
const { getFirestore }  = doFunctions('firebase-admin/firestore')
initializeApp({ projectId: PROJETO })
const banco = getFirestore()

// ── Servidor estático ─────────────────────────────────────────
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2',
}
const servidor = createServer(async (req, res) => {
  const caminho = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  try {
    let corpo
    if (caminho === '/js/config.js') {
      // Nunca a configuração real: a de exemplo, no projeto dos emuladores
      corpo = CONFIG_EXEMPLO.replaceAll('praxis-af618', PROJETO)
    } else {
      const arquivo = resolve(RAIZ, '.' + (caminho.endsWith('/') ? `${caminho}index.html` : caminho))
      if (!arquivo.startsWith(RAIZ + sep)) throw new Error('fora da raiz')
      corpo = await readFile(arquivo)
    }
    res.writeHead(200, { 'Content-Type': TIPOS[extname(caminho)] || TIPOS['.html'], 'Cache-Control': 'no-store' })
    res.end(corpo)
  } catch {
    res.writeHead(404)
    res.end()
  }
})

let navegador
let BASE
const erros = []

before(async () => {
  await new Promise(ok => servidor.listen(0, 'localhost', ok))
  BASE = `http://localhost:${servidor.address().port}`
  // PW_CANAL=chrome usa o Chrome instalado na máquina (sem baixar o do Playwright)
  navegador = await chromium.launch(process.env.PW_CANAL ? { channel: process.env.PW_CANAL } : {})
})
after(async () => {
  await navegador?.close()
  servidor.close()
})

// Cada pessoa num navegador limpo, sem o tour de boas-vindas e sem o service worker
async function entrar(email) {
  const ctx = await navegador.newContext({ viewport: { width: 1440, height: 900 }, locale: 'pt-BR', serviceWorkers: 'block' })
  await ctx.addInitScript(() => {
    try { localStorage.setItem('praxis_tour_visto', '1'); sessionStorage.setItem('praxis_tour_mostrado', '1') } catch { /* sem armazenamento */ }
  })
  const pagina = await ctx.newPage()
  pagina.setDefaultTimeout(30000)
  pagina.on('pageerror', e => erros.push(`${email}: ${e.message}`))
  pagina.on('console', m => { if (m.type() === 'error') erros.push(`${email}: ${m.text().slice(0, 200)}`) })
  await pagina.goto(`${BASE}/`)
  await pagina.fill('#input-email', email)
  await pagina.fill('#input-senha', SENHA)
  await pagina.click('#btn-entrar')
  await pagina.waitForSelector('#pedidos-view')
  return pagina
}

async function abrirPedido(pagina, id) {
  await pagina.goto(`${BASE}/?tela=detalhe&id=${id}`)
  await pagina.waitForSelector('.detalhe-acoes, #btn-assumir, #btn-aprovar, #btn-add-cotacao', { state: 'attached' })
}

async function confirmar(pagina) {
  await pagina.click('#prx-confirm-ok')
}

// Espera o pedido chegar à etapa no banco (as gravações saem do navegador)
async function etapa(id, esperada) {
  let atual
  for (let i = 0; i < 60; i++) {
    atual = (await banco.doc(`pedidos/${id}`).get()).data()?.status
    if (atual === esperada) return atual
    await new Promise(r => setTimeout(r, 500))
  }
  return atual
}

const daqui = dias => new Date(Date.now() + dias * 864e5).toISOString().slice(0, 10)

test('caminho feliz: do pedido aberto à aprovação, cada etapa com o seu perfil', async () => {
  // 1. A solicitante abre o pedido
  const sol = await entrar('solicitante@praxis.app')
  // O formulário usa as empresas e categorias do banco: espera o quadro
  // terminar de carregar antes de abrir
  await sol.waitForFunction(() => !document.querySelector('#pedidos-view .skeleton'))
  await sol.click('#btn-novo-pedido')
  await sol.waitForFunction(() => document.querySelectorAll('#np-empresa option').length > 1 &&
    document.querySelectorAll('#np-categorias .chip').length > 0)
  // Um item só: o título do pedido é o próprio item (Fase 1)
  await sol.fill('#np-item-0', TITULO)
  await sol.fill('#np-itens .it-qtd', '2')
  await sol.selectOption('#np-itens .it-un', { index: 1 })
  await sol.selectOption('#np-empresa', { index: 1 })
  await sol.fill('#np-data', daqui(20))
  // Categoria, centro de custo e observação ficam em "Mais detalhes"
  await sol.click('#np-mais summary')
  await sol.click('#np-categorias .chip')
  await sol.click('#btn-abrir-pedido')
  await sol.getByText('Pedido criado.').first().waitFor()

  let id
  for (let i = 0; i < 60 && !id; i++) {
    const s = await banco.collection('pedidos').where('titulo', '==', TITULO).get()
    id = s.docs[0]?.id
    if (!id) await new Promise(r => setTimeout(r, 500))
  }
  assert.ok(id, 'o pedido foi gravado')
  const aberto = (await banco.doc(`pedidos/${id}`).get()).data()
  assert.equal(aberto.status, 'solicitado')
  assert.match(aberto.numeroPedido, /^PRX-\d{4}$/)
  assert.equal(aberto.urgente, false)
  assert.deepEqual(aberto.itens.map(i => i.descricao), [TITULO])
  assert.equal(aberto.quantidade, 2)
  await sol.context().close()

  // 2. A compradora assume, registra uma cotação e a indica
  const com = await entrar('comprador@praxis.app')
  await abrirPedido(com, id)
  await com.click('#btn-assumir')
  await confirmar(com)
  assert.equal(await etapa(id, 'ag_cotacao'), 'ag_cotacao')

  await com.waitForSelector('#btn-add-cotacao')
  await com.click('#btn-add-cotacao')
  await com.fill('#cot-forn', 'Papelaria Ponta a Ponta')
  await com.fill('#cot-valor', '430,00')
  await com.fill('#cot-prazo', '5 dias')
  await com.click('#salvar-cotacao')
  await com.waitForSelector('[data-indicar]')
  await com.click('[data-indicar]')
  // Com uma cotação só, a compradora diz por quê (vale como confirmação)
  await com.waitForSelector('#modal-cot-unica.visible')
  await com.click('#cot-unica-opcoes [data-motivo="habitual"]')
  await com.click('#cot-unica-ok')
  assert.equal(await etapa(id, 'em_aprovacao'), 'em_aprovacao')
  const emAprovacao = (await banco.doc(`pedidos/${id}`).get()).data()
  assert.ok(emAprovacao.cotacaoIndicadaId, 'o pedido aponta a cotação indicada')
  assert.equal(emAprovacao.motivoCotacaoUnica, 'habitual', 'o pedido guarda por que só houve uma cotação')
  await com.context().close()

  // 3. O aprovador aprova
  const apr = await entrar('aprovador@praxis.app')
  await abrirPedido(apr, id)
  await apr.click('#btn-aprovar')
  await confirmar(apr)
  assert.equal(await etapa(id, 'aprovado'), 'aprovado')
  const aprovado = (await banco.doc(`pedidos/${id}`).get()).data()
  assert.ok(aprovado.aprovadoPor && aprovado.aprovadoPor !== aprovado.solicitanteId && aprovado.aprovadoPor !== aprovado.compradorId,
    'quem aprovou não abriu nem cotou o pedido')

  // A tela mostra a etapa nova, e nenhum erro escapou no navegador
  await apr.waitForFunction(() => /Aprovado/.test(document.body.innerText))
  await apr.context().close()

  // A abertura não entra no histórico (a linha do tempo usa criadoEm); cada
  // passo depois dela, sim
  const etapas = (await banco.collection(`pedidos/${id}/historico`).get()).docs.map(d => d.data().status).filter(Boolean)
  for (const st of ['ag_cotacao', 'em_aprovacao', 'aprovado']) {
    assert.ok(etapas.includes(st), `o histórico registra a etapa ${st}`)
  }
  assert.deepEqual(erros, [])
})

// Serviços e Equipamentos (27/11/2026): o supremo cadastra a unidade, o serviço
// contratado da prestadora, abre um chamado e cadastra um aparelho. O banco
// confere o número do chamado, o prazo, o histórico, a etiqueta e que o código
// da placa fica no documento privado (não na unidade)
test('módulos: unidade, serviço contratado, chamado e aparelho', async () => {
  const antes = erros.length
  const sup = await entrar('supremo@praxis.app')
  await sup.goto(`${BASE}/?tela=unidades`)
  await sup.click('#btn-nova-unidade')
  await sup.fill('#un-nome', 'Posto E2E')
  await sup.selectOption('#un-empresa', { index: 1 })
  await sup.click('#un-salvar')
  await sup.waitForSelector('#tbody-unidades tr:has-text("Posto E2E")')
  const un = (await banco.collection('unidades').where('nome', '==', 'Posto E2E').get()).docs[0]
  assert.ok(un, 'a unidade foi gravada')
  assert.equal(un.data().codigo, undefined, 'o código da placa não fica na unidade')
  assert.ok((await banco.doc(`unidades/${un.id}/privado/placa`).get()).data()?.codigo?.length >= 12, 'o código fica no documento privado')

  // O serviço contratado, na ficha da prestadora
  const forn = (await banco.collection('fornecedores').limit(1).get()).docs[0]
  await sup.goto(`${BASE}/?tela=prestadora`)
  await sup.click(`[data-abrir="${forn.id}"]`)
  await sup.click(`[data-novo-servico="${forn.id}"]`)
  await sup.fill('#sv-nome', 'Conserto E2E')
  await sup.selectOption('#sv-tipo', 'chamado')
  await sup.fill('#sv-prazo', '24')
  await sup.click('#sv-salvar')
  await sup.waitForFunction(() => /Conserto E2E/.test(document.body.innerText))
  assert.equal((await banco.doc(`fornecedores/${forn.id}`).get()).data().servicosContratados.at(-1).prazoHoras, 24)

  // O chamado: número, prazo do contrato e a entrada do histórico
  await sup.goto(`${BASE}/?tela=servicos&novo=chamado`)
  await sup.waitForSelector('#modal-novo-chamado.visible')
  await sup.selectOption('#nc-prestadora', forn.id)
  await sup.selectOption('#nc-unidade', un.id)
  await sup.fill('#nc-titulo', 'Bomba E2E pingando')
  await sup.click('#nc-criar')
  await sup.waitForSelector('.detalhe-titulo:has-text("Bomba E2E pingando")')
  const ch = (await banco.collection('chamados').where('titulo', '==', 'Bomba E2E pingando').get()).docs[0]
  assert.ok(ch.data().numero >= 1 && ch.data().status === 'aberto' && ch.data().prazoEm, 'o chamado tem número, situação e prazo')
  assert.equal((await banco.collection(`chamados/${ch.id}/historico`).get()).size, 1, 'a abertura entra no histórico')

  // O aparelho: a etiqueta sai do contador do tipo
  await sup.goto(`${BASE}/?tela=equipamentos&novo=equipamento`)
  await sup.waitForSelector('#modal-equip.visible')
  await sup.selectOption('#eqf-tipo', 'nobreak')
  await sup.fill('#eqf-desc', 'Nobreak E2E')
  await sup.selectOption('#eqf-unidade', un.id)
  await sup.click('#eqf-salvar')
  await sup.waitForSelector('.detalhe-titulo:has-text("Nobreak E2E")')
  const eq = (await banco.collection('equipamentos').where('descricao', '==', 'Nobreak E2E').get()).docs[0]
  assert.match(eq.data().etiqueta, /^NBK-\d{4}$/)
  assert.equal((await banco.doc('_meta/contadorEquip-NBK').get()).data().total, Number(eq.data().etiqueta.split('-')[1]))
  await sup.context().close()
  assert.deepEqual(erros.slice(antes), [])
})

test('desfazer: o comentário apagado some na hora, volta com "Desfazer" e só sai do banco quando o aviso termina', async () => {
  const antes = erros.length
  const ped = (await banco.collection('pedidos').limit(1).get()).docs[0]
  const ges = await entrar('gestor@praxis.app')
  await ges.goto(`${BASE}/?tela=detalhe&id=${ped.id}`); await ges.waitForSelector('#input-comentario')
  const texto = `Comentário E2E ${Date.now()}`
  const noFeed = () => ges.evaluate(t => (document.getElementById('activity-feed')?.textContent || '').includes(t), texto)
  await ges.fill('#input-comentario', texto)
  await ges.click('#btn-enviar-comentario')
  await ges.waitForFunction(t => (document.getElementById('activity-feed')?.textContent || '').includes(t), texto)
  // O comentário pode ter ido como nota interna (equipe): procura nas duas coleções
  let alvo = null
  for (let i = 0; i < 20 && !alvo; i++) {
    for (const col of ['comentarios', 'notasInternas']) {
      const s = await banco.collection(`pedidos/${ped.id}/${col}`).where('texto', '==', texto).get()
      if (!s.empty) alvo = s.docs[0].ref
    }
    if (!alvo) await new Promise(r => setTimeout(r, 300))
  }
  assert.ok(alvo, 'o comentário foi gravado')
  // Apagar: some na hora, sem diálogo; o "Desfazer" do aviso o devolve
  await ges.click(`[data-coment-acao="apagar"][data-coment-id="${alvo.id}"]`)
  await ges.waitForFunction(t => !(document.getElementById('activity-feed')?.textContent || '').includes(t), texto)
  assert.equal(await ges.locator('#prx-confirm-ok').count(), 0, 'apagar não abre diálogo')
  await ges.click('#toast-container .toast-acao:has-text("Desfazer")')
  await ges.waitForFunction(t => (document.getElementById('activity-feed')?.textContent || '').includes(t), texto)
  assert.ok((await alvo.get()).exists, 'desfeito: o comentário continua no banco')
  // Apagar de novo e deixar o aviso terminar: aí sai do banco
  await ges.click(`[data-coment-acao="apagar"][data-coment-id="${alvo.id}"]`)
  await ges.waitForFunction(t => !(document.getElementById('activity-feed')?.textContent || '').includes(t), texto)
  assert.ok((await alvo.get()).exists, 'durante o aviso, a gravação ainda espera')
  let apagado = false
  for (let i = 0; i < 40 && !apagado; i++) { apagado = !(await alvo.get()).exists; if (!apagado) await new Promise(r => setTimeout(r, 500)) }
  assert.ok(apagado, 'depois do aviso, o comentário sai do banco')
  await ges.goto(`${BASE}/?tela=detalhe&id=${ped.id}`); await ges.waitForSelector('#input-comentario')
  assert.equal(await noFeed(), false, 'reaberto o pedido, o comentário não volta')
  await ges.context().close()
  assert.deepEqual(erros.slice(antes), [])
})
