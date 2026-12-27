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
