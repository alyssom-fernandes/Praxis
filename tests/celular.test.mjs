// Celular no CI: as telas principais de cada perfil a 360 e 390 px, com toque,
// contra os emuladores. Em cada tela: nenhuma rolagem lateral, nenhum toque
// abaixo de 44 px, nenhum controle sem nome acessível, nenhum campo com texto
// abaixo de 16 px (o iPhone dá zoom), nenhum texto abaixo do contraste AA e
// nenhum erro de console. Também confere o app aberto sem internet: o service
// worker guarda a versão inteira e a cópia local do Firestore mostra o quadro.
//
//   npm run testar-e2e   (roda junto com o ponta a ponta)
//
// O servidor atende em praxis.localhost: é local (o app liga aos emuladores) e o
// service worker registra (em "localhost" o app não registra, para não atrapalhar
// quem desenvolve). As contas são as do seed (scripts/seed-emulator.js).

/* global document, getComputedStyle, caches, window, PointerEvent */

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createRequire } from 'node:module'

// axe-core (WCAG 2.2 A e AA), injetado em cada tela
const AXE = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')

const RAIZ    = resolve(fileURLToPath(new URL('..', import.meta.url)))
const PROJETO = process.env.GCLOUD_PROJECT || 'demo-praxis-e2e'
const CONFIG_EXEMPLO = await readFile(join(RAIZ, 'js', 'config.example.js'), 'utf8')
const SENHA   = CONFIG_EXEMPLO.match(/password:\s*'([^']+)'/)[1]

// A mesma CSP da produção (firebase.json), com os emuladores liberados e sem
// o upgrade-insecure-requests (o teste é em http): um estilo ou script
// bloqueado aparece como erro de console e derruba o teste
const FIREBASE_JSON = JSON.parse(await readFile(join(RAIZ, 'firebase.json'), 'utf8'))
const CSP = FIREBASE_JSON.hosting.headers.find(h => h.source === '**').headers.find(h => h.key === 'Content-Security-Policy').value
  .replace('connect-src ', 'connect-src http://localhost:9099 http://localhost:9090 http://localhost:9199 ')
  .replace(/;\s*upgrade-insecure-requests/, '')

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2',
}
const servidor = createServer(async (req, res) => {
  const caminho = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  try {
    let corpo
    if (caminho === '/js/config.js') corpo = CONFIG_EXEMPLO.replaceAll('praxis-af618', PROJETO)
    // O axe entra pelo próprio servidor: a CSP só aceita script do site
    else if (caminho === '/__axe.js') corpo = AXE
    else {
      const arquivo = resolve(RAIZ, '.' + (caminho.endsWith('/') ? `${caminho}index.html` : caminho))
      if (!arquivo.startsWith(RAIZ + sep)) throw new Error('fora da raiz')
      corpo = await readFile(arquivo)
    }
    res.writeHead(200, { 'Content-Type': TIPOS[extname(caminho)] || TIPOS['.html'], 'Cache-Control': 'no-cache', 'Content-Security-Policy': CSP })
    res.end(corpo)
  } catch {
    res.writeHead(404)
    res.end()
  }
})

let navegador, BASE
const espera = ms => new Promise(ok => setTimeout(ok, ms))

before(async () => {
  await new Promise(ok => servidor.listen(0, '127.0.0.1', ok))
  BASE = `http://praxis.localhost:${servidor.address().port}`
  navegador = await chromium.launch(process.env.PW_CANAL ? { channel: process.env.PW_CANAL } : {})
})
after(async () => {
  await navegador?.close()
  servidor.close()
})

async function contexto(largura, { sw = false } = {}) {
  const ctx = await navegador.newContext({
    viewport: { width: largura, height: largura === 360 ? 740 : 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    locale: 'pt-BR', serviceWorkers: sw ? 'allow' : 'block',
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
  })
  await ctx.addInitScript(() => { try { localStorage.setItem('praxis_tour_visto', '1'); sessionStorage.setItem('praxis_tour_mostrado', '1') } catch { /* sem armazenamento */ } })
  const p = await ctx.newPage()
  p.erros = []
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET_DISCONNECTED|net::ERR/.test(m.text())) p.erros.push(m.text()) })
  // Violação da CSP (estilo, script, conexão): conta como erro
  p.on('console', m => { if (/Content Security Policy/i.test(m.text()) && m.type() !== 'error') p.erros.push(m.text()) })
  p.on('pageerror', e => p.erros.push(String(e)))
  return p
}
async function entrar(p, email) {
  await p.goto(`${BASE}/`)
  await p.fill('#input-email', email)
  await p.fill('#input-senha', SENHA)
  await p.tap('#btn-entrar')
  await p.waitForSelector('.main-layout', { timeout: 30000 })
  await espera(900)
}

