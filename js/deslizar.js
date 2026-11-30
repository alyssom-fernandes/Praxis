// Deslizar a linha para agir (30/11/2026), como no Mail do iPhone: no
// celular, puxar uma linha para a esquerda mostra a ação por trás dela; passado
// um terço da largura (ou num gesto rápido), a ação acontece ao soltar. Antes
// disso, a linha volta. O toque simples continua fazendo o que fazia, e toda
// ação daqui também existe de outro jeito (WCAG 2.5.1).
//
//   ligarDeslizar(lista, { seletor, pode(el), rotulo(el), agir(el) })
//
// A linha (seletor) fica dentro de um .desliza, que leva a camada da ação.
const _celular = () => window.matchMedia('(max-width: 1023px), (max-width: 1279px) and (pointer: coarse)').matches

export function ligarDeslizar(lista, { seletor, pode = () => true, rotulo, agir }) {
  if (!lista || lista._deslizar) return
  lista._deslizar = true
  let g = null
  lista.addEventListener('touchstart', e => {
    const linha = e.target.closest(seletor)
    if (!linha || e.touches.length !== 1 || !_celular() || !pode(linha)) return
    const casa = linha.closest('.desliza')
    if (!casa) return
    g = { linha, casa, x0: e.touches[0].clientX, y0: e.touches[0].clientY, t0: performance.now(), dx: 0, horizontal: null }
  }, { passive: true })
  lista.addEventListener('touchmove', e => {
    if (!g) return
    const dx = e.touches[0].clientX - g.x0, dy = e.touches[0].clientY - g.y0
    if (g.horizontal == null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      g.horizontal = Math.abs(dx) > Math.abs(dy) * 1.2
      if (g.horizontal) {
        g.casa.classList.add('deslizando')
        g.casa.querySelector('.desliza-acao').textContent = rotulo(g.linha)
      }
    }
    if (!g.horizontal) return
    g.dx = Math.min(0, dx)
    const larg = g.casa.offsetWidth
    g.casa.style.setProperty('--dx', `${g.dx}px`)
    // A ação acende quando o gesto já basta
    g.casa.classList.toggle('desliza-pronto', -g.dx > larg / 3)
  }, { passive: true })
  const soltar = () => {
    if (!g) return
    const { linha, casa, dx, t0, horizontal } = g
    g = null
    if (!horizontal) return
    const v = -dx / Math.max(1, performance.now() - t0)
    const age = -dx > casa.offsetWidth / 3 || (-dx > 48 && v > 0.6)
    casa.classList.remove('deslizando', 'desliza-pronto')
    casa.style.removeProperty('--dx')
    // O toque que terminou o gesto não vale como clique na linha
    lista._semCliqueAte = performance.now() + 400
    if (age) {
      try { navigator.vibrate?.(10) } catch { /* sem vibração */ }
      agir(linha)
    }
  }
  lista.addEventListener('click', ev => {
    if (performance.now() < (lista._semCliqueAte || 0) && ev.target.closest(seletor)) { ev.stopImmediatePropagation(); ev.preventDefault() }
  }, true)
  lista.addEventListener('touchend', soltar)
  lista.addEventListener('touchcancel', soltar)
}
