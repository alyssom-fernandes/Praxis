# Praxis — Perfis e Permissões

## Perfis

| Perfil | Descrição |
|---|---|
| **Supremo** | Alcança todas as empresas. Configura o sistema e gerencia todos os usuários, empresas e cadastros. Nos pedidos, segue as mesmas etapas de um gestor, mas fica livre da separação de funções e da alçada: é o usuário máximo, da equipe que desenvolve o sistema. |
| **Gestor** | Visão completa e relatórios financeiros consolidados. Aprova pedidos. Cancela pedidos em qualquer etapa até Comprado. Libera claim travado. |
| **Aprovador** | Aprova pedidos das empresas a que tem acesso. Vê cotações e histórico. **Não acessa relatórios financeiros consolidados.** |
| **Comprador** | Assume pedidos (claim), anexa cotações, executa compras. |
| **Financeiro** | Visualiza pagamentos, parcelas e vencimentos. Confirma pagamentos e anexa comprovantes. Não aprova pedidos nem altera campos comerciais. |
| **Solicitante** | Abre pedidos e acompanha status. Pode cancelar pedido próprio apenas em "Solicitado". |

## Matriz de permissões

| Ação | Supremo | Gestor | Aprovador | Comprador | Financeiro | Solicitante |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| Criar pedido | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Lançar compra já feita (em nome próprio) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Confirmar ou não reconhecer a autorização de uma compra já feita (menos a que lançou) | ✅ | ✅ | ⚠️ se foi apontado | ⚠️ se foi apontado | ⚠️ se foi apontado | ⚠️ se foi apontado |
| Informar a nota fiscal depois da compra | ✅ | ✅ | — | ⚠️ só o responsável | ✅ | ⚠️ só os seus |
| Ver todos os pedidos da empresa | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ só os seus |
| Assumir pedido (claim) | ✅ | ✅ | — | ✅ | — | — |
| Liberar claim (reatribuir) | ✅ | ✅ | — | — | — | — |
| Anexar cotações | ✅ | ✅ | — | ✅ | — | — |
| Indicar cotação preferida | ✅ | ✅ | — | ✅ | — | — |
| Aprovar pedido (menos o que abriu ou cotou; com alçada, só no nível atual e uma vez por pedido) | ✅ | ✅ | ✅ | — | — | — |
| Reprovar pedido (menos o que abriu ou cotou; com alçada, quem está no nível atual) | ✅ | ✅ | ✅ | — | — | — |
| Definir a alçada de aprovação da empresa | ✅ | ⚠️ das empresas dele | — | — | — | — |
| Executar compra (menos a do pedido que aprovou) | ✅ | ✅ | — | ✅ | — | — |
| Confirmar entrega | ✅ | ✅ | — | ⚠️ só o responsável | — | ✅ |
| Registrar parcela / comprovante (menos do pedido que aprovou) | ✅ | ✅ | — | — | ✅ | — |
| Cancelar pedido (até Comprado) | ✅ | ✅ | — | — | — | — |
| Cancelar pedido próprio em Solicitado | ✅ | ✅ | — | — | — | ✅ |
| Cancelamento em massa (bulk) | ✅ | ✅ | — | — | — | ⚠️ só os seus |
| Reabrir pedido reprovado | ✅ | ✅ | — | — | — | ✅ |
| Comentar | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Adicionar/remover anexo próprio | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Remover anexo de outro usuário | ✅ | ✅ | — | — | — | — |
| Exportar selecionados (CSV) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Ver relatórios financeiros | ✅ | ✅ | — | — | ✅ | — |
| Gerenciar usuários | ✅ | ✅ | — | — | — | — |
| Gerenciar empresas | ✅ | ✅ | — | — | — | — |
| Gerenciar categorias | ✅ | ✅ | — | — | — | — |
| Ligar requisição, autoaprovação e fatura mensal da empresa | ✅ | ⚠️ das empresas dele | — | — | — | — |
| Abrir requisição sem cotação (se a empresa ligou, até o limite) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Aprovar o próprio pedido (autoaprovação ligada, até o limite) | ✅ | ✅ | ✅ | — | — | — |
| Registrar a retirada da requisição aprovada (menos quem a aprovou, salvo na autoaprovação) | ✅ | ✅ | — | ⚠️ só o responsável | — | ⚠️ só as suas |
| Pagar a fatura do fornecedor (menos os pedidos que aprovou) | ✅ | ✅ | — | — | ✅ | — |
| Criar acesso sem e-mail (usuário e senha inicial) | ✅ | ✅ | — | — | — | — |

