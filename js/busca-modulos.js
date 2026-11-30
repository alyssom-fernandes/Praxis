// A busca (Ctrl+K e a lupa do celular) nos módulos (30/11/2026): os comandos de
// Serviços, Equipamentos e Unidades e a procura por chamados e aparelhos. Os
// pedidos e os comandos de Compras continuam em js/ui.js, que carrega este
// módulo só quando a busca abre.
//
// Chamados e aparelhos vêm numa leitura de cada lista, uma vez por pessoa e
// por visita, quando a busca abre pela primeira vez.
import { getDocs } from './firebase.js'
import { t } from './constants.js'
import { sessao, navegar } from './estado.js'
import { normalizarTexto } from './utils.js'
import { icone } from './icones.js'
import { papelServicos, papelEquip, cuidaDasUnidades, adminDaPrestadora } from './modulos.js'
import { consultaChamados, consultaEquipamentos } from './modulos-dados.js'

const _numero = n => `CH-${String(n).padStart(4, '0')}`
const _listas = { de: null, chamados: [], aparelhos: [], carregando: null }

export function carregarParaBusca() {
  const u = sessao.usuario
  if (!u) return Promise.resolve()
  if (_listas.de === u.id) return _listas.carregando || Promise.resolve()
  _listas.de = u.id
  _listas.chamados = []
  _listas.aparelhos = []
  const ler = (tem, consulta, campo) => !tem ? null
    : getDocs(consulta()).then(s => { _listas[campo] = s.docs.map(d => ({ id: d.id, ...d.data() })) }).catch(() => {})
  _listas.carregando = Promise.all([
    ler(!!papelServicos(u), consultaChamados, 'chamados'),
    ler(!!papelEquip(u), consultaEquipamentos, 'aparelhos'),
  ]).finally(() => { _listas.carregando = null })
  return _listas.carregando
}

// Cada palavra do que se digitou precisa aparecer em algum campo
const _casa = (q, campos) => {
  const alvo = normalizarTexto(campos.filter(Boolean).join(' '))
  return normalizarTexto(q).split(/\s+/).filter(Boolean).every(p => alvo.includes(p))
}

// Os grupos que a busca mostra abaixo dos pedidos: { rotulo, itens: [{ tela,
// id, num, label, meta, icon }] }
export function procurarNosModulos(q) {
  if (!q) return []
  const chamados = _listas.chamados
    .filter(c => _casa(q, [c.titulo, c.unidadeNome, c.fornecedorNome, c.equipamentoRotulo, c.numero ? _numero(c.numero) : '', c.tecnicoNome]))
    .slice(0, 5)
    .map(c => ({ tela: 'chamado', id: c.id, num: c.numero ? _numero(c.numero) : t('svVisita'), label: c.titulo || '', meta: t(`svSt_${c.status}`), icon: icone('servicos', 15) }))
  const aparelhos = _listas.aparelhos
    .filter(e => _casa(q, [e.etiqueta, e.descricao, e.marca, e.modelo, e.serie, e.setor, e.unidadeNome]))
    .slice(0, 5)
    .map(e => ({ tela: 'equipamento', id: e.id, num: e.etiqueta || '', label: e.descricao || '', meta: t(`eqSt_${e.status}`), icon: icone('equipamentos', 15) }))
  return [
    chamados.length && { rotulo: t('palChamados'), itens: chamados },
    aparelhos.length && { rotulo: t('palAparelhos'), itens: aparelhos },
  ].filter(Boolean)
}

// Os comandos de cada módulo que a pessoa tem (a tela em que ela está fica de fora)
export function acoesDosModulos(tela) {
  const u = sessao.usuario
  if (!u) return []
  const ps = papelServicos(u), pe = papelEquip(u)
  const ir = (id, destino, rotulo, termos, ico, params = {}) => tela !== destino || Object.keys(params).length
    ? { id, label: rotulo, termos, icon: icone(ico, 15), fn: () => navegar(destino, params) } : null
  return [
    ps && ['solicitante', 'financeiro', 'gestor'].includes(ps) && ir('novo-chamado', 'servicos', t('svNovoChamado'), 'abrir chamado manutencao servico conserto', 'novo', { novo: 'chamado' }),
    ps && ir('ir-servicos', 'servicos', t('palIrPara', { destino: ps === 'prestador' ? t('svChamadosDaPrestadora') : t('modServicos') }), 'servicos chamados manutencao', 'servicos'),
    ['gestor', 'financeiro'].includes(ps) && ir('ir-conferencia', 'conferencia', t('palIrPara', { destino: t('navConferencia') }), 'conferencia fatura prestadora', 'conferencia'),
    (ps === 'gestor' || adminDaPrestadora(u)) && ir('ir-prestadoras', 'prestadoras', t('palIrPara', { destino: adminDaPrestadora(u) ? t('svTecnicos') : t('svPrestadoras') }), 'prestadoras tecnicos', 'prestadoras'),
    pe && ['responsavel', 'gestor'].includes(pe) && ir('novo-equipamento', 'equipamentos', t('eqNovo'), 'cadastrar aparelho equipamento', 'novo', { novo: 'equipamento' }),
    pe && ir('ir-equipamentos', 'equipamentos', t('palIrPara', { destino: t('modEquipamentos') }), 'equipamentos inventario aparelhos', 'equipamentos'),
    pe && ['responsavel', 'gestor'].includes(pe) && ir('ir-contagem', 'contagem', t('palIrPara', { destino: t('eqContagem') }), 'contagem inventario conferir', 'contagem'),
    cuidaDasUnidades(u) && ir('ir-unidades', 'unidades', t('palIrPara', { destino: t('unUnidades') }), 'unidades lojas filiais placa qr', 'unidades'),
  ].filter(Boolean)
}
