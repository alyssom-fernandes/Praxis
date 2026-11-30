// O selo da presença (30/11/2026): quando o técnico lê a placa da unidade, a
// chegada (ou a saída) se assina na tela. Diferente do carimbo da decisão
// (js/ui.js, seloDeDecisao), que cai sobre o papel: aqui o anel se desenha em
// volta da hora, com o nome da unidade escrito nele, e três ondas saem do
// centro, como o sinal do lugar. Só pela placa: o registro à mão fica com o
// aviso de texto. Decorativo (o aviso de texto continua); não recebe toque.
// Com movimento reduzido, aparece pronto e some.
import { t } from './constants.js'
import { esc } from './utils.js'

let _seq = 0

export function seloDePresenca({ momento, unidade = '', quando = new Date() }) {
  try { navigator.vibrate?.([12, 36, 12, 36, 28]) } catch { /* sem vibração */ }
  document.querySelector('.selo-presenca')?.remove()
  const id = `presenca-arco-${++_seq}`
  const en = document.documentElement.lang === 'en'
  const hora = quando.toLocaleTimeString(en ? 'en-US' : 'pt-BR', { hour: '2-digit', minute: '2-digit' })
  const data = quando.toLocaleDateString(en ? 'en-US' : 'pt-BR')
  const rotulo = t(momento === 'chegada' ? 'svSeloChegada' : 'svSeloSaida')
  // O anel dá uma volta inteira: o texto se repete só quando é curto
  // (nome muito longo encurta: o anel não comporta mais de uma volta)
  const nome = unidade.length > 30 ? `${unidade.slice(0, 29).trim()}…` : unidade
  const volta = `${rotulo} · ${nome || 'PRAXIS'} · ${data} · `.toUpperCase()
  let anel = volta
  while (anel.length < 44) anel += volta
  const selo = document.createElement('div')
  selo.className = `selo-presenca selo-${momento}`
  selo.setAttribute('aria-hidden', 'true')
  selo.innerHTML = `
    <span class="presenca-onda"></span><span class="presenca-onda"></span><span class="presenca-onda"></span>
    <svg class="presenca-disco" viewBox="0 0 200 200">
      <defs><path id="${id}" d="M100,100 m-76,0 a76,76 0 1,1 152,0 a76,76 0 1,1 -152,0"/></defs>
      <circle class="presenca-fundo" cx="100" cy="100" r="97"/>
      <circle class="presenca-borda" pathLength="1" cx="100" cy="100" r="94"/>
      <circle class="presenca-borda fina" pathLength="1" cx="100" cy="100" r="62"/>
      <text class="presenca-anel"><textPath href="#${id}" textLength="474" lengthAdjust="spacing">${esc(anel)}</textPath></text>
      <text class="presenca-rotulo" x="100" y="80" text-anchor="middle">${esc(rotulo.toUpperCase())}</text>
      <text class="presenca-hora" x="100" y="118" text-anchor="middle">${esc(hora)}</text>
      <path class="presenca-traco" pathLength="1" d="M78 132 h44"/>
    </svg>`
  document.body.appendChild(selo)
  setTimeout(() => selo.classList.add('saindo'), 1900)
  setTimeout(() => selo.remove(), 2300)
}
