# Praxis — Almoxarifado

O material de escritório (e de copa) de cada empresa: quanto tem, quanto tem
durado, quando é preciso comprar, quem levou, para onde foi e quando entrou.
A pergunta que ele responde: **o que está acabando?**

## Quem usa

| Papel no Almoxarifado | O que faz |
|---|---|
| **Consulta** | Vê o painel, as fichas, os movimentos e para onde vai o material. |
| **Almoxarife** | Registra entradas, retiradas, devoluções, a reposição do ponto de apoio e a contagem; cadastra e edita os itens; estorna um registro errado. |
| **Gestor** | Tudo isso, mais: desativa itens e vê o valor em estoque. |

Só o almoxarife e o gestor registram: quem retira o material não mexe no
sistema. É o controle central que os guias de almoxarifado recomendam (o
caderno de retirada falha porque as pessoas esquecem ou têm pressa). Quem
**recebe** é um campo da retirada (a pessoa e o setor), separado de quem
**registra**. O supremo é gestor em todos os módulos.

## O painel

- **Quatro números**, que também filtram: **Acabou**, **Comprar já**,
  **Comprar logo** e **Em dia**.
- **A faixa de comprar:** quando há itens que acabaram ou acabam antes de a
  compra chegar, um botão monta o pedido de reposição no Compras, já com os
  itens e as quantidades sugeridas.
- **Os itens em ordem de urgência**, com o saldo, quanto ainda duram e uma
  barra (escala de 60 dias) com o traço do prazo da compra.
- **Movimentos:** o que entrou e saiu, por dia.
- **Para onde vai:** os setores e as pessoas que mais retiram nos últimos 90
  dias, em valor quando os itens têm preço.
- **Mais:** item novo, lista colada da planilha, reposição do ponto de apoio,
  contagem, etiquetas da prateleira e a planilha do estoque (CSV).

## A conta: quanto dura e quando comprar

- **Consumo médio por dia:** as saídas dos últimos 3 meses (o mês de agora
  conta até hoje). Item de saída rara, como toner, com consumo em um mês só,
  olha 6 meses. Antes de 14 dias de vida do item não há média: vale o mínimo.
- **Ponto de compra** = consumo por dia × prazo da compra + mínimo (o mínimo é
  o estoque de segurança).
- **Acabou:** saldo zero. **Comprar já:** saldo no ponto de compra ou abaixo.
  **Comprar logo:** até 15 dias de consumo acima dele. **Em dia:** o resto.
- **Sugestão de compra:** o consumo do prazo e de mais 30 dias, mais o mínimo,
  menos o saldo, em embalagens fechadas ("1 cx com 50 un").
- **Parado:** tem saldo e não sai nada há três meses ou mais.

O saldo é o estoque central mais o que está nos pontos de apoio.

## Os movimentos

O saldo é a soma dos movimentos: ninguém digita "agora são 30".

| Movimento | Estoque central | Ponto de apoio | Consumo do mês |
|---|---|---|---|
| Saldo de abertura (cadastro) | + | | |
| Entrada (compra que chegou) | + | | |
| Retirada (quem recebeu e setor) | − | | + |
| Devolução | + | | − |
| Levar ao ponto de apoio | − | + | |
| Trazer do ponto de apoio | + | − | |
| Usado no ponto de apoio (na reposição) | | − | + |
| Contagem (o que há na prateleira) | diferença | | |
| Estorno | o contrário do original | | |

- **Ponto de apoio:** umas poucas unidades num lugar de acesso fácil (a gaveta
  da recepção). Ninguém anota cada pegada: na **reposição**, conta-se o que
  sobrou, a diferença vira consumo e o Praxis sugere quanto levar para
  completar o nível do item. É o método dos estoques de apoio dos hospitais
  (nível de reposição).
- **Contagem:** digita-se o que há na prateleira; a diferença vira acerto, com
  motivo. A contagem precisa partir do saldo de agora (as regras conferem).
- **Estorno:** o registro errado continua no histórico, riscado, ao lado do
  estorno, que o desfaz uma vez só. O consumo volta no mês do original.
- **Custo médio:** ponderado, recalculado a cada entrada com preço. A
  retirada guarda o custo da hora, para o valor por setor.

## A ficha do item

O cartão de decisão com a próxima ação (pedir compra, retirada, entrada), os
números (saldo, estoque central, ponto de apoio, consumo por mês), a régua de
quanto o saldo dura contra o prazo da compra, o consumo dos últimos 6 meses,
os setores que mais levam e a ficha de movimentos (kardex) com o saldo depois
de cada um e o estorno.

## Rapidez

- A retirada, a entrada e a devolução são uma janela só, para vários itens:
  a busca já aberta, os itens que mais saem à mão, o saldo de cada um à vista,
  + e − de quantidade e **Enter** no computador (um leitor de código também
  tecla Enter). A pessoa escolhida traz o setor dela.
- Passar do que há no estoque central avisa na hora, na linha do item.
- **Etiquetas da prateleira** (PDF, 24 por folha A4): o QR abre a retirada do
  item já preenchida; a etiqueta mostra o mínimo e o prazo da compra.
- No celular, o **+** da barra de baixo abre a retirada.
- **Carga inicial:** a lista colada da planilha (nome, unidade, quantidade,
  mínimo) vira os itens com o saldo de abertura, e a categoria sai do nome.

## Compras

- **Pedir compra:** da faixa do painel ou da ficha, o pedido novo do Compras
  abre preenchido com os itens e as quantidades sugeridas.
- **Dar entrada no almoxarifado:** no pedido entregue (ou pago), o menu leva à
  entrada já com as linhas do pedido ligadas aos itens pelo nome, com a
  quantidade (caixas viram unidades) e o preço. A linha que não acha o item
  fica listada, para cadastrar.

## Dados e regras

Tudo da empresa fica em `almox/{empresaId}`:

- `almox/{empresa}` — os setores e as pessoas já usados nas retiradas.
- `almox/{empresa}/itens/{id}` — o cadastro e os números: `central`,
  `apoioTotal`, `apoio` (por ponto), `nivelApoio`, `consumoMes`
  (`aaaa-mm` → quantidade), `custoMedio`, `ultimoMovId`.
- `almox/{empresa}/movs/{id}` — um documento por movimento, que não muda nem
  se apaga (só ganha a marca do estorno).
- `almox/{empresa}/pontos/{id}` — os pontos de apoio.

As regras do Firestore conferem cada movimento: o item aponta para um
movimento novo do mesmo lote, assinado por quem grava; o efeito é o do tipo;
o estoque central, o ponto de apoio e o consumo do mês fecham; nada fica
negativo; o mês é o de Brasília (com um dia de folga para o relógio do
aparelho). Cada item vai no seu lote (as regras param em 20 leituras por
lote). Testes: `tests/regras-almox.test.mjs` (regras), `tests/modulos.test.mjs`
(contas) e `tests/almox.test.mjs` (ponta a ponta).

Um índice composto em `movs` (`itemId`, `em` decrescente) serve a ficha do
item (`firestore.indexes.json`).

## Demo

A Nexara tem um almoxarifado de exemplo com quatro meses de história
(`js/demo-almox.js`): retiradas dos setores, compras, a gaveta da recepção,
uma contagem com diferença, uma devolução e um estorno. Hoje: um item
acabou, dois para comprar já, quatro para comprar logo e o resto em dia (um
parado e um recém-cadastrado). A Diana é almoxarife, a Beatriz é gestora e o
Carlos consulta.
