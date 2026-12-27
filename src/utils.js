import { CRITERIOS, ANO_REGRAS_NOVAS, LIMITE_POR_CRITERIO } from './situacoesPadrao'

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

export function situacaoByCodigo(situacoes, cod) {
  return situacoes.find((s) => s.codigo === cod)
}

const normal = (t) => (t || '').trim().toLowerCase()
const arred = (n) => Math.round(n * 10) / 10

export function regrasNovas(ano) {
  return Number(ano) >= ANO_REGRAS_NOVAS
}

// Turmas cujos registros valem para a nota: a própria e, a partir de 2027, as
// da mesma disciplina, para que os descontos acompanhem o aluno que trocou de turma.
function turmasEquivalentes(data, turmaId, ano) {
  const turma = data.turmas.find((t) => t.id === turmaId)
  if (!turma || !regrasNovas(ano)) return new Set([turmaId])
  return new Set(data.turmas.filter((t) => normal(t.disciplina) === normal(turma.disciplina)).map((t) => t.id))
}

export function registrosDoPeriodo(data, alunoId, turmaId, periodo, ano) {
  const ids = turmasEquivalentes(data, turmaId, ano)
  return data.registros
    .filter((r) => r.alunoId === alunoId && ids.has(r.turmaId) && r.periodo === periodo && r.ano === ano)
    .sort((a, b) => new Date(b.data) - new Date(a.data))
}

export function chaveFechamento(periodo, ano) {
  return `${ano}|${periodo}`
}
export function dataFechamento(data, turmaId, periodo, ano) {
  const turma = data.turmas.find((t) => t.id === turmaId)
  return (turma && turma.fechamentos && turma.fechamentos[chaveFechamento(periodo, ano)]) || ''
}
export function somarDias(iso, dias) {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10)
}

export function observacaoDoPeriodo(data, alunoId, turmaId, periodo, ano) {
  const doPeriodo = data.observacoesPeriodo.filter((o) => o.alunoId === alunoId && o.periodo === periodo && o.ano === ano)
  return doPeriodo.find((o) => o.turmaId === turmaId)
}
function planoDoPeriodo(data, alunoId, turmaId, periodo, ano) {
  const daTurma = observacaoDoPeriodo(data, alunoId, turmaId, periodo, ano)
  if (daTurma && daTurma.planoPontos) return daTurma.planoPontos
  const ids = turmasEquivalentes(data, turmaId, ano)
  const outra = data.observacoesPeriodo.find(
    (o) => o.alunoId === alunoId && ids.has(o.turmaId) && o.periodo === periodo && o.ano === ano && o.planoPontos
  )
  return outra ? outra.planoPontos : null
}

export function pontosDaSemana(qtd) {
  return qtd === 0 ? 2.5 : qtd === 1 ? 1.5 : 0
}

// Último dia da recuperação do trimestre ('' enquanto não houver fechamento).
export function fimDaRecuperacao(data, turmaId, periodo, ano) {
  const fechamento = regrasNovas(ano) ? dataFechamento(data, turmaId, periodo, ano) : ''
  return fechamento ? somarDias(fechamento, 14) : ''
}

// Cálculo completo do trimestre.
// - Nota RAAC: parte de 10 e desconta os registros até a data de fechamento
//   (com limite por critério a partir de 2027).
// - Recuperação: plano escrito (até 5) + duas semanas após o fechamento (até 5).
// - Registros feitos depois dessas duas semanas não mudam a nota.
// - Nota final: a maior entre as duas.
export function resultadoPeriodo(data, alunoId, turmaId, periodo, ano) {
  const regs = registrosDoPeriodo(data, alunoId, turmaId, periodo, ano)
  const novas = regrasNovas(ano)
  const fechamento = novas ? dataFechamento(data, turmaId, periodo, ano) : ''
  const antes = fechamento ? regs.filter((r) => r.data.slice(0, 10) <= fechamento) : regs
  const limite = fechamento ? somarDias(fechamento, 14) : ''
  const depois = fechamento ? regs.filter((r) => r.data.slice(0, 10) > fechamento && r.data.slice(0, 10) <= limite) : []
  const foraDoPrazo = fechamento ? regs.filter((r) => r.data.slice(0, 10) > limite) : []

  const porCriterio = {}
  CRITERIOS.forEach((c) => {
    const soma = antes.filter((r) => r.criterio === c.key).reduce((s, r) => s + r.desconto, 0)
    porCriterio[c.key] = arred(novas ? Math.min(LIMITE_POR_CRITERIO, soma) : soma)
  })
  const totalDesconto = arred(Object.values(porCriterio).reduce((s, v) => s + v, 0))
  const notaRaac = Math.max(0, arred(10 - totalDesconto))

  let recuperacao = null
  if (fechamento) {
    const fimSemana1 = somarDias(fechamento, 7)
    const fim = limite
    const semanas = [
      depois.filter((r) => r.data.slice(0, 10) <= fimSemana1).length,
      depois.filter((r) => r.data.slice(0, 10) > fimSemana1).length,
    ]
    const plano = planoDoPeriodo(data, alunoId, turmaId, periodo, ano)
    const parte1 = plano ? arred(plano.reduce((s, v) => s + (Number(v) || 0), 0)) : null
    const parte2 = semanas.reduce((s, n) => s + pontosDaSemana(n), 0)
    const concluida = todayISO() > fim
    recuperacao = { plano, parte1, parte2, semanas, fimSemana1, fim, concluida, nota: parte1 !== null && concluida ? arred(parte1 + parte2) : null }
  }
  const notaRec = recuperacao ? recuperacao.nota : null
  return { regs, antes, depois, foraDoPrazo, fechamento, porCriterio, totalDesconto, notaRaac, recuperacao, notaRec, notaFinal: notaRec === null ? notaRaac : Math.max(notaRaac, notaRec) }
}

// Troca a situação pela de reincidência quando o aluno já tem a primeira no período.
export function ajustarReincidencia(data, sit, alunoId, turmaId, periodo, ano) {
  const reincidencia = data.situacoes.find((s) => s.reincidenciaDe === sit.codigo)
  if (!reincidencia) return sit
  const jaTem = registrosDoPeriodo(data, alunoId, turmaId, periodo, ano).some(
    (r) => r.situacaoCodigo === sit.codigo || r.situacaoCodigo === reincidencia.codigo
  )
  return jaTem ? reincidencia : sit
}

export function badgeClassForDesconto(desconto) {
  return desconto >= 2 ? 'insuficiente' : 'regular'
}

export function notaBadgeClass(nota) {
  if (nota === null || nota === undefined) return 'neutro'
  if (nota >= 9) return 'excelente'
  if (nota >= 6) return 'bom'
  if (nota >= 3) return 'regular'
  return 'insuficiente'
}

export function reincidenciaSugerida(situacoes, regs) {
  const codigosUsados = new Set(regs.map((r) => r.situacaoCodigo))
  return situacoes.find((s) => s.reincidenciaDe && codigosUsados.has(s.reincidenciaDe))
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

export function csvEscape(v) {
  return `"${String(v === undefined || v === null ? '' : v).replace(/"/g, '""')}"`
}

export function downloadCSV(filename, headers, rows) {
  const lines = [headers.map(csvEscape).join(';')].concat(rows.map((r) => r.map(csvEscape).join(';')))
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
  triggerDownload(blob, filename)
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