## Acesso por módulo

Desde 27/11/2026 o Praxis tem módulos: **Compras** (os pedidos), **Serviços**
(chamados e visitas das prestadoras, [`servicos.md`](servicos.md)),
**Equipamentos** (o inventário, [`equipamentos.md`](equipamentos.md)) e, desde
04/12/2026, **Almoxarifado** (o material de escritório,
[`almoxarifado.md`](almoxarifado.md)). Cada
pessoa tem um papel em cada módulo que usa, escolhido em Administração ›
Usuários:

- **Compras:** o perfil de sempre (tabela acima) ou **Sem acesso** (a pessoa usa
  só os outros módulos).
- **Serviços:** sem acesso, **Abre chamados**, **Financeiro** ou **Gestor**.
- **Equipamentos:** sem acesso, **Consulta**, **Responsável** ou **Gestor**.
- **Almoxarifado:** sem acesso, **Consulta**, **Almoxarife** ou **Gestor**.
- **Prestadora de serviço:** um perfil à parte, de fora da empresa, ligado a uma
  prestadora (um fornecedor). Vê só Serviços, e só os chamados da prestadora
  dela. Marcada como **conta da prestadora**, cria os acessos dos técnicos.

O supremo tem todos os módulos com o papel máximo. Quem só tem Compras vê o
Praxis como antes; quem tem mais de um módulo vê na lateral um grupo por módulo
e, no celular, um item por módulo na barra de baixo.

### Serviços

| Ação | Abre chamados | Financeiro | Gestor | Prestadora | Conta da prestadora |
|---|:---:|:---:|:---:|:---:|:---:|
| Ver os chamados e visitas das suas empresas | ✅ | ✅ | ✅ | ⚠️ só da prestadora | ⚠️ só da prestadora |
| Abrir chamado | ✅ | ✅ | ✅ | — | — |
| Agendar, registrar chegada e saída, fotos, pedir extra, concluir | — | — | — | ✅ | ✅ |
| Aprovar ou reprovar extra | — | — | ✅ | — | — |
| Confirmar ou contestar o atendimento | ⚠️ os que abriu | ⚠️ os que abriu | ✅ | — | — |
| Cancelar chamado aberto ou agendado | ⚠️ os que abriu | ⚠️ os que abriu | ✅ | — | — |
| Comentar | ✅ | ✅ | ✅ | ✅ | ✅ |
| Conferência do mês | — | ✅ | ✅ | — | — |
| Configurar os serviços contratados da prestadora | — | — | ✅ | — | — |
| Criar e desativar técnicos da prestadora | — | — | — | — | ✅ |
| Cadastrar unidades e ver o código da placa | — | — | ✅ | — | — |

### Equipamentos

| Ação | Consulta | Responsável | Gestor |
|---|:---:|:---:|:---:|
| Ver a lista, as fichas e o resumo | ✅ | ✅ | ✅ |
| Cadastrar, editar, mover, conserto e volta, registrar custo | — | ✅ | ✅ |
| Fazer a contagem de uma unidade | — | ✅ | ✅ |
| Definir o preço de um novo | — | — | ✅ |
| Dar baixa e reativar | — | — | ✅ |
| Cadastrar unidades | — | — | ✅ |

Os limites de troca de cada empresa são definidos por quem administra (gestor
de Compras ou supremo), como os outros dados da empresa.

### Almoxarifado

