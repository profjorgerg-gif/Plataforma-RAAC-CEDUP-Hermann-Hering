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

export const OBSERVACOES_OPCOES = [
  'Evoluiu significativamente neste período.',
  'Necessita melhorar organização e responsabilidade.',
  'Deve aprimorar frequência e pontualidade.',
  'Precisa desenvolver postura adequada em sala.',
  'Demonstrou ótimo engajamento e compromisso.',
]

// Regras do Projeto RAAC 2027. Valem a partir deste ano letivo; as notas de
// anos anteriores continuam calculadas como antes (soma simples dos descontos).
export const ANO_REGRAS_NOVAS = 2027
export const LIMITE_POR_CRITERIO = 4.0
// Parte 1 da recuperação: pontuação máxima de cada pergunta do Plano de Melhoria.
export const PLANO_PERGUNTAS = [
  { titulo: 'O que ocorreu?', texto: 'Descreva suas intercorrências. Se não houve nenhuma, indique um aspecto da sua conduta que pode melhorar.', max: 1, linhas: 2 },
  { titulo: 'O que isso causou?', texto: 'Explique as consequências para você e para a turma.', max: 1, linhas: 2 },
  { titulo: 'O que farei diferente nas próximas duas semanas?', texto: 'Assuma ao menos dois compromissos.', max: 2, linhas: 3 },
  { titulo: 'Como vou me organizar para cumprir?', texto: 'Cite ações, horários, lembretes ou apoio de que precisa.', max: 1, linhas: 2 },
]

export const PERIODOS = ['1º Trimestre', '2º Trimestre', '3º Trimestre']

// Abaixo desse valor, o aluno entra na lista de "atenção" na tela de Avaliação RAAC.
export const NOTA_ALERTA = 6.0
