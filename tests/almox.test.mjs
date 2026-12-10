// Ponta a ponta do Almoxarifado (04/12/2026), no app de verdade, contra os
// emuladores (como tests/fases.test.mjs): a carga inicial pela lista colada,
// os quatro números da situação, a retirada em poucos toques (busca, Enter,
// quantidade, quem e setor) com a conta conferida no banco, o aviso de saldo
// insuficiente e a ficha do item com o movimento.
//
//   npm run testar-e2e        (PW_CANAL=chrome usa o Chrome da máquina)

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
const SENHA   = CONFIG_EXEMPLO.match(/password:\s*'([^']+)'/)[1]
const MARCA   = Date.now().toString(36)

const doFunctions = createRequire(join(RAIZ, 'functions', 'package.json'))
process.env.FIRESTORE_EMULATOR_HOST ||= 'localhost:9090'
const { initializeApp } = doFunctions('firebase-admin/app')
const { getFirestore }  = doFunctions('firebase-admin/firestore')
initializeApp({ projectId: PROJETO })
const banco = getFirestore()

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
    if (caminho === '/js/config.js') corpo = CONFIG_EXEMPLO.replaceAll('praxis-af618', PROJETO)
    else {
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
  navegador = await chromium.launch(process.env.PW_CANAL ? { channel: process.env.PW_CANAL } : {})
})
after(async () => {
  await navegador?.close()
  servidor.close()
})

async function entrar(login) {
  const ctx = await navegador.newContext({ viewport: { width: 1440, height: 900 }, locale: 'pt-BR', serviceWorkers: 'block' })
  await ctx.addInitScript(() => {
    try { localStorage.setItem('praxis_tour_visto', '1'); sessionStorage.setItem('praxis_tour_mostrado', '1') } catch { /* sem armazenamento */ }
  })
  const p = await ctx.newPage()
  p.setDefaultTimeout(30000)
  p.on('pageerror', e => erros.push(e.message))
  p.on('console', m => { if (m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED|net::ERR|Failed to load resource|Could not reach/.test(m.text())) erros.push(m.text().slice(0, 200)) })
  await p.goto(`${BASE}/`)
  await p.fill('#input-email', login)
  await p.fill('#input-senha', SENHA)
  await p.click('#btn-entrar')
  await p.waitForSelector('.main-layout')
  return p
}
async function esperar(fn, msg) {
  for (let i = 0; i < 60; i++) {
    const v = await fn()
    if (v) return v
    await new Promise(r => setTimeout(r, 500))
  }
  assert.fail(msg)
}

