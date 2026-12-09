// Desfazer no lugar de "tem certeza?" (como no Gmail e no Linear; estudo dos
// grandes, 08/12): a ação aparece feita na hora e a gravação só sai quando o
// aviso some. Desfazer cancela a gravação, então nada precisa ser recriado
// (as regras do Firestore não deixariam recriar um comentário de outra pessoa).
// Esconder ou fechar a página grava na hora; sem rede, a cópia local do
// Firestore envia na próxima abertura.
// Só para o que é reversível e não avisa ninguém: decisões do fluxo (aprovar,
// pagar, entregar) continuam com confirmação.
import { t } from './constants.js'
import { prxToast } from './ui.js'

// Ids escondidos enquanto a gravação espera: quem relê a lista no meio da
// janela (outro comentário gravado, a volta ao pedido) não os traz de volta
export const ocultos = new Set()
const _pendentes = new Set()

export function comDesfazer({ mensagem, ids = [], executar, desfazer, aoFalhar, ms = 6000 }) {
  for (const id of ids) ocultos.add(id)
  let feito = false
  const gravar = async () => {
    if (feito) return
    feito = true
    clearTimeout(timer)
    _pendentes.delete(gravar)
    try { await executar() } catch (err) { console.warn('Gravação adiada:', err); aoFalhar?.(err) } finally { for (const id of ids) ocultos.delete(id) }
  }
  const timer = setTimeout(gravar, ms)
  _pendentes.add(gravar)
  // O aviso sai um pouco antes da gravação: o "Desfazer" nunca fica na tela
  // depois que ela já saiu
  prxToast(mensagem, 'success', {
    duracao: ms - 400,
    acoes: [{ rotulo: t('desfazer'), fn: () => {
      if (feito) return
      feito = true
      clearTimeout(timer)
      _pendentes.delete(gravar)
      for (const id of ids) ocultos.delete(id)
      desfazer()
    } }],
  })
}

const _gravarTudo = () => { for (const g of [..._pendentes]) g() }
addEventListener('pagehide', _gravarTudo)
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') _gravarTudo() })
