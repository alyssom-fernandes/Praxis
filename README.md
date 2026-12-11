# Praxis

![Praxis: the request board on desktop and an order's detail on a phone](docs/telas/capa.png)

Praxis runs the purchasing of a group of companies, from request to payment.
Someone opens a request, a buyer gathers supplier quotes, an approver decides,
the purchase is made, delivery is confirmed and finance pays the installments.
Every step has an owner, a deadline and a history, and each role sees only what
belongs to it. Beyond purchasing, three modules: **Services** (provider service
requests, with proof of presence), **Equipment** (the inventory and its repairs)
and **Supplies** (the office stock: what ran out and what to buy).

**Live demo:** [praxis-af618.web.app](https://praxis-af618.web.app). On the sign-in screen, click **Acessar modo demo** (open demo mode). The product presentation (in Portuguese) is at [/apresentacao.html](https://praxis-af618.web.app/apresentacao.html).

[![Tests](https://github.com/alyssom-fernandes/Praxis/actions/workflows/testes.yml/badge.svg)](https://github.com/alyssom-fernandes/Praxis/actions/workflows/testes.yml)
![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-C9A15C?style=flat-square&labelColor=1B1A17&logo=javascript&logoColor=EEE9DF)
![Firebase](https://img.shields.io/badge/Firebase-Firestore_·_Auth_·_Storage-C9A15C?style=flat-square&labelColor=1B1A17&logo=firebase&logoColor=EEE9DF)
![No framework](https://img.shields.io/badge/framework-none-C9A15C?style=flat-square&labelColor=1B1A17)
![Accessibility checked with axe-core](https://img.shields.io/badge/accessibility-checked_with_axe--core-C9A15C?style=flat-square&labelColor=1B1A17)
![Languages](https://img.shields.io/badge/languages-pt_·_en-C9A15C?style=flat-square&labelColor=1B1A17)
![License](https://img.shields.io/badge/license-MIT-C9A15C?style=flat-square&labelColor=1B1A17)

This README is also available in [Portuguese](README.pt-br.md). The app speaks Brazilian Portuguese and English: switch on the sign-in screen or in Settings.

**Case study:** [how it was built and why, with links to the code](https://alyssom-fernandes.github.io/portfolio/en/projetos/praxis/) on my portfolio.

**Contents:** [In 30 seconds](#in-30-seconds) · [Screens](#screens) · [In motion](#in-motion) · [Features](#features) · [Quality, measured](#quality-measured) · [How an order moves](#how-an-order-moves) · [Technical decisions](#technical-decisions) · [Running it](#running-it) · [Structure](#structure)

## In 30 seconds

1. Open the [demo](https://praxis-af618.web.app) and click **Acessar modo demo**.
   Choose who you want to be: one person per role (administrator, manager, approver, buyer, finance,
   requester or a service provider's technician), each seeing and doing only what their role allows. You can switch at any time from the bar
   at the top. There are three fictitious companies, with 34 orders spread across every stage.
2. As **Carlos Ferreira** (approver), open **PRX-0003** in Minha fila (my queue): compare the three quotes and approve, or reject with a reason, on the order page or right on the card.
3. Switch to **Eduardo Lima** (finance) and open the bell: **PRX-0012** (purchased, paid upfront) has an overdue installment. Open it and record the payment.
4. In **Relatórios** (reports), change the period and export to PDF or Excel, or print it.
5. Switch to **Beatriz Nunes** (manager) and go through the modules: in **Serviços** (services), a request with an extra waiting for approval; in **Equipamentos** (equipment), an air conditioner whose repairs already call for a replacement; in **Almoxarifado** (supplies), what ran out and what to buy.
6. Switch roles (for example, to the requester or the technician) and see the same operation through the eyes of whoever owns each step.
7. Play around freely: the demo data resets every day.

## Screens

Captured from the demo.

| Request board, dark theme | Order detail, light theme |
|---|---|
| ![Board with status columns, from requested to paid, in the dark theme](docs/telas/kanban-escuro.png) | ![Detail of an order awaiting approval, with quotes, people involved and time per stage, in the light theme](docs/telas/detalhe-claro.png) |
| **Reports, light theme** | **Users and roles, dark theme** |
| ![Reports with indicators, monthly spend, status, categories and upcoming installments](docs/telas/relatorios-claro.png) | ![User list with role, companies and status](docs/telas/usuarios-escuro.png) |
| **Sign-in** | **The order as a PDF** |
| ![Sign-in screen with the order flow illustrated and access to the demo](docs/telas/entrada-escuro.png) | ![First page of an order's PDF, with details, quotes, installments and history](docs/telas/pdf-pedido.png) |

| On a phone, light theme | On a phone, dark theme |
|---|---|
| <img src="docs/telas/celular-claro.png" alt="Order detail on a phone, light theme" width="260"> | <img src="docs/telas/celular-escuro.png" alt="Request board on a phone, dark theme" width="260"> |

| On a tablet, lying down: the order in two columns, the decision at hand |
|---|
| ![An order awaiting approval on a tablet in landscape, with the details on the left, the decision panel on the right and the approve button in the bottom bar](docs/telas/tablet-escuro.png) |

| Services: a request with an extra waiting for the manager | Equipment: repairs against the price of a new one |
|---|---|
| ![A service request on site, with the technician's extra waiting for approval, the contract deadline and the QR check-in](docs/telas/servicos-chamado-escuro.png) | ![An air conditioner whose repairs add up to 92% of a new one's price, with the replace suggestion and the repair history](docs/telas/equipamento-claro.png) |
| **The provider's technician, on a phone** | **Equipment inventory, on a phone** |
| <img src="docs/telas/celular-tecnico-escuro.png" alt="The technician's view of a request on site: what to do next and the Photos, Ask for extra and Finish buttons" width="260"> | <img src="docs/telas/celular-equipamentos-claro.png" alt="Equipment list grouped by site, with labels, search and quick filters" width="260"> |
| **Supplies: what ran out and what to buy** | **Supplies, on a phone** |
| ![The supplies panel with its four counts (Out of stock, Buy now, Buy soon, Stocked), the buy banner and the items grouped by status](docs/telas/almox-escuro.png) | <img src="docs/telas/celular-almox-claro.png" alt="Supplies on a phone: the four counts and the items grouped by status, with each one's balance" width="260"> |

## In motion

<img src="docs/telas/movimento.webp" alt="On a phone, the approver opens an order from their queue: the card title travels into the order header; they approve, and a bronze seal stamps the decision" width="300">

On a phone, from the approver's queue: the card title travels into the order header, and approving ends with the bronze seal (8.5 seconds; each transition frame stays at least 90 ms on screen so each step shows). Moving between Orders, My queue and Reports slides the content in the direction you are going, and the report bars rise when the page opens. With reduced motion turned on, all of it is instant.

---

## Features

**The flow**

- **Board and list.** The seven stages side by side, a total per column and a deadline on every card; drag and drop follows each role. The list adds filters, sorting, saved views and bulk actions. My queue shows only what waits on you (on a desktop, as a list, one row per order), and whoever decides approves or rejects right on the card.
- **Quotes.** Several proposals per order, compared side by side with the difference to the lowest, and a supplier registry that never duplicates names, with CSV import.
- **Approval with a trail.** Approve, or reject with a reason; a rejected order can be reopened with a justification. Approval tiers by value set how many people approve, and who, by the amount of the chosen quote, which the order stores and the rules check.
- **Purchase, delivery and installments.** Supplier, final amount and installments; each installment is paid with its receipt, and the last one closes the order.
- **Purchase already made.** For what was bought outside Praxis: what, where, how much, the invoice (its number typed or read from the QR code, and the file, which can also be attached later), who authorized it and why. If it has arrived and is paid, it is recorded in one step.
- **Several items per order.** Up to 30 items with quantity, unit and unit price, a discount in R$ or %, and the vehicle (old or Mercosur plate, as one record) with the mileage. While typing, the history suggests the unit, last price, supplier and category.
- **Requisition without quotes.** For the usual supplier, when the company turns it on (with an amount limit): the order goes straight to approval, the authorization comes out as a PDF to show at the counter, and whoever picked it up records the pickup. The company can also let the approver who opened an order approve it up to an amount, logged in the history.
- **Supplier invoice.** When the company turns it on, finance pays at once the delivered purchases from the same supplier.
- **Buy again and "Usually runs out".** Finished orders repeat with one tap, and the buyer's queue flags the item that usually runs out, from the typical interval of past purchases.

**Services, equipment and supplies** (three modules beyond purchasing, each person with a role per module)

- **Service requests with proof of presence.** Contracted providers get requests and recurring visits; the technician scans the site's QR sign on arrival and departure (server time, phone location, and a proof the provider cannot copy), takes before and after photos and writes up the work. Extras are approved before they are done; the requester confirms or disputes.
- **Monthly check.** Per provider and month: visits done and missed, confirmed requests, open disputes and approved extras, as a page and a CSV, to check the invoice against.
- **Equipment inventory.** QR labels in PDF, location, warranty, repairs against the price of a new one with a replacement warning, a stock count per site, and a delivered order that turns into an inventory item in one tap. Each edit is kept with the before and after.
- **Supplies.** Each company's office and kitchen supplies: how much is in the central stock and at each supply spot, how long it usually lasts and when to buy (Out of stock, Buy now, Buy soon, Stocked), with the purchase order one tap away. Withdrawals with who received them and the department, receipts, returns, restocking a supply spot, counts with a reason, and reversals that leave the wrong entry struck through in the history. Details (in Portuguese) in [`docs/servicos.md`](docs/servicos.md), [`docs/equipamentos.md`](docs/equipamentos.md) and [`docs/almoxarifado.md`](docs/almoxarifado.md).

**Control**

- **Six roles, enforced on the server.** Each stage moves only by the role that owns it, and whoever opens or quotes an order cannot approve it. Matrix in [`docs/permissoes.md`](docs/permissoes.md).
- **Several companies.** Each person works only with the companies they belong to; the top role sees all of them.
- **Access without e-mail.** For staff without e-mail, the manager creates a username and a first password, and the person picks their own on first sign-in.
- **Audit, history and a copy of the data.** Administrative changes (people, invites, companies, categories, suppliers, approval tiers, sites and the supplies records) are logged with who, when, and the before and after; the rules refuse a change without its log entry, and each registry dialog opens its own history. A manager downloads everything from their companies as JSON, with counts to check against.

**Reports**

- Spend, orders, savings from quotes and installments due, against the previous period; charts by month, stage, category and company; process time per step, with the bottleneck; PDF, Excel and a print layout. Approvers see operational data only.

**Experience**

- **The next step is always visible.** Each order says who acts next and what is missing.
- **Phone, tablet and desktop, with an app's feel.** On a phone, a bottom bar with tabs and "+", a top bar that turns to frosted glass on scroll, grouped-row lists, sheets that slide up and close with a drag, 44 px touch targets and the Android back button closing the open window. Requesters open on "My orders". A tablet lying down shows the order in two columns, as on a desktop.
- **Explanations behind a "?" and undo.** What each option and screen is for sits behind a "?" next to its title, opened with a tap, so the screen shows only what is used. Deleting a comment or removing an attachment or a saved view shows a notice with "Undo", and the write waits for the notice to go away.
- **Installable and offline.** The whole app version stays on the device: it opens without network, and a new version only takes over when the person taps "Update". An order opened offline is kept on the device and goes out by itself when the connection returns.
- **Search and a WhatsApp nudge.** Search finds by number, item, supplier and plate, and also service requests and equipment; an order waiting on someone has "Notify on WhatsApp" with the message and link ready.
- **Motion with a purpose, keyboard and palette.** The transitions above, a command palette (Ctrl+K) and one-key shortcuts, a guided tour, light and dark themes, and Portuguese and English.
- **Comments with @mentions, attachments and the full history** in one timeline, and in-app notifications in real time (the automatic ones come from Cloud Functions, with e-mail once an API key is set).
- **Demo mode** with fictitious data whose dates follow today's date, rebuilt every day.

## Quality, measured

Every number below was measured, with the date and the command that repeats it. The phone measurements simulate Lighthouse's "slow 4G" (150 ms, 1.6 Mbit/s) and a 4x slower CPU, and take the median of three runs.

| What | Result | Measured | Command |
|---|---|---|---|
| Lighthouse on the live site: performance, accessibility, best practices, SEO | 99 · 100 · 100 · 100 | Dec 10, 2026 | `URL=https://praxis-af618.web.app/ RODADAS=3 npm run lighthouse` |
| Sign-in screen painted, first visit, on a phone | 2.0 s | Dec 10, 2026 | `npm run medir-desempenho` |
| Reopening the app, up to the board | 3.1 s | Dec 10, 2026 | `npm run medir-desempenho` |
| Opening with no connection, up to the board | 0.5 s | Dec 10, 2026 | `npm run medir-desempenho` |
| Every role's and module's main screens at 390 and 360 px: sideways scroll, 44 px targets, 16 px fields, contrast and axe-core (WCAG 2.2 AA rules) | no failure | Dec 10, 2026 | `npm run testar-e2e` |
| End to end, against the emulators: the order, the requisition, the supplier invoice, the invoice file, access without e-mail, the order kept offline, the modules, Supplies and undo | 16 tests pass | Dec 10, 2026 | `npm run testar-e2e` |
| Security rules, on the emulator | 103 tests pass | Dec 10, 2026 | `npm run testar-regras` |
| Unit tests: text in both languages, contrast and focus, design system scales, installable app, Supplies, notices | 127 tests pass | Dec 10, 2026 | `npm run testar-unidade` |

GitHub Actions runs the tests, the type check and Lighthouse (90 minimum in all four scores) on every push.

## How an order moves

```mermaid
flowchart LR
  S[Requested] -->|buyer claims| C[Quoting]
  C -->|quote chosen| A[Awaiting approval]
  A -->|approve| P[Approved]
  A -->|reject with reason| R[Rejected]
  P -->|purchase made| CO[Purchased]
  CO -->|delivery confirmed| E[Delivered]
  E -->|last installment paid| G[Paid]
  R -.->|reopened with justification| S
```

An order can be cancelled with a reason: by its requester while it waits for a buyer, and by a manager until delivery. It only goes to approval with a chosen quote, and from then on its quotes no longer change. Whoever opened or quoted an order cannot approve or reject it, and quotes and delivery belong to the buyer who claimed it. The rules for each transition are in [`docs/fluxo-pedidos.md`](docs/fluxo-pedidos.md), and the name of each stage and interface term in [`docs/glossario.md`](docs/glossario.md) (Portuguese, with the English terms).

## Technical decisions

- **No framework and no bundler for the app.** The browser loads the app's ES Modules directly. `npm run gerar` only joins and minifies the CSS into two files (sign-in and app) and builds the Firebase SDK into `vendor/sdk`; its output is committed. The whole interface comes from a CSS token system with light and dark themes, and type, spacing and layer scales that the tests check ([`docs/sistema.md`](docs/sistema.md), in Portuguese).
- **Security on the server, not in the UI.** Each user's role and companies come from the auth token (custom claims set by a Cloud Function) or, on the free plan without the Function, from the person's own document, which only a manager or the supremo can change. The Firestore and Storage rules check every read and write: who may take each step of an order, which fields that step may change, and which companies each user reaches, files included (the Storage rules look up in Firestore the order each file belongs to). They also require the reason for rejecting or cancelling and the chosen quote before approval. No role skips a step, the top one included: its extra power is administration (people, companies and registries). The rules have automated tests on the emulator (`npm run testar-regras`), run by GitHub Actions on every push.
- **Separation of duties.** Whoever opens or quotes an order cannot approve or reject it, and whoever approves it cannot record the purchase or the payment. The rules enforce it in Firestore and Storage, and the screens run the same check to hide the action and say why. The supremo, the top role kept for the team that develops the system, is exempt from it and from the approval levels.
- **Defense in depth in the browser.** Everything written by users is escaped before it reaches the page, and the site sends a Content Security Policy with no inline scripts, plus anti-framing and no-sniff headers. Fonts, the Firebase SDK and the export libraries (jsPDF and ExcelJS) are served by the site itself, and the CSP allows no script from any other address.
- **No races between users.** Claiming an order and approving it use `runTransaction`: if two people click at once, only one wins. Every status change writes its history entry in the same transaction or batch, so an order never moves without a record. Edits, quotes, attachments and receipts do the same, and the rules refuse them without the entry.
- **A demo that never gets stale.** The seed stores the date it was written for and shifts every date to today on each rebuild.
- **The public demo runs on Firebase's free plan.** It has no Cloud Functions: the demo account gets its role from the rules (by e-mail), the daily rebuild runs in the app itself ([`js/demo-reset.js`](js/demo-reset.js)), in the background, so the first visitor of the day sees the board right away, and the notifications in the bell are samples. In the demo, the person you pick changes the screens and the actions offered; the server-side enforcement of each role is proven by the rules tests. Automatic notifications, e-mails and scheduled jobs run in the emulators or on the paid plan. Cloud Storage has also required the paid plan since February 3, 2026 ([Firebase FAQ](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024)), so file uploads are turned off in the demo: quotes are recorded without the file, and attachments, receipts and the invoice file show a notice instead.
- **A demo account that cannot reach real data.** Its password ships in the public `js/config.js`, so the rules give it a role of its own, `demo`, that is worth nothing else: it only reads and writes records marked as demo (orders with `demo-…` IDs and `isDemo == true`, the demo people, companies, categories and suppliers) and files of demo orders. It never touches real users, companies, categories, orders or files, and a real order can never be turned into a demo one.
- **Everything verifiable locally.** With the Firebase emulators the whole app runs on your machine without touching real data.

More in [`docs/arquitetura.md`](docs/arquitetura.md), and the reasoning behind each choice in [`docs/decisoes.md`](docs/decisoes.md) (Portuguese).

## Running it

### Locally, with the emulators (no Firebase account needed)

Requirements: Node.js 24.12+ and Java 21+ (for the Firestore emulator).

> **On Windows,** if the Firestore emulator stops right after starting, point Java's temporary folders to a folder of your own before running it, for example `set JAVA_TOOL_OPTIONS=-Djava.io.tmpdir=C:\tmp -Djdk.net.unixdomain.tmpdir=C:\tmp` (it happened with JDK 21, with the default user temp folder).

```bash
npm install
cd functions && npm install && cd ..
cp js/config.example.js js/config.js   # the sample values already work with the emulators
npm run emuladores                     # keep it running
```

In another terminal:

```bash
npm run seed      # 34 orders, 3 companies and one account per role
npm run servir    # the app is served at http://localhost:8123
```

To run the security rules tests (they start and stop their own emulators):

```bash
npm run testar-regras
```

After changing js/, css/, index.html, fonts or icons, run `npm run gerar`: it joins and minifies the CSS, builds the Firebase SDK and refreshes the service worker list.

The unit tests need no emulator. They cover the service worker list (the test fails while it is stale), the manifest and the CSS versions, the interface text check (every key in both languages, no text outside the dictionary), color contrast in both themes (text at 4.5:1; focus ring, field border and the Urgent badge at 3:1, per WCAG) with a single focus style across the CSS, the design system scales (type, spacing and layers, nothing below 12 px), the supplies math and the Cloud Functions' notification rules (who gets each notice, one notice per event, dates in São Paulo time):

```bash
npm run testar-unidade
```

The end-to-end test opens the app in a headless browser (Playwright) against the emulators with the seed data, and takes one request from opening to approval, each step signed in with its own role (requester, buyer, approver). In the same command:
- `tests/fases.test.mjs` covers the requisition up to pickup, the supplier invoice, the invoice file, access without e-mail and the order kept offline;
- `tests/almox.test.mjs` covers Supplies, from a pasted list to an edit logged in the audit;
- `tests/celular.test.mjs` goes through the main screens of each role and of the modules at 390 and 360 px (no sideways scroll, 44 px touch targets, an accessible name on every control, 16 px fields, AA contrast and no console errors) and opens the app offline, through the service worker and the local cache.

The first time, download the browser:

```bash
npx playwright install chromium
```

```bash
npm run testar-e2e
```

Performance is measured on a simulated phone (390 × 844, Lighthouse "slow 4G" and a 4x slower CPU) against the emulators: first visit to the sign-in screen, sign-in to the board, reopening the app to the board and opening it offline, as the median of three runs:

```bash
npm run medir-desempenho
```

And Lighthouse on the sign-in screen, served as Firebase Hosting serves it (CI requires 90 in all four scores):

```bash
npm run lighthouse
```

Type checking (TypeScript, no build) covers the app's rule modules: `npm run tipos`.

On `localhost` the app connects to the emulators by itself. Use **Acessar modo demo**, or sign in as
`supremo@`, `gestor@`, `aprovador@`, `comprador@`, `financeiro@` or `solicitante@praxis.app`, all with the
password `demo1234`, to see the system through each role.

### On your own Firebase project

1. Create a project with Firestore, Authentication (email and password), Storage and Cloud Functions.
2. Fill `js/config.js` with the project keys and update `.firebaserc`.
3. `npx firebase deploy`. The rules (`firestore.rules`, `storage.rules`) and indexes are in the repository. The Storage rules read the role from Firestore; on the first deploy, Firebase asks you to allow that access.
4. In Authentication › Settings › User actions, keep account creation on (the default): invited people create their own password in the app. The rules only accept an invitation from an account whose email was confirmed through the link Firebase sends.
5. Create the first supremo by hand: the sign-in account in Authentication and, in Firestore, the document `usuarios/{account UID}` with `nome`, `email`, `perfil: "supremo"`, `empresas: []` and `ativo: true`.
6. From then on, people join by invitation: in Settings › Users, an administrator invites by email. On the sign-in screen, the person taps **Primeiro acesso? Criar senha** (First time here? Create password), uses the invited email and confirms it through the link Firebase sends; on the next sign-in, the person gets the role from the invitation. An account created by hand in Authentication also works once its email is confirmed (the app sends the link on the first sign-in).

> **Do not create the demo account (`demo@praxis.app`) in a project with real data.** Its password goes into `js/config.js`, which the site serves to every visitor. The rules keep it away from real data, but anyone with it could still create and change demo records. The demo account belongs only in a project made for the public demo.

## Structure

```
index.html            single entry point, with the sign-in screen already written in (scripts/gerar-entrada.mjs)
css/                  tokens → base → components → views become entrada.min.css; telas → modulos → themes
                      become app.min.css (npm run gerar)
js/
  entrada.js          entry point: the sign-in screen shows without waiting for Firebase
  app.js              session, routes (?tela=), sidebar, navigation, card ↔ order transition
  estado.js           the session and the hooks modules share, with no window globals
  constants.js        stages, roles, t() and idioma()
  textos-pt.js        interface text in Portuguese (ships with the app)
  textos-en.js        English text (downloaded only when English is chosen)
  pedidos*.js         board and list, "My orders", filters, saved views, bulk actions
  pedido-detalhe.js   the order page; detalhe-*.js: decision, actions, comments, attachments
  itens*.js           order items (discount, plate, suggestions, search, "Usually runs out")
  novo-pedido.js      items, vehicle, cost center and requisition in the order form
  requisicao.js       requisition: PDF authorization and invoice math; detalhe-requisicao.js, the pickup
  fatura.js           the supplier invoice; acesso.js and senha-nova.js, access without e-mail
  relatorios*.js      dashboard, charts and exports
  ui.js, tour.js      shared components (notices, dialogs, decision seal) and the tour
  ajuda.js            the "?" explanations; desfazer.js, the notice with "Undo"
  nav-modulos.js      the sidebar per module; barra-baixo.js, the phone's bottom bar
  config-*.js         users, registries, approval tiers, audit and preferences
  auditoria.js        an administrative change with its log entry, in one batch
  servicos.js, chamado.js, prestadoras.js, conferencia.js, unidades.js    Services
  equipamentos.js, equipamento.js, contagem.js                            Equipment
  almox*.js           Supplies: panel, item page, movements and the balance math
  demo-*.js           demo people and the daily rebuild
functions/            triggers, scheduled jobs and the demo seed
vendor/               jsPDF, ExcelJS and jsQR, copied unchanged from npm, with their licenses;
                      sdk/, the Firebase SDK built from the npm package (npm run gerar)
scripts/              emulator seed, CSS (gerar-css), SDK (gerar-sdk), service worker list and CSP (gerar-sw),
                      static sign-in (gerar-entrada), performance (medir-desempenho) and Lighthouse
tests/                rules (emulator), unit, interface text, design system, installable app, Functions notices,
                      end-to-end, supplies and phone (390 and 360 px, axe-core, production CSP, offline)
docs/                 architecture, decisions, order flow, glossary, permissions, design system
                      and the modules (services, equipment, supplies), in Portuguese
```

## License

MIT. See [`LICENSE`](LICENSE). To report a security problem, see [`SECURITY.md`](SECURITY.md).

---

**AFN SYSTEMS** · by Alyssom Fernandes
