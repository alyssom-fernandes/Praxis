// CSS juntado e compactado para o site. Os arquivos de css/ continuam sendo a
// fonte (é neles que se edita e é deles que os testes leem); o index.html e o
// 404.html carregam só os dois gerados:
//   css/entrada.min.css  o que segura a primeira pintura (fontes, tokens, base,
//                        componentes e telas de entrada), na ordem da cascata
//   css/app.min.css      as telas do app e os ajustes por largura e tema, que
//                        chegam sem segurar a entrada (media="print", js/entrada.js)
// Antes eram 5 + 3 pedidos, sem compactar.
//   node scripts/gerar-css.mjs            gera
//   node scripts/gerar-css.mjs --conferir só confere (sai com erro se estiver velho)
// Rodar depois de qualquer mudança em css/ (o teste de unidade falha enquanto
// os gerados estiverem velhos).
import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url)))
export const PACOTES = {
  'entrada.min.css': ['fontes.css', 'tokens.css', 'base.css', 'components.css', 'views.css'],
  'app.min.css': ['telas.css', 'modulos.css', 'themes.css', 'sistema-2.css'],
}

export async function gerarCss() {
  const saida = {}
  for (const [nome, fontes] of Object.entries(PACOTES)) {
    const r = await build({
      stdin: { contents: fontes.map(f => `@import "./${f}";`).join('\n'), resolveDir: join(RAIZ, 'css'), loader: 'css', sourcefile: nome },
      bundle: true, minify: true, write: false, logLevel: 'silent', outfile: join(RAIZ, 'css', nome),
      // Fontes e imagens ficam como estão (o caminho relativo vale do mesmo css/)
      external: ['*.woff2', '*.svg', '*.png', '*.ico', '*.webp'],
    })
    saida[nome] = r.outputFiles.find(f => f.path.endsWith('.css')).text
  }
  return saida
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const saida = await gerarCss()
  if (process.argv.includes('--conferir')) {
    const velhos = []
    for (const [nome, texto] of Object.entries(saida)) {
      const atual = await readFile(join(RAIZ, 'css', nome), 'utf8').catch(() => null)
      if (atual?.replace(/\r\n/g, '\n') !== texto) velhos.push(nome)
    }
    if (velhos.length) { console.error(`CSS gerado desatualizado: ${velhos.join(', ')}. Rode node scripts/gerar-css.mjs`); process.exit(1) }
    console.log('CSS gerado em dia')
  } else {
    for (const [nome, texto] of Object.entries(saida)) {
      await writeFile(join(RAIZ, 'css', nome), texto)
      const fonte = (await Promise.all(PACOTES[nome].map(f => readFile(join(RAIZ, 'css', f))))).reduce((s, b) => s + b.length, 0)
      console.log(`css/${nome}  ${(Buffer.byteLength(texto) / 1024).toFixed(1)} KiB (fontes: ${(fonte / 1024).toFixed(1)} KiB)`)
    }
  }
}
