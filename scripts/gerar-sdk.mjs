// Pacote local do SDK do Firebase, servido pelo próprio site (vendor/sdk/).
// Antes o app importava os módulos inteiros do gstatic; o Lighthouse contava
// 168 KiB do Firestore e 32 KiB do Auth sem uso na entrada. O esbuild junta só
// o que scripts/sdk/*.mjs exporta, compactado, e separa o Storage (sob demanda)
// com o núcleo do Firebase num pedaço comum aos dois.
//   node scripts/gerar-sdk.mjs            gera vendor/sdk/ e o bloco do index.html
//   node scripts/gerar-sdk.mjs --conferir só confere (sai com erro se estiver velho)
// Rodar depois de mudar a versão do pacote firebase ou os nomes de scripts/sdk/.
import { build } from 'esbuild'
import { readFile, writeFile, readdir, rm, mkdir } from 'node:fs/promises'
import { join, resolve, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url)))
const SAIDA = join(RAIZ, 'vendor', 'sdk')
const INICIO = '<!-- sdk: gerado por scripts/gerar-sdk.mjs -->'
const FIM = '<!-- /sdk -->'

export async function gerarSdk() {
  const r = await build({
    absWorkingDir: RAIZ,
    entryPoints: { principal: 'scripts/sdk/principal.mjs', storage: 'scripts/sdk/storage.mjs' },
    bundle: true, splitting: true, format: 'esm', platform: 'browser', target: ['es2020'],
    minify: true, legalComments: 'eof', write: false, metafile: true,
    // O re2js só serve às funções de regex dos pipelines do Firestore (scripts/sdk/re2js-vazio.mjs)
    alias: { re2js: './scripts/sdk/re2js-vazio.mjs' },
    outdir: SAIDA, entryNames: '[name]', chunkNames: 'comum-[hash]', logLevel: 'silent',
  })
  const arquivos = r.outputFiles.map(f => ({ nome: relative(SAIDA, f.path).split(sep).join('/'), texto: f.text }))
  // O que o principal importa direto: pré-carregado junto, sem esperar a análise
  const chavePrincipal = Object.keys(r.metafile.outputs).find(k => k.endsWith('/principal.js'))
  const comuns = r.metafile.outputs[chavePrincipal].imports.filter(i => i.kind === 'import-statement').map(i => i.path.split('/').pop())
  const versao = JSON.parse(await readFile(join(RAIZ, 'node_modules', 'firebase', 'package.json'), 'utf8')).version
  const bloco = [INICIO,
    ...['principal.js', ...comuns].map(n => `  <link rel="modulepreload" href="/vendor/sdk/${n}" fetchpriority="low">`),
    `  ${FIM}`].join('\n')
  return { arquivos, bloco, versao }
}

export function blocoNoHtml(html, bloco) {
  const i = html.indexOf(INICIO), f = html.indexOf(FIM)
  if (i < 0 || f < 0) throw new Error('index.html sem o bloco do SDK')
  return html.slice(0, i) + bloco + html.slice(f + FIM.length)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { arquivos, bloco, versao } = await gerarSdk()
  const html = await readFile(join(RAIZ, 'index.html'), 'utf8')
  const htmlNovo = blocoNoHtml(html.replace(/\r\n/g, '\n'), bloco)
  if (process.argv.includes('--conferir')) {
    const velhos = []
    const existentes = await readdir(SAIDA).catch(() => [])
    for (const a of arquivos) {
      const atual = await readFile(join(SAIDA, a.nome), 'utf8').catch(() => null)
      if (atual?.replace(/\r\n/g, '\n') !== a.texto) velhos.push(a.nome)
    }
    const sobra = existentes.filter(n => n.endsWith('.js') && !arquivos.some(a => a.nome === n))
    if (htmlNovo !== html.replace(/\r\n/g, '\n')) velhos.push('index.html (bloco do SDK)')
    if (velhos.length || sobra.length) { console.error(`SDK desatualizado: ${[...velhos, ...sobra.map(n => `sobra ${n}`)].join(', ')}. Rode node scripts/gerar-sdk.mjs`); process.exit(1) }
    console.log(`SDK em dia (firebase ${versao})`)
  } else {
    await rm(SAIDA, { recursive: true, force: true })
    await mkdir(SAIDA, { recursive: true })
    for (const a of arquivos) await writeFile(join(SAIDA, a.nome), a.texto)
    await writeFile(join(SAIDA, 'LICENSE'), `SDK do Firebase ${versao} (pacote npm "firebase"), Apache License 2.0.\nTexto da licença: https://www.apache.org/licenses/LICENSE-2.0\nOs avisos de licença dos módulos ficam no fim de cada arquivo .js.\n`)
    await writeFile(join(RAIZ, 'index.html'), htmlNovo)
    for (const a of arquivos) console.log(`vendor/sdk/${a.nome}  ${(Buffer.byteLength(a.texto) / 1024).toFixed(1)} KiB`)
  }
}