// Medição no navegador (a mesma régua da avaliação completa)
function medir() {
  const W = document.documentElement.clientWidth, H = document.documentElement.clientHeight
  const vis = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0' && !el.closest('[hidden], [aria-hidden="true"], [inert]') }
  const naTela = el => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && r.bottom <= H && r.right <= W }
  const desc = el => { const r = el.getBoundingClientRect(); const nome = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 32); return `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.classList[0] ? '.' + el.classList[0] : ''} "${nome}" ${Math.round(r.width)}x${Math.round(r.height)}` }
  const extra = el => { const ps = getComputedStyle(el, '::after'); if (ps.content === 'none' || ps.position !== 'absolute' || getComputedStyle(el).position === 'static') return 0; const t = parseFloat(ps.top), b = parseFloat(ps.bottom); return Number.isFinite(t) && Number.isFinite(b) ? Math.max(0, -t - b) : 0 }
  const inter = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=menuitem], [role=radio], [role=checkbox], [role=switch], [role=option], summary')].filter(vis)
  const alvos = inter.filter(el => !el.closest('.sr-only') && el.type !== 'checkbox' && el.type !== 'radio' && !el.classList.contains('link-salto') && !el.classList.contains('campo-data-nativo'))
  const abaixo44 = alvos.filter(el => el.getBoundingClientRect().height + extra(el) < 44 || el.getBoundingClientRect().width < 24)
  const nomeAcessivel = el => {
    if (el.getAttribute('aria-label')?.trim()) return true
    const lb = el.getAttribute('aria-labelledby'); if (lb && lb.split(' ').some(id => document.getElementById(id)?.textContent.trim())) return true
    if (el.labels?.length && [...el.labels].some(l => l.textContent.trim())) return true
    if (el.title?.trim() || el.getAttribute('placeholder')?.trim()) return true
    return !!(el.textContent || el.value || '').trim() || !!el.querySelector('img[alt]:not([alt=""])')
  }
  const semNome = inter.filter(el => !el.closest('.sr-only') && !nomeAcessivel(el))
  const campos = [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]), select, textarea')].filter(vis).filter(el => parseFloat(getComputedStyle(el).fontSize) < 16)
  const folhas = [...document.querySelectorAll('body *')].filter(el => el.childElementCount === 0 && el.textContent.trim() && vis(el))
  const rgb = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v[3] ?? 1 } }
  const lum = c => { const f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b) }
  const fundo = el => {
    const camadas = []
    for (let a = el; a; a = a.parentElement) {
      const cs = getComputedStyle(a)
      if (cs.backgroundImage !== 'none' && !/gradient/.test(cs.backgroundImage)) return null
      const c = rgb(cs.backgroundColor)
      if (c && c.a > 0) { camadas.push(c); if (c.a >= 0.99) break }
    }
    let base = { r: 255, g: 255, b: 255 }
    for (const c of camadas.reverse()) base = { r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a) }
    return base
  }
  const contraste = []
  for (const el of folhas) {
    if (!naTela(el) || el.closest('[disabled], [aria-disabled="true"], .sr-only')) continue
    const cs = getComputedStyle(el), c = rgb(cs.color), bg = fundo(el)
    if (!c || !bg || parseFloat(cs.opacity) < 1) continue
    const cor = { r: c.r * c.a + bg.r * (1 - c.a), g: c.g * c.a + bg.g * (1 - c.a), b: c.b * c.a + bg.b * (1 - c.a) }
    const L1 = lum(cor), L2 = lum(bg), razao = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05)
    const tam = parseFloat(cs.fontSize), grande = tam >= 24 || (tam >= 18.66 && parseInt(cs.fontWeight) >= 700)
    if (razao < (grande ? 3 : 4.5)) contraste.push(`${desc(el)} ${Math.round(razao * 100) / 100}:1`)
  }
  return {
    rolagemLateral: document.documentElement.scrollWidth > W,
    abaixo44: abaixo44.map(desc), semNome: semNome.map(desc), camposPequenos: campos.map(desc), contraste,
  }
}