| Ação | Consulta | Almoxarife | Gestor |
|---|:---:|:---:|:---:|
| Ver o painel, as fichas, os movimentos e para onde vai | ✅ | ✅ | ✅ |
| Registrar entrada, retirada, devolução e reposição do ponto de apoio | — | ✅ | ✅ |
| Contagem e estorno | — | ✅ | ✅ |
| Cadastrar e editar itens, criar pontos de apoio | — | ✅ | ✅ |
| Desativar item e ver o valor em estoque | — | — | ✅ |
| Pedir compra (abre o pedido no Compras) | ⚠️ quem tem Compras | ⚠️ quem tem Compras | ⚠️ quem tem Compras |

## Onde as permissões são aplicadas

1. **Cliente** (`js/`) — botões e telas são renderizados condicionalmente pelo perfil da sessão (ex.: Solicitante não vê "Aprovar"; Aprovador entra em Relatórios mas sem os cards financeiros).
2. **Roteamento** (`app.js`) — telas bloqueadas por perfil redirecionam para `?tela=pedidos`.
3. **Regras do Firestore** (`firestore.rules`) — validação no servidor pelo perfil e pelas empresas da pessoa: no token (Custom Claims `perfil`, `empresas[]`) ou, sem elas, no documento `/usuarios/{uid}`, que ela não altera:
   - conta sem perfil (criada fora do app) não lê nem grava nada, e usuário inativo fica sem perfil;
   - convites: o gestor convida só para as empresas dele e nunca como supremo, com prazo de até 60 dias; no primeiro acesso, a própria pessoa cria o seu perfil igual ao convite, enquanto ele vale, e o apaga no mesmo lote. Como ela mesma cria a conta de login ("Primeiro acesso? Criar senha"), o convite só se mostra e só vale com o e-mail confirmado pelo link do Firebase (`email_verified` no token): sem isso, alguém criaria a conta com o e-mail de outra pessoa;
   - pedidos: cada um só é lido por quem tem a empresa dele (ou pelo solicitante, nos próprios); listar exige filtrar pelas empresas do usuário, e só o supremo lista sem filtro;
   - cada passo do fluxo tem dono e campos próprios, como na tabela de [`fluxo-pedidos.md`](fluxo-pedidos.md): só quem aprova aprova (assinando com o próprio ID); só o comprador do pedido registra a compra e confirma o recebimento (além de quem pediu); só o financeiro confirma o pagamento, e cada passo só muda os campos dele;
   - separação de funções: quem abriu ou cotou o pedido (o comprador responsável) não o aprova nem reprova, e quem o aprovou não registra a compra nem o pagamento (parcelas, comprovante e conclusão). Vale para todos menos o supremo, e a tela usa a mesma conferência (`impedimentoDeFuncao`, em `js/utils.js`) para esconder a ação e dizer por quê;
   - o supremo segue as etapas como um gestor de todas as empresas: não pula etapas nem abre pedido já adiantado, grava com a entrada do histórico e assina com o próprio UID. O poder a mais dele fica na administração: usuários, convites, empresas, categorias e o contador dos números;
   - motivo e cotação: reprovar e cancelar exigem o motivo da lista e, em "Outros", o texto; o pedido reaberto traz a justificativa; o pedido só vai a "Em aprovação" apontando, em `cotacaoIndicadaId`, uma cotação que já existia e sai do lote marcada como indicada;
   - alçada (`/alcadas/{empresaId}`, `js/alcadas.js`): o gestor da empresa ou o supremo define faixas de valor com até 3 níveis (quem aprova, por perfil ou por pessoa, e quantas aprovações), com o registro da auditoria. Ao entrar em aprovação, o pedido guarda o retrato da faixa em que cai o valor da cotação indicada, e as regras conferem faixa, valor e níveis contra a alçada. Daí em diante cada voto entra na lista do nível atual, só de quem está nele e não votou em nenhum nível; o nível completo passa ao seguinte e o último aprova. O supremo aprova de uma vez, em qualquer nível. Quem votou em qualquer nível conta como quem aprovou (não compra nem paga). Mudar a alçada não mexe nos pedidos que já estão em aprovação. As regras conferem a forma das faixas; o conteúdo de cada nível fica com o app, porque conferi-lo nível a nível passa das 1.000 expressões por gravação;
   - a marca `isDemo` nasce com o pedido e não muda: ninguém transforma um pedido real em pedido da demo;
   - cotações e parcelas: escrita pelo perfil certo e só em pedidos da empresa (cotações, só pelo comprador que assumiu o pedido ou por um gestor, e só enquanto o pedido está em cotação: depois, nada muda nelas); comentários, histórico e anexos assinados por quem escreve; editar um comentário muda só o texto (com `editadoEm`: na tela, o autor edita o próprio, que fica marcado como editado), e editar ou apagar vale só dentro da empresa do pedido; apagar um comentário fica com o gestor da empresa e o supremo, não com o autor (o anexo, apaga quem o enviou ou um gestor da empresa);
   - nada muda sem registro: a edição do pedido, a cotação, o anexo e o comprovante só são aceitos com a entrada do histórico gravada no mesmo lote, do tipo certo e assinada por quem grava (a edição e o comprovante apontam para ela em `ultimaEdicaoId` e `comprovanteEventoId`; a cotação e o anexo usam o próprio ID na entrada);
   - usuários: ninguém muda o próprio perfil nem as próprias empresas (só o último acesso); o gestor só lê quem tem alguma empresa em comum com ele, só edita quem está inteiro dentro das empresas dele, não cria nem promove ninguém a supremo e só dá acesso às empresas que ele tem; empresas, só as dele;
   - conta demo: perfil próprio, `demo`, que só lê e grava o que é da demonstração (documentos com `isDemo == true`, pedidos com ID `demo-…` e as subcoleções deles, os avisos das pessoas da demo e o contador `_meta/contadoresDemo`);
   - notificações: cada usuário só lê as próprias; pelo app, só se cria o aviso de @menção, assinado por quem mencionou (os automáticos vêm das Cloud Functions);
   - datas fora do formato `aaaa-mm-dd` são recusadas para todos, inclusive a conta demo.
