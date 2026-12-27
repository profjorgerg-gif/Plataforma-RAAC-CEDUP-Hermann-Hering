import { CRITERIOS } from './situacoesPadrao'
import { CALENDARIO_PADRAO, DIAS_SEM_AULA } from './calendarioPadrao'

export function uid(prefix) {
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

export function todayISO() {
  // data local (e não UTC, que à noite já seria o dia seguinte)
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// E-mail institucional para o pedido de revisão: o da turma ou, sem ele, o do professor responsável.
export function emailInstitucional(turma) {
  if (turma.emailProfessor) return turma.emailProfessor
  return /^jorge\b.*\bcardoso$/i.test((turma.professor || '').trim()) ? '623251@profe.sed.sc.gov.br' : ''
}
export function fmtData(iso) {
  // "2027-05-10" é uma data sem hora: formatar direto evita voltar um dia pelo fuso
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '')
  if (m) return `${m[3]}/${m[2]}/${m[1]}`
  try {
    return new Date(iso).toLocaleDateString('pt-BR')
  } catch {
    return iso
  }
}

export function somarDias(iso, dias) {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10)
}
const diaDaSemana = (iso) => new Date(iso + 'T00:00:00Z').getUTCDay()

// ---------- calendário letivo ----------
export function calendarioDoAno(data, ano) {
  return (data.calendario || {})[ano] || CALENDARIO_PADRAO[ano] || {}
}
export function datasDoTrimestre(data, periodo, ano) {
  return calendarioDoAno(data, ano)[periodo] || {}
}
// Ano letivo em curso ou, se já terminou, o próximo que estiver no calendário.
export function anoLetivo(calendario) {
  const todos = { ...CALENDARIO_PADRAO, ...(calendario || {}) }
  const hoje = todayISO()
  const fim = (ano) => Object.values(todos[ano] || {}).map((t) => t.fim || '').sort().pop() || ''
  const abertos = Object.keys(todos).filter((ano) => /^\d{4}$/.test(ano) && fim(ano) >= hoje).sort()
  return abertos[0] || hoje.slice(0, 4)
}
export const emailValido = (e) => /^\S+@\S+\.\S+$/.test(e)
export function motivoSemAula(iso) {
  if ([0, 6].includes(diaDaSemana(iso))) return 'fim de semana'
  const d = DIAS_SEM_AULA.find(([a, b]) => iso >= a && iso <= b)
  return d ? d[2] : ''
}
function diaDeAula(iso, passo) {
  let dia = iso
  while (motivoSemAula(dia)) dia = somarDias(dia, passo)
  return dia
}
export function somarDiasUteis(iso, dias) {
  let dia = iso
  for (let i = 0; i < dias; i++) dia = diaDeAula(somarDias(dia, 1), 1)
  return dia
}
// 25 dias antes do prazo das notas (ou do fim do trimestre, sem prazo definido);
// se não houver aula nesse dia, volta para o dia de aula anterior.
export function sugerirFechamento({ notas, fim }) {
  const limite = notas || fim
  return limite ? diaDeAula(somarDias(limite, -25), -1) : ''
}
// Fechamento da 1ª nota -> entrega na aula seguinte (uma semana) -> duas semanas
// de recuperação -> entrega da 2ª nota, na aula do último dia ou na próxima.
export function datasDasEtapas(fechamento) {
  if (!fechamento) return null
  const entrega1 = diaDeAula(somarDias(fechamento, 7), 1)
  const semana2 = somarDias(entrega1, 14)
  return { entrega1, semana1: somarDias(entrega1, 7), semana2, entrega2: diaDeAula(semana2, 1) }
}
export function avisosDoTrimestre({ inicio, fim, notas, fechamento }) {
  const avisos = []
  const limite = notas || fim
  if (inicio && fim && fim <= inicio) avisos.push('O fim do trimestre está antes do início.')
  if (inicio && fechamento && fechamento <= inicio) avisos.push('O fechamento está antes do início do trimestre.')
  if (fechamento && motivoSemAula(fechamento)) avisos.push(`O fechamento cai em dia sem aula: ${motivoSemAula(fechamento)}.`)
  // entrega da 2ª nota + 2 dias úteis de revisão precisam caber antes do limite
  if (limite && fechamento && limite < somarDiasUteis(datasDasEtapas(fechamento).entrega2, 2))
    avisos.push(`O fechamento está muito perto ${notas ? 'do prazo das notas' : 'do fim do trimestre'}: não sobram os 2 dias úteis de revisão depois da 2ª nota.`)
  return avisos
}

export function criterioLabel(key) {
  const c = CRITERIOS.find((x) => x.key === key)
  return c ? c.label : key
}

export function criarAluno(nome, matricula, turmaId) {
  return {
    id: uid('aluno'),
    nome,
    matricula,
    turmaId,
    turmaOrigemId: turmaId,
    historicoTurmas: [{ turmaId, data: new Date().toISOString() }],
  }
}

export function turmaOrigemId(aluno) {
  return (
    aluno.turmaOrigemId ||
    (aluno.historicoTurmas && aluno.historicoTurmas[0] && aluno.historicoTurmas[0].turmaId) ||
    aluno.turmaId
  )
}

// Data e hora locais para nomes de arquivo: 2027-12-20_09h05
export function carimbo() {
  const d = new Date()
  return `${todayISO()}_${String(d.getHours()).padStart(2, '0')}h${String(d.getMinutes()).padStart(2, '0')}`
}

// O que o encerramento de um ano apaga: as turmas daquele ano com seus alunos,
// registros e observações, mais sobras de turmas que já não existem.
// "dono" limita às turmas de um professor; null inclui as de todos.
export function dadosDoAno(data, ano, dono) {
  const meu = (x) => !dono || x.professorUid === dono
  const turmas = data.turmas.filter((t) => meu(t) && String(t.ano) === String(ano))
  const doAno = new Set(turmas.map((t) => t.id))
  const existentes = new Set(data.turmas.map((t) => t.id))
  const sai = (x) => doAno.has(x.turmaId) || (meu(x) && !existentes.has(x.turmaId))
  return {
    registros: data.registros.filter(sai),
    observacoesPeriodo: data.observacoesPeriodo.filter(sai),
    alunos: data.alunos.filter(sai),
    turmas,
  }
}

export function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  triggerDownload(blob, filename)
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