async function conferir(p, nome, problemas) {
  await espera(450)
  const m = await p.evaluate(medir)
  const largura = p.viewportSize().width
  const achados = [
    m.rolagemLateral && 'rolagem lateral',
    m.abaixo44.length && `toques < 44 px: ${m.abaixo44.join(' · ')}`,
    m.semNome.length && `sem nome acessível: ${m.semNome.join(' · ')}`,
    m.camposPequenos.length && `campos < 16 px: ${m.camposPequenos.join(' · ')}`,
    m.contraste.length && `contraste abaixo de AA: ${m.contraste.slice(0, 4).join(' · ')}`,
  ].filter(Boolean)
  for (const a of achados) problemas.push(`${largura} ${nome}: ${a}`)
  // axe-core: o padrão de mercado de auditoria automática
  if (!(await p.evaluate(() => !!globalThis.axe))) await p.addScriptTag({ url: '/__axe.js' })
  const violacoes = await p.evaluate(async () => {
    const r = await globalThis.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] })
    return r.violations.map(v => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`)
  })
  for (const v of violacoes) problemas.push(`${largura} ${nome}: axe ${v}`)
}
async function janela(p, nome, abrir, problemas) {
  await abrir()
  await espera(650)
  await conferir(p, nome, problemas)
  await p.goBack().catch(() => null)
  await espera(500)
}

for (const largura of [390, 360]) {
  test(`celular ${largura} px: telas principais de cada perfil`, { timeout: 240000 }, async () => {
    const problemas = []
    const erros = []

    // Entrada
    let p = await contexto(largura)
    await p.goto(`${BASE}/`); await p.waitForSelector('#input-email'); await espera(600)
    await conferir(p, 'entrada', problemas)
    await p.tap('#link-forgot'); await p.waitForSelector('#view-forgot.active'); await conferir(p, 'esqueci a senha', problemas)
    erros.push(...p.erros); await p.context().close()

    // Solicitante
    p = await contexto(largura)
    await entrar(p, 'solicitante@praxis.app')
    await conferir(p, 'quadro', problemas)
    // Sem nenhum pedido (o vazio total), busca, filtros e quadro/lista saem da
    // tela (sistema 2.0, 4.4.5); a lista e os filtros são conferidos na compradora
    if (await p.$('#pedidos-view [data-empty-novo]')) {
      const controles = await p.$eval('#pedidos-controles', el => getComputedStyle(el).display)
      if (controles !== 'none') problemas.push(`vazio total (${largura} px): a busca e os filtros continuam na tela`)
    } else {
      await p.tap('#btn-lista'); await espera(700); await conferir(p, 'lista', problemas)
      await p.tap('#btn-kanban'); await espera(400)
      await janela(p, 'filtros', () => p.tap('#btn-filtros'), problemas)
    }
    await p.tap('#bottom-nav [data-bnav="fila"]'); await espera(900); await conferir(p, 'minha fila', problemas)
    await p.tap('#bottom-nav [data-bnav="pedidos"]'); await espera(600)
    await janela(p, 'novo pedido', async () => {
      await p.tap('#bnav-novo'); await p.waitForSelector('.dialog-opcao-rica'); await espera(250)
      await (await p.$$('.dialog-opcao-rica'))[0].tap(); await p.waitForSelector('#modal-novo-pedido.visible')
    }, problemas)
    await janela(p, 'compra já feita', async () => {
      await p.tap('#bnav-novo'); await p.waitForSelector('.dialog-opcao-rica'); await espera(250)
      await (await p.$$('.dialog-opcao-rica'))[1].tap(); await p.waitForSelector('#modal-lancamento.visible')
    }, problemas)
    await janela(p, 'conta', () => p.tap('#bnav-conta'), problemas)
    await janela(p, 'avisos', () => p.tap('#btn-notif'), problemas)
    await janela(p, 'busca', () => p.tap('#bnav-buscar'), problemas)
    erros.push(...p.erros); await p.context().close()

    // Compradora: a lista e os filtros (ela tem pedidos), o detalhe em cotação
    // e a janela da cotação
    p = await contexto(largura)
    await entrar(p, 'comprador@praxis.app')
    await p.tap('#btn-lista'); await espera(700); await conferir(p, 'lista', problemas)
    await p.tap('#btn-kanban'); await espera(400)
    await janela(p, 'filtros', () => p.tap('#btn-filtros'), problemas)
    await p.tap('#bottom-nav [data-bnav="fila"]'); await espera(900)
    const card = await p.$('.kcard')
    if (card) {
      await card.tap(); await p.waitForSelector('.detalhe-titulo'); await espera(900)
      await conferir(p, 'detalhe (compradora)', problemas)
      if (await p.$('#btn-add-cotacao')) await janela(p, 'cotação', async () => { await p.tap('#btn-add-cotacao'); await p.waitForSelector('#modal-cotacao.visible') }, problemas)
    }
    erros.push(...p.erros); await p.context().close()

    // Financeiro: relatórios
    p = await contexto(largura)
    await entrar(p, 'financeiro@praxis.app')
    await p.goto(`${BASE}/?tela=relatorios`); await p.waitForSelector('.rel-dash[data-pronto="1"]', { timeout: 30000 }); await espera(800)
    await conferir(p, 'relatórios', problemas)
    erros.push(...p.erros); await p.context().close()

    // Gestora: administração
    p = await contexto(largura)
    await entrar(p, 'gestor@praxis.app')
    for (const tela of ['config-cadastros&aba=empresas', 'config-usuarios', 'config-alcadas', 'config-geral']) {
      await p.goto(`${BASE}/?tela=${tela}`); await p.waitForSelector('.main-layout'); await espera(1100)
      await conferir(p, tela, problemas)
    }
    erros.push(...p.erros); await p.context().close()

    assert.deepEqual(problemas, [], problemas.join('\n'))
    assert.deepEqual(erros, [], `erros de console:\n${erros.join('\n')}`)
  })
}

// Estilo novo (27/11): o título grande passa para a faixa ao rolar, o pedido
// aberto pela fila volta com "‹ Minha fila" e a folha fecha arrastando o alto
test('celular: título que encolhe, "‹ Minha fila" e a folha que fecha arrastando', { timeout: 120000 }, async () => {
  const p = await contexto(390)
  await entrar(p, 'comprador@praxis.app')
  await p.goto(`${BASE}/?tela=pedidos&filtro=pendentes`); await p.waitForSelector('.kcard', { timeout: 20000 })
  await p.evaluate(() => window.scrollTo(0, 500)); await espera(400)
  assert.ok(await p.evaluate(() => document.documentElement.classList.contains('titulo-fora')), 'o título não passou para a faixa')
  assert.equal((await p.textContent('.lateral-titulo')).trim(), 'Minha fila')
  await p.evaluate(() => window.scrollTo(0, 0)); await espera(400)
  await (await p.$$('.kcard'))[0].tap(); await p.waitForSelector('.detalhe-voltar'); await espera(600)
  assert.equal((await p.textContent('.detalhe-voltar')).trim(), 'Minha fila')
  assert.equal(await p.evaluate(() => window.scrollY), 0, 'o pedido não abriu no topo')
  // A barra do "‹" fica presa no alto ao rolar o pedido
  await p.evaluate(() => window.scrollTo(0, 300)); await espera(300)
  assert.ok(Math.abs(await p.evaluate(() => document.querySelector('.detalhe-head-linha').getBoundingClientRect().top)) < 2, 'a barra do pedido não ficou presa no alto')
  await p.tap('.detalhe-voltar'); await p.waitForSelector('#pedidos-view'); await espera(500)
  assert.ok(p.url().includes('filtro=pendentes'), `não voltou para a fila: ${p.url()}`)

  await p.tap('#bnav-novo'); await p.waitForSelector('.dialog-opcao-rica'); await espera(300)
  await (await p.$$('.dialog-opcao-rica'))[0].tap(); await p.waitForSelector('#modal-novo-pedido.visible'); await espera(500)
  const arrastar = dist => p.evaluate(async d => {
    const cab = document.querySelector('#modal-novo-pedido .modal-header')
    const r = cab.getBoundingClientRect(), x = r.left + 60, y = r.top + 12
    const ev = (tipo, yy) => cab.dispatchEvent(new PointerEvent(tipo, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: yy, bubbles: true }))
    ev('pointerdown', y)
    for (let k = 1; k <= 10; k++) { ev('pointermove', y + d * k / 10); await new Promise(ok => setTimeout(ok, 40)) }
    ev('pointerup', y + d)
  }, dist)
  await arrastar(60); await espera(500)
  assert.ok(await p.$('#modal-novo-pedido.visible'), 'o arrasto curto fechou a folha')
  await arrastar(260); await espera(700)
  assert.equal(await p.$('#modal-novo-pedido.visible'), null, 'o arrasto longo não fechou a folha')
  assert.deepEqual(p.erros, [])
  await p.context().close()
})

// Serviços e Equipamentos (avaliação 10, 27/11): na demo, como a gestora (os
// três módulos) e como o Rafael (técnico da prestadora). Além da régua de
// sempre, o que a avaliação achou: a busca espremida pelos filtros rápidos, o
// próximo passo no fim da página, a barra de ações fora da tela, a foto vazia
// que o hidden não escondia e o rótulo cortado na barra de baixo
async function entrarNaDemo(p, pessoa) {
  await p.goto(`${BASE}/`)
  await p.tap('#btn-demo'); await p.waitForSelector(`[data-pessoa="${pessoa}"]`)
  await p.tap(`[data-pessoa="${pessoa}"]`)
  await p.waitForSelector('.main-layout', { timeout: 30000 })
  // A primeira entrada do dia grava os dados de exemplo (com os módulos)
  for (let i = 0; i < 60; i++) {
    const pronta = await p.evaluate(async () => {
      const fb = await import('/js/firebase.js')
      const d = (await fb.getDoc(fb.doc(fb.db, '_meta', 'demo'))).data()
      const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())
      return d?.dia === hoje && d?.versao >= 2 && !(d?.travadoAte > Date.now())
    }).catch(() => false)
    if (pronta) break
    await espera(1500)
  }
}
const irPara = async (p, rota, seletor) => { await p.goto(`${BASE}/?${rota}`); await p.waitForSelector(seletor, { timeout: 20000 }); await espera(900) }
function forma() {
  const r = s => document.querySelector(s)?.getBoundingClientRect()
  const W = document.documentElement.clientWidth
  const busca = r('#sv-busca, #eq-busca')
  const passo = r('.ord-decisao .decisao-topo'), bloco = r('.detalhe-main > .dt-bloco')
  const acoes = [...document.querySelectorAll('.decisao-acoes:not(.eq-acoes-sec) > *')].map(b => b.getBoundingClientRect())
  const rotulos = [...document.querySelectorAll('#bottom-nav .bottom-nav-item > span:not([class])')].filter(s => s.scrollWidth > s.clientWidth + 1).map(s => s.textContent)
  const vazias = [...document.querySelectorAll('img')].filter(i => i.getBoundingClientRect().width > 0 && !i.getAttribute('src')).map(i => i.id || i.alt)
  return {
    busca: busca ? Math.round(busca.width) : null,
    passoAntes: passo && bloco ? passo.top < bloco.top : null,
    acoesForaDaTela: acoes.filter(b => b.left < 0 || b.right > W + 0.5).length,
    rotulos, vazias,
  }
}
for (const largura of [390, 360]) {
  test(`celular ${largura} px: Serviços e Equipamentos na demo (gestora e técnico)`, { timeout: 300000 }, async () => {
    const problemas = []
    const erros = []
    const checar = async (p, nome) => {
      await conferir(p, nome, problemas)
      const f = await p.evaluate(forma)
      if (f.busca != null && f.busca < 200) problemas.push(`${largura} ${nome}: busca espremida (${f.busca} px)`)
      if (f.passoAntes === false) problemas.push(`${largura} ${nome}: o próximo passo ficou depois das seções`)
      if (f.acoesForaDaTela) problemas.push(`${largura} ${nome}: ${f.acoesForaDaTela} ação(ões) da barra fora da tela`)
      if (f.rotulos.length) problemas.push(`${largura} ${nome}: rótulo cortado na barra de baixo (${f.rotulos.join(', ')})`)
      if (f.vazias.length) problemas.push(`${largura} ${nome}: imagem vazia à vista (${f.vazias.join(', ')})`)
    }

    let p = await contexto(largura)
    await entrarNaDemo(p, 'demo-gestor')
    // Barra de quem tem mais de um módulo (js/barra-baixo.js): a fila não some.
    // A contagem dela vai sobre Pedidos, "Minha fila" é a primeira cápsula do
    // quadro, na tela, e a busca é a aba "Buscar" da barra de baixo; o "+" e a
    // Conta ficam no alto, ao lado do sino (estética 08/12)
    await irPara(p, 'tela=pedidos', '.kcard >> visible=true'); await checar(p, 'quadro da gestora')
    const alto = await p.evaluate(() => {
      const r = id => document.getElementById(id)?.getBoundingClientRect()
      const lupa = r('bnav-buscar'), sino = r('btn-notif'), mais = r('bnav-novo'), conta = r('bnav-conta')
      const fila = document.querySelector('.main-content #filter-pills .rapido-fila')?.getBoundingClientRect()
      return { lupa: !!lupa && lupa.height >= 44 && !!document.querySelector('#bottom-nav #bnav-buscar'),
        alto: !!(sino && mais && conta) && sino.right <= mais.left + 1 && mais.right <= conta.left + 1 && conta.right <= window.innerWidth && mais.top < 120 && !document.querySelector('#bottom-nav #bnav-novo, #bottom-nav #bnav-conta'),
        fila: !!fila && fila.width > 0 && fila.left >= 0 && fila.right <= window.innerWidth,
        contagem: !!document.querySelector('#bottom-nav [data-bnav="pedidos"] [data-n="fila"]') }
    })
    if (!alto.lupa) problemas.push(`${largura} quadro da gestora: sem a aba "Buscar" na barra de baixo`)
    if (!alto.alto) problemas.push(`${largura} quadro da gestora: o sino, o "+" e a Conta não estão juntos no alto`)
    if (!alto.fila) problemas.push(`${largura} quadro da gestora: "Minha fila" não está à vista no quadro`)
    if (!alto.contagem) problemas.push(`${largura} quadro da gestora: Pedidos sem a contagem da fila na barra`)
    await p.tap('#filter-pills .rapido-fila')
    await p.waitForFunction(() => new URLSearchParams(window.location.search).get('filtro') === 'pendentes', null, { timeout: 5000 })
      .catch(() => problemas.push(`${largura} quadro da gestora: "Minha fila" não filtra`))
    await janela(p, 'busca da barra', async () => { await p.tap('#bnav-buscar'); await p.waitForSelector('.cmd-palette-overlay.visible') }, problemas)
    // A busca acha aparelhos e chamados (js/busca-modulos.js) e leva até eles
    const achou = async (quem, termo, tipo, tela) => {
      await p.tap('#bnav-buscar'); await p.waitForSelector('.cmd-palette-overlay.visible'); await p.fill('#cmd-input', termo)
      // A lista se redesenha quando chamados e aparelhos chegam: o localizador
      // acha o item de novo na hora do toque (uma referência fixa se soltava)
      const item = p.locator(`#cmd-results [data-ir="${tipo}"]`).first()
      if (!(await item.waitFor({ timeout: 8000 }).then(() => true, () => false))) { problemas.push(`${largura} ${quem}: a busca não acha "${termo}"`); await p.keyboard.press('Escape'); return }
      await espera(300)
      await item.tap()
      await p.waitForFunction(t => new URLSearchParams(window.location.search).get('tela') === t, tela, { timeout: 8000 })
        .catch(() => problemas.push(`${largura} ${quem}: a busca não abre o que achou`))
    }
    await achou('gestora', 'AC-0003', 'equipamento', 'equipamento')
    await achou('gestora', 'pingando', 'chamado', 'chamado')
    await irPara(p, 'tela=servicos', '.sv-item'); await checar(p, 'serviços')
    await janela(p, 'novo chamado', async () => { await p.tap('#bnav-novo'); await p.waitForSelector('#modal-novo-chamado.visible') }, problemas)
    assert.equal(await p.evaluate(() => document.getElementById('nc-foto-ver')?.getBoundingClientRect().height ?? 0), 0, 'a foto vazia aparece no novo chamado')
    await irPara(p, 'tela=chamado&id=demo-ch-03', '.decisao-titulo'); await checar(p, 'chamado com extra')
    await irPara(p, 'tela=conferencia&f=demo-manutencao-express-servicos', '.cf-numero'); await checar(p, 'conferência')
    await irPara(p, 'tela=equipamentos', '.eq-item'); await checar(p, 'equipamentos')
    await irPara(p, 'tela=equipamento&id=demo-eq-ac-0003', '.eq-medidor'); await checar(p, 'ficha do aparelho')
    for (const acao of ['conserto', 'baixa', 'mover', 'custo']) {
      const b = p.locator(`[data-acao="${acao}"]`).first()
      if (!(await b.count())) { problemas.push(`${largura} ficha: sem a ação ${acao}`); continue }
      // As ações de fora do cartão ficam no "⋯" do alto (js/menu-acoes.js)
      if (!(await b.isVisible())) { await p.tap('#btn-mais-acoes'); await espera(300) }
      await b.scrollIntoViewIfNeeded(); await b.tap({ timeout: 5000 }).catch(() => problemas.push(`${largura} ficha: a ação ${acao} não responde ao toque`))
      await espera(600); await p.goBack().catch(() => null); await espera(500)
    }
    await irPara(p, 'tela=contagem&u=demo-un-nx-sede', '.ct-item'); await checar(p, 'contagem')
    await irPara(p, 'tela=unidades', '.un-btn-placa'); await checar(p, 'unidades')
    erros.push(...p.erros); await p.context().close()

    p = await contexto(largura)
    await entrarNaDemo(p, 'demo-prestador')
    await irPara(p, 'tela=servicos', '.sv-item'); await checar(p, 'chamados do técnico')
    // Sem Compras, a lupa procura os chamados da prestadora
    await achou('técnico', 'pingando', 'chamado', 'chamado')
    await irPara(p, 'tela=chamado&id=demo-ch-03', '.decisao-titulo'); await checar(p, 'atendimento do técnico')
    await janela(p, 'concluir', () => p.tap('#ch-concluir'), problemas)
    await irPara(p, 'tela=chamado&id=demo-ch-01', '.decisao-titulo')
    await janela(p, 'chegada', () => p.tap('#ch-chegar'), problemas)
    await irPara(p, 'tela=qr&u=demo-un-nx-campinas&c=demonxcampinasplaca2026', '.sv-qr-cartao'); await checar(p, 'placa lida')
    erros.push(...p.erros); await p.context().close()

    assert.deepEqual(problemas, [], problemas.join('\n'))
    assert.deepEqual(erros, [], `erros de console:\n${erros.join('\n')}`)
  })
}

