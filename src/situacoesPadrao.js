// Tabela oficial de critérios e descontos (anexo do CEDUP Hermann Hering).
// Usada como valor de fábrica — o professor pode editar em "Critérios & Config."
// dentro do próprio sistema; isto aqui é só o ponto de partida.

export const CRITERIOS = [
  { key: 'responsabilidade', label: 'Responsabilidade' },
  { key: 'assiduidade', label: 'Assiduidade' },
  { key: 'atitude', label: 'Atitude' },
  { key: 'comprometimento', label: 'Comprometimento' },
]

export const SITUACOES_PADRAO = [
  { codigo: '1.1', criterio: 'responsabilidade', label: 'Falta de material', desconto: 1.0, reincidenciaDe: null },
  { codigo: '1.2', criterio: 'responsabilidade', label: 'Atividade sem nota não entregue', desconto: 2.0, reincidenciaDe: null },
  { codigo: '2.1', criterio: 'assiduidade', label: 'Chegada tardia', desconto: 1.0, reincidenciaDe: null },
  { codigo: '2.2', criterio: 'assiduidade', label: 'Saída da sala sem autorização', desconto: 1.0, reincidenciaDe: null },
  { codigo: '3.1', criterio: 'atitude', label: 'Comportamento inadequado/indisciplina', desconto: 2.0, reincidenciaDe: null },
  { codigo: '3.2', criterio: 'atitude', label: 'Falta de uso de uniforme', desconto: 1.0, reincidenciaDe: null },
  { codigo: '3.3', criterio: 'atitude', label: 'Fora do espelho de classe', desconto: 1.0, reincidenciaDe: null },
  { codigo: '4.1', criterio: 'comprometimento', label: 'Uso de celular em sala (primeira vez)', desconto: 1.0, reincidenciaDe: null },
  { codigo: '4.2', criterio: 'comprometimento', label: 'Uso de celular (cada reincidência)', desconto: 2.0, reincidenciaDe: '4.1' },
  { codigo: '4.3', criterio: 'comprometimento', label: 'Recusa em realizar atividade em aula', desconto: 1.0, reincidenciaDe: null },
]

// Nome curto de cada situação padrão, para a tabela caber na folha.
export const SITUACOES_CURTAS = {
  'Falta de material': 'Falta de material',
  'Atividade sem nota não entregue': 'Atividade* não entregue',
  'Chegada tardia': 'Chegada tardia',
  'Saída da sala sem autorização': 'Saída sem autorização',
  'Comportamento inadequado/indisciplina': 'Indisciplina',
  'Falta de uso de uniforme': 'Falta de uniforme',
  'Fora do espelho de classe': 'Fora do espelho',
  'Uso de celular em sala (primeira vez)': 'Celular, primeira vez',
  'Uso de celular (cada reincidência)': 'Celular, reincidência',
  'Recusa em realizar atividade em aula': 'Recusa de atividade',
}

// Plano de Melhoria: o professor marca o que o aluno tem que melhorar. Cada compromisso vale 1,0.
export const COMPROMISSOS = [
  { criterio: 'Responsabilidade', itens: ['Manter o seu material em dia e organizado.', 'Apresentar o caderno organizado e em dia, quando solicitado.', 'Regularizar as atividades pendentes.'] },
  { criterio: 'Assiduidade', itens: ['Cumprir o horário de chegada e de saída.', 'Recuperar os conteúdos atrasados.'] },
  { criterio: 'Atitude', itens: ['Respeitar os colegas, o professor e as regras da sala.', 'Usar o uniforme e ocupar o seu lugar no espelho de classe.'] },
  { criterio: 'Comprometimento', itens: ['Manter o celular guardado durante a aula.', 'Participar da aula com atenção e interesse.', 'Concluir em aula as atividades propostas.'] },
  { criterio: 'Outro', itens: ['________________________________________'] },
]

export const PERIODOS = ['1º Trimestre', '2º Trimestre', '3º Trimestre']