test('almoxarifado: lista colada, situação, retirada com Enter e a ficha do item', { timeout: 180000 }, async () => {
  const p = await entrar('supremo@praxis.app')
  await p.goto(`${BASE}/?tela=almoxarifado`)
  await p.waitForSelector('#al-lista:not([aria-busy])')
  const empresa = await p.evaluate(() => localStorage.getItem('praxis_almox_empresa'))
  assert.ok(empresa, 'a empresa do almoxarifado foi escolhida')

  // Carga inicial: três itens colados da planilha (a categoria sai do nome)
  const caneta = `Caneta azul ${MARCA}`, papel = `Papel A4 ${MARCA}`, toner = `Toner HP ${MARCA}`
  await p.click('#al-mais')
  await p.click('.dialog-opcao-rica:has-text("Colar lista")')
  await p.fill('#al-colar-txt', `${caneta}; un; 40; 10\n${papel}; resma; 3; 5\n${toner}; un; 0; 1`)
  await p.waitForSelector('#al-colar-previa li >> nth=2')
  assert.match(await p.textContent('#al-m-colar-ok'), /Cadastrar 3 itens/)
  await p.click('#al-m-colar-ok')
  await esperar(async () => (await banco.collection(`almox/${empresa}/itens`).get()).size >= 3, 'os três itens entraram')
  await p.waitForSelector(`.al-item:has-text("${caneta}")`)

  // Os números da situação: o toner acabou, o papel está no mínimo
  await esperar(async () => (await p.textContent('[data-n-nivel="acabou"]')).trim() !== '·', 'os números carregaram')
  assert.ok(Number(await p.textContent('[data-n-nivel="acabou"]')) >= 1)
  assert.ok(Number(await p.textContent('[data-n-nivel="ja"]')) >= 1)
  // Nos grupos, o título diz a situação (a linha não repete o selo)
  assert.ok(await p.$(`.al-g-acabou .al-item:has-text("${toner}")`), 'o toner está no grupo Acabou')
  assert.ok(await p.$(`.al-g-ja .al-item:has-text("${papel}")`), 'o papel está no grupo Comprar já')
  assert.doesNotMatch(await p.textContent(`.al-item:has-text("${toner}")`), /Acabou/)

  // Retirada: busca, Enter, quantidade, quem e setor
  await p.click('#al-retirada')
  await p.fill('#al-mov-busca', caneta)
  await p.press('#al-mov-busca', 'Enter')
  await p.waitForSelector('#al-mov-linhas .al-linha')
  await p.fill('#al-mov-linhas .al-q', '3')
  await p.fill('#al-mov-quem', 'Ana Souza')
  await p.fill('#al-mov-setor', 'Financeiro')
  await p.click('#al-m-mov-ok')
  const itens = await banco.collection(`almox/${empresa}/itens`).where('nome', '==', caneta).get()
  const ref = itens.docs[0].ref
  await esperar(async () => (await ref.get()).data().central === 37, 'a caneta ficou com 37')
  const mes = Object.keys((await ref.get()).data().consumoMes)
  assert.equal(mes.length, 1)
  const movs = await banco.collection(`almox/${empresa}/movs`).where('itemId', '==', ref.id).get()
  const retirada = movs.docs.map(d => d.data()).find(m => m.tipo === 'retirada')
  assert.deepEqual([retirada.q, retirada.setor, retirada.recebidoPor], [3, 'Financeiro', 'Ana Souza'])

  // Mais do que há no estoque: a janela avisa e não grava
  await p.click('#al-retirada')
  await p.fill('#al-mov-busca', caneta)
  await p.press('#al-mov-busca', 'Enter')
  await p.fill('#al-mov-linhas .al-q', '99')
  await p.waitForSelector('.al-linha.passou')
  await p.fill('#al-mov-quem', 'Ana Souza')
  await p.fill('#al-mov-setor', 'Financeiro')
  await p.click('#al-m-mov-ok')
  await p.waitForSelector('#al-m-mov .form-aviso:not([hidden])')
  assert.equal((await ref.get()).data().central, 37)
  await p.click('#al-m-mov [data-close-modal] >> nth=0')

  // A ficha do item: a decisão, os números e o movimento com o saldo depois
  await p.click(`.al-item:has-text("${caneta}")`)
  await p.waitForSelector('.al-ficha .decisao')
  await p.waitForSelector('.al-mov-retirada')
  assert.match(await p.textContent('.al-numeros'), /37/)
  assert.match(await p.textContent('.al-mov-retirada'), /Ana Souza · Financeiro/)

  // A edição do cadastro grava o registro da auditoria no mesmo lote, e o
  // histórico da janela mostra o antes e o depois
  await p.click('#btn-mais-acoes')
  await p.click('[data-acao="editar"]')
  await p.waitForSelector('#al-m-item.visible #al-it-minimo')
  await p.fill('#al-it-minimo', '12')
  await p.click('#al-m-item-ok')
  await esperar(async () => (await ref.get()).data().minimo === 12, 'o mínimo mudou para 12')
  const aid = (await ref.get()).data().auditoriaId
  const reg = (await banco.doc(`auditoria/${aid}`).get()).data()
  assert.deepEqual([reg.entidade, reg.entidadeId, reg.acao, reg.antes.minimo, reg.depois.minimo, reg.empresaIds], ['item', ref.id, 'editar', 10, 12, [empresa]])
  await p.waitForSelector('#al-m-item:not(.visible)', { state: 'attached' })
  await p.click('#btn-mais-acoes')
  await p.click('[data-acao="editar"]')
  await p.click('#al-m-item.visible [data-historico]')
  await p.waitForSelector('#modal-historico .hist-item')
  assert.match(await p.textContent('#modal-historico .hist-item'), /Mínimo\s*10\s*→\s*12/)
  assert.deepEqual(erros, [])
})