test('sem internet: o app abre com o quadro da última visita', { timeout: 120000 }, async () => {
  const p = await contexto(390, { sw: true })
  await entrar(p, 'comprador@praxis.app')
  await p.waitForSelector('.kcard', { timeout: 20000 })
  // O service worker guarda a versão inteira antes de assumir
  await p.evaluate(() => navigator.serviceWorker.ready)
  await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 })
  const guardados = await p.evaluate(async () => (await Promise.all((await caches.keys()).map(async n => (await (await caches.open(n)).keys()).length))).reduce((a, b) => a + b, 0))
  assert.ok(guardados > 40, `o service worker guardou só ${guardados} arquivos`)
  await espera(1500)
  const ctx = p.context()
  await ctx.setOffline(true)
  const q = await ctx.newPage()
  await q.goto(`${BASE}/`)
  await q.waitForSelector('.kcard', { timeout: 20000 })
  assert.ok(await q.locator('.kcard').count() > 0, 'quadro vazio sem internet')
  await ctx.setOffline(false)
  await ctx.close()
})

test('a entrada escrita no index.html é a mesma que o app desenha (npm run gerar-entrada)', { timeout: 120000 }, async () => {
  const { entradaDesenhada, trechoDoIndex } = await import('../scripts/gerar-entrada.mjs')
  const index = await readFile(join(RAIZ, 'index.html'), 'utf8')
  assert.ok(index.replace(/\r\n/g, '\n').includes(trechoDoIndex(await entradaDesenhada()).replace(/\r\n/g, '\n')),
    'a entrada do index.html está velha: rode npm run gerar-entrada')
})
