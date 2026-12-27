import { CRITERIOS } from './situacoesPadrao'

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
export function datasDoTrimestre(data, periodo, ano) {
  return ((data.calendario || {})[ano] || {})[periodo] || {}
}
// 18 dias antes do prazo das notas; se cair no fim de semana, volta para a sexta-feira.
export function sugerirFechamento(prazoNotas) {
  if (!prazoNotas) return ''
  const dia = somarDias(prazoNotas, -18)
  return somarDias(dia, { 6: -1, 0: -2 }[diaDaSemana(dia)] || 0)
}
export function datasDaRecuperacao(fechamento) {
  if (!fechamento) return null
  const entrega = somarDias(fechamento, 15)
  return { semana1: somarDias(fechamento, 7), semana2: somarDias(fechamento, 14), entrega: somarDias(entrega, { 6: 2, 0: 1 }[diaDaSemana(entrega)] || 0) }
}
export function avisosDoTrimestre({ inicio, fim, notas, fechamento }) {
  const avisos = []
  if (inicio && fim && fim <= inicio) avisos.push('O fim do trimestre está antes do início.')
  if (inicio && fechamento && fechamento <= inicio) avisos.push('O fechamento está antes do início do trimestre.')
  // entrega da folha + 48 horas de revisão precisam caber antes do prazo
  if (notas && fechamento && notas < somarDias(datasDaRecuperacao(fechamento).entrega, 2))
    avisos.push('O fechamento está muito perto do prazo das notas: não sobram as 48 horas de revisão depois da entrega.')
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