4. **Regras do Storage** (`storage.rules`) — cada arquivo só para quem vê o pedido (o supremo, quem tem a empresa dele e quem o pediu), conferido no Firestore, entre serviços; cotação pelo comprador que assumiu o pedido ou por um gestor da empresa (o supremo, de qualquer uma), só enquanto o pedido está em cotação; comprovante pelo financeiro ou por um gestor da empresa, menos quem aprovou o pedido; anexo assinado com o UID de quem enviou, que só ele (enquanto vê o pedido) ou um gestor da empresa apaga; a conta demo só mexe em arquivos de pedidos com ID `demo-…`. Cada avaliação lê no máximo dois documentos do Firestore, o limite do Storage: o pedido e, sem as claims, o perfil da pessoa.
5. **Testes** (`tests/regras.test.mjs`) — cada perfil tenta o que pode e o que não pode, no emulador (`npm run testar-regras`), a cada envio ao GitHub.
6. **Cloud Functions** — `setUserClaims` mantém os claims sincronizados com `/usuarios/{id}` (e os limpa de quem é desativado); alterações de perfil/empresas têm efeito no próximo refresh do token. Sem a Function, as regras leem o documento, e a mudança vale na hora. A demo pública não tem Cloud Functions: a conta demo recebe o perfil `demo` pelo e-mail (`eDemo()` nas regras), e os claims gravados no token dela não valem. `triggerDemoSeed` (plano pago) só atende a conta demo ou um supremo, uma vez por dia.

## Relatórios por perfil

| Perfil | O que vê no dashboard |
|---|---|
| Supremo / Gestor | Tudo: total gasto, parcelas, gasto por empresa, status, export Excel/PDF |
| Financeiro | Tudo (foco em parcelas e vencimentos) |
| Aprovador | Apenas operacional: total de pedidos, ag. aprovação, status — **sem valores financeiros nem export** |
| Comprador / Solicitante | Sem acesso à tela de relatórios |
