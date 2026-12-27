import { useMemo, useState } from 'react'
import { anoLetivo, emailInstitucional, emailValido, turmaOrigemId } from '../utils'
import { lerListaDoPdf } from '../rosterPdf'

export default function Turmas({ data, ui, patchUi, actions, alunosDaTurma, meusDados }) {
  const turma = ui.turmaId ? data.turmas.find((t) => t.id === ui.turmaId) : null
  if (turma) return <TurmaDetail data={data} ui={ui} patchUi={patchUi} actions={actions} turma={turma} alunosDaTurma={alunosDaTurma} />
  return <ListaTurmas data={data} patchUi={patchUi} actions={actions} alunosDaTurma={alunosDaTurma} meusDados={meusDados} />
}

function ListaTurmas({ data, patchUi, actions, alunosDaTurma, meusDados }) {
  const [mostrarForm, setMostrarForm] = useState(false)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Cadastro de Turma</h1>
          <div className="sub">Crie turmas e gerencie os alunos de cada uma</div>
        </div>
        <button className="btn btn-primary" onClick={() => setMostrarForm((v) => !v)}>
          + Nova turma
        </button>
      </div>

      {mostrarForm && (
        <NovaTurma
          data={data}
          actions={actions}
          meusDados={meusDados}
          onCancelar={() => setMostrarForm(false)}
          onSalvar={(dados, alunos) => {
            actions.criarTurma(dados, alunos)
            setMostrarForm(false)
          }}
        />
      )}

      {data.turmas.length === 0 ? (
        <div className="card empty">
          <div className="ic">▤</div>
          <h3>Nenhuma turma cadastrada</h3>
          <p>Clique em "Nova turma" para começar.</p>
        </div>
      ) : (
        <div className="grid cols-3">
          {data.turmas.map((t) => (
            <div key={t.id} className="card" style={{ cursor: 'pointer' }} onClick={() => patchUi({ turmaId: t.id })}>
              <h3 style={{ fontSize: 17 }}>{t.nome}</h3>
              <div style={{ color: 'var(--text-secondary)', fontSize: 13.5, margin: '4px 0 10px' }}>
                {t.disciplina} · {t.ano}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{(alunosDaTurma[t.id] || []).length} aluno(s)</div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

// Turma nova: o PDF traz a turma, a disciplina e os alunos; o professor vem de "Meus dados"
// e o ano, do Calendário Letivo.
function NovaTurma({ data, actions, meusDados, onSalvar, onCancelar }) {
  const [etapa, setEtapa] = useState('escolher')
  const [nome, setNome] = useState('')
  const [disciplina, setDisciplina] = useState('')
  const [rows, setRows] = useState([])
  const [faltou, setFaltou] = useState([])
  const professor = (meusDados && meusDados.nomeCompleto) || ''
  const emailProfessor = (meusDados && meusDados.emailInstitucional) || ''
  const ano = anoLetivo(data.calendario)

  async function onArquivo(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setEtapa('lendo')
    try {
      const { turma, alunos } = await lerListaDoPdf(file)
      setNome(turma.nome)
      setDisciplina(turma.disciplina)
      setRows(alunos)
      setFaltou([!turma.nome && 'o nome da turma', !turma.disciplina && 'a disciplina', !alunos.length && 'os alunos'].filter(Boolean))
      setEtapa('conferir')
    } catch (err) {
      console.error(err)
      actions.notify('Não foi possível ler o PDF. Preencha a turma à mão.')
      setEtapa('conferir')
    }
  }

  function salvar() {
    if (!nome.trim()) return actions.notify('Informe o nome da turma.')
    if (!disciplina.trim()) return actions.notify('Informe a disciplina.')
    const igual = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase()
    const repetida = data.turmas.some((t) => igual(t.nome, nome) && igual(t.disciplina, disciplina) && igual(t.ano, ano) && igual(t.professor, professor))
    if (repetida && !window.confirm(`A turma ${nome.trim()} de ${disciplina.trim()} já está cadastrada em ${ano}. Cadastrar outra?`)) return
    onSalvar({ nome: nome.trim(), disciplina: disciplina.trim(), professor, emailProfessor, ano }, rows)
  }

  if (etapa !== 'conferir') {
    return (
      <div className="card">
        <h3 style={{ marginBottom: 6 }}>Nova turma</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginBottom: 14 }}>
          Escolha a lista de alunos em PDF, do Professor On-line. A plataforma preenche a turma, a disciplina e os alunos.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <label className="btn btn-primary" style={{ margin: 0 }}>
            {etapa === 'lendo' ? 'Lendo…' : '⭱ Escolher lista (PDF)'}
            <input id="nova-pdf" type="file" accept="application/pdf" style={{ display: 'none' }} onChange={onArquivo} disabled={etapa === 'lendo'} />
          </label>
          <button className="btn btn-ghost" onClick={() => setEtapa('conferir')}>
            Preencher sem PDF
          </button>
          <button className="btn btn-ghost" onClick={onCancelar}>
            Cancelar
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <h3 style={{ marginBottom: 14 }}>Confira a turma</h3>
      {faltou.length > 0 && (
        <p role="alert" style={{ color: 'var(--insuficiente)', fontSize: 13.5, marginBottom: 12 }}>
          O PDF não trouxe {faltou.join(faltou.length > 2 ? ', ' : ' nem ')}. Complete antes de salvar.
        </p>
      )}
      <div className="row">
        <div className="field">
          <label htmlFor="nt-nome">Nome da turma</label>
          <input id="nt-nome" type="text" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: 3º ADM T1" />
        </div>
        <div className="field">
          <label htmlFor="nt-disc">Disciplina</label>
          <input id="nt-disc" type="text" value={disciplina} onChange={(e) => setDisciplina(e.target.value)} placeholder="Ex.: Gestão de Pessoas" />
        </div>
      </div>
      <div id="nt-auto" className="nt-auto">
        <span><b>Professor(a)</b>{professor || '—'}</span>
        <span><b>E-mail institucional</b>{emailProfessor || '—'}</span>
        <span><b>Ano letivo</b>{ano}</span>
      </div>
      {rows.length > 0 && <TabelaAlunos rows={rows} setRows={setRows} />}
      <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
        <button className="btn btn-primary" onClick={salvar}>
          {rows.length ? `Salvar turma com ${rows.length} aluno(s)` : 'Salvar turma'}
        </button>
        <button className="btn btn-ghost" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
    </div>
  )
}

// Só para editar uma turma que já existe.
function FormTurma({ turma, actions, onSalvar, onCancelar }) {
  const [nome, setNome] = useState(turma.nome)
  const [disciplina, setDisciplina] = useState(turma.disciplina !== '—' ? turma.disciplina : '')
  const [professor, setProfessor] = useState(turma.professor || '')
  const [emailProfessor, setEmailProfessor] = useState(turma.emailProfessor || '')
  const [ano, setAno] = useState(String(turma.ano))

  function salvar() {
    if (!nome.trim()) {
      actions.notify('Informe o nome da turma.')
      return
    }
    if (!/^\d{4}$/.test(ano.trim())) {
      actions.notify('Informe o ano letivo com quatro números.')
      return
    }
    const email = emailProfessor.trim()
    if (email && !emailValido(email)) {
      actions.notify('Confira o e-mail institucional do professor.')
      return
    }
    onSalvar({ nome: nome.trim(), disciplina: disciplina.trim(), professor: professor.trim(), emailProfessor: email, ano: ano.trim() })
  }

  return (
    <div className="card">
      <h3 style={{ marginBottom: 14 }}>Editar turma</h3>
      <div className="row">
        <div className="field">
          <label>Nome da turma</label>
          <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: 3º ADM T1" />
        </div>
        <div className="field">
          <label>Disciplina</label>
          <input type="text" value={disciplina} onChange={(e) => setDisciplina(e.target.value)} placeholder="Ex.: Gestão de Pessoas" />
        </div>
      </div>
      <div className="row">
        <div className="field">
          <label>Professor(a)</label>
          <input type="text" value={professor} onChange={(e) => setProfessor(e.target.value)} placeholder="Nome do(a) professor(a)" />
        </div>
        <div className="field">
          <label>Ano letivo</label>
          <input type="text" value={ano} onChange={(e) => setAno(e.target.value)} />
        </div>
      </div>
      <div className="field">
        <label>E-mail institucional do(a) professor(a)</label>
        <input type="email" value={emailProfessor} onChange={(e) => setEmailProfessor(e.target.value)} placeholder={emailInstitucional({ professor }) || 'Sai na folha, para o pedido de revisão da nota'} />
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <button className="btn btn-primary" onClick={salvar}>
          Salvar alterações
        </button>
        <button className="btn btn-ghost" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
    </div>
  )
}

function TurmaDetail({ data, ui, patchUi, actions, turma, alunosDaTurma }) {
  const alunos = alunosDaTurma[turma.id] || []
  const outrasTurmas = data.turmas.filter((t) => t.id !== turma.id)
  const [editando, setEditando] = useState(false)
  const [mostrarAddAluno, setMostrarAddAluno] = useState(false)
  const [nomeAluno, setNomeAluno] = useState('')
  const [matAluno, setMatAluno] = useState('')
  const [busca, setBusca] = useState('')
  const [importRows, setImportRows] = useState(null)
  const [lendoPdf, setLendoPdf] = useState(false)

  const alunosFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase()
    if (!q) return alunos
    return alunos.filter((a) => a.nome.toLowerCase().includes(q))
  }, [alunos, busca])

  async function onArquivoPdf(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setLendoPdf(true)
    actions.notify('Lendo arquivo PDF…')
    try {
      const { alunos: rows } = await lerListaDoPdf(file)
      if (rows.length === 0) {
        actions.notify('Não foi possível identificar alunos no PDF. Adicione manualmente.')
      } else {
        setImportRows(rows)
      }
    } catch (err) {
      console.error(err)
      actions.notify('Erro ao ler o PDF. Verifique o arquivo e tente novamente.')
    } finally {
      setLendoPdf(false)
    }
  }

  if (importRows) {
    return (
      <ImportPreview
        turma={turma}
        rows={importRows}
        setRows={setImportRows}
        onCancelar={() => setImportRows(null)}
        onConfirmar={() => {
          actions.importarAlunos(importRows, turma.id)
          setImportRows(null)
        }}
      />
    )
  }

  return (
    <>
      <div className="page-head">
        <div>
          <button className="btn btn-ghost btn-sm" style={{ marginBottom: 10 }} onClick={() => patchUi({ turmaId: null })}>
            ← Todas as turmas
          </button>
          <h1>{turma.nome}</h1>
          <div className="sub">
            {turma.disciplina} · Prof. {turma.professor || '—'} · {turma.ano}
            {emailInstitucional(turma) && ` · ${emailInstitucional(turma)}`}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => setEditando((v) => !v)}>
            Editar turma
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => {
              if (window.confirm('Excluir esta turma e todos os seus alunos?')) actions.excluirTurma(turma.id)
            }}
          >
            Excluir turma
          </button>
        </div>
      </div>

      {editando && (
        <FormTurma
          turma={turma}
          actions={actions}
          onCancelar={() => setEditando(false)}
          onSalvar={(dados) => {
            actions.editarTurma(turma.id, dados)
            setEditando(false)
          }}
        />
      )}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <h3>Alunos ({alunos.length})</h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setMostrarAddAluno((v) => !v)}>
              + Adicionar aluno
            </button>
            <label className="btn btn-accent btn-sm" style={{ margin: 0 }}>
              {lendoPdf ? 'Lendo…' : '⭱ Importar lista (PDF)'}
              <input type="file" accept="application/pdf" style={{ display: 'none' }} onChange={onArquivoPdf} disabled={lendoPdf} />
            </label>
          </div>
        </div>

        {mostrarAddAluno && (
          <div className="row" style={{ marginBottom: 16 }}>
            <div className="field">
              <label>Nome do aluno</label>
              <input type="text" value={nomeAluno} onChange={(e) => setNomeAluno(e.target.value)} />
            </div>
            <div className="field">
              <label>Matrícula</label>
              <input type="text" value={matAluno} onChange={(e) => setMatAluno(e.target.value)} />
            </div>
            <div className="field" style={{ flex: 0, display: 'flex', alignItems: 'flex-end' }}>
              <button
                className="btn btn-primary"
                onClick={() => {
                  if (!nomeAluno.trim()) {
                    actions.notify('Informe o nome do aluno.')
                    return
                  }
                  actions.adicionarAluno(nomeAluno.trim(), matAluno.trim(), turma.id)
                  setNomeAluno('')
                  setMatAluno('')
                }}
              >
                Adicionar
              </button>
            </div>
          </div>
        )}

        {alunos.length === 0 ? (
          <div className="empty">
            <div className="ic">✎</div>
            <h3>Nenhum aluno nesta turma</h3>
            <p>Adicione manualmente ou importe uma lista em PDF.</p>
          </div>
        ) : (
          <>
            {alunos.length > 6 && (
              <div className="toolbar">
                <div className="field">
                  <input type="text" placeholder="Buscar aluno por nome…" value={busca} onChange={(e) => setBusca(e.target.value)} />
                </div>
              </div>
            )}
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Matrícula</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {alunosFiltrados.map((a) => (
                    <tr key={a.id}>
                      <td>
                        {a.nome}
                        {a.semFolha && (
                          <>
                            <br />
                            <span className="badge neutro" style={{ marginTop: 4 }}>Fora da RAAC: a folha não é impressa</span>
                          </>
                        )}
                        {turmaOrigemId(a) !== a.turmaId && (
                          <>
                            <br />
                            <span className="badge neutro" style={{ marginTop: 4 }}>
                              Veio de {data.turmas.find((t) => t.id === turmaOrigemId(a))?.nome || '—'}
                            </span>
                          </>
                        )}
                      </td>
                      <td>{a.matricula || '—'}</td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {outrasTurmas.length > 0 && (
                          <select
                            defaultValue=""
                            style={{ width: 'auto', display: 'inline-block', padding: '5px 8px', fontSize: 12.5, marginRight: 6 }}
                            onChange={(e) => {
                              if (!e.target.value) return
                              const destino = data.turmas.find((t) => t.id === e.target.value)
                              if (window.confirm(`Mover ${a.nome} para a turma "${destino.nome}"?`)) {
                                actions.moverAluno(a.id, e.target.value)
                              }
                              e.target.value = ''
                            }}
                          >
                            <option value="">Mover para…</option>
                            {outrasTurmas.map((ot) => (
                              <option key={ot.id} value={ot.id}>
                                {ot.nome}
                              </option>
                            ))}
                          </select>
                        )}
                        <button
                          className="btn btn-sm btn-ghost"
                          style={{ marginRight: 6 }}
                          title="Use só quando o plano individual do aluno (PEI) prever outra avaliação. O aluno com segundo professor participa da RAAC."
                          onClick={() => actions.marcarSemFolha(a.id, !a.semFolha)}
                        >
                          {a.semFolha ? 'Incluir na RAAC' : 'Tirar da RAAC'}
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => {
                            if (window.confirm('Excluir este aluno da turma?')) actions.excluirAluno(a.id)
                          }}
                        >
                          Excluir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </>
  )
}

function ImportPreview({ turma, rows, setRows, onCancelar, onConfirmar }) {
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Importar lista de alunos</h1>
          <div className="sub">Confira e ajuste antes de confirmar — turma: {turma.nome}</div>
        </div>
      </div>
      <div className="card">
        <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginBottom: 14 }}>
          {rows.length} registro(s) encontrado(s) no arquivo. Corrija nome/matrícula se necessário e remova linhas indevidas antes de confirmar.
        </p>
        <TabelaAlunos rows={rows} setRows={setRows} />
        <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
          <button className="btn btn-primary" onClick={onConfirmar}>
            Confirmar importação ({rows.length})
          </button>
          <button className="btn btn-ghost" onClick={onCancelar}>
            Cancelar
          </button>
        </div>
      </div>
    </>
  )
}

function TabelaAlunos({ rows, setRows }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Nome</th>
            <th>Matrícula</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>
                <input
                  type="text"
                  value={r.nome}
                  onChange={(e) => setRows(rows.map((row, idx) => (idx === i ? { ...row, nome: e.target.value } : row)))}
                />
              </td>
              <td>
                <input
                  type="text"
                  style={{ width: 140 }}
                  value={r.matricula}
                  onChange={(e) => setRows(rows.map((row, idx) => (idx === i ? { ...row, matricula: e.target.value } : row)))}
                />
              </td>
              <td>
                <button className="btn btn-sm btn-danger" onClick={() => setRows(rows.filter((_, idx) => idx !== i))}>
                  Remover
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
