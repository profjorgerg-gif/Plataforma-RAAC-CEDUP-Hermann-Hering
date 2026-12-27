import { useMemo, useState } from 'react'
import { CRITERIOS, OBSERVACOES_OPCOES, PERIODOS, NOTA_ALERTA, PLANO_PERGUNTAS } from '../situacoesPadrao'
import {
  registrosDoPeriodo,
  resultadoPeriodo,
  ajustarReincidencia,
  regrasNovas,
  chaveFechamento,
  dataFechamento,
  somarDias,
  pontosDaSemana,
  notaBadgeClass,
  badgeClassForDesconto,
  criterioLabel,
  reincidenciaSugerida,
  todayISO,
  fimDaRecuperacao,
  fmtData,
} from '../utils'

export default function Avaliacao({ data, ui, patchUi, actions, alunosDaTurma }) {
  const [busca, setBusca] = useState('')
  const [selecionados, setSelecionados] = useState([])
  const [regModalAlunoId, setRegModalAlunoId] = useState(null)
  const [loteModalAberto, setLoteModalAberto] = useState(false)

  if (data.turmas.length === 0) {
    return (
      <>
        <div className="page-head">
          <div>
            <h1>Avaliação RAAC</h1>
          </div>
        </div>
        <div className="card empty">
          <div className="ic">✎</div>
          <h3>Nenhuma turma cadastrada</h3>
          <p>Cadastre uma turma antes de lançar registros.</p>
        </div>
      </>
    )
  }

  const turmaId = ui.turmaId || data.turmas[0].id
  if (!ui.turmaId) patchUi({ turmaId })
  const turma = data.turmas.find((t) => t.id === turmaId) || data.turmas[0]
  const alunos = alunosDaTurma[turma.id] || []
  const alunosBaixaNota = alunos.filter((a) => resultadoPeriodo(data, a.id, turma.id, ui.periodo, ui.ano).notaFinal < NOTA_ALERTA)

  const alunosFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase()
    if (!q) return alunos
    return alunos.filter((a) => a.nome.toLowerCase().includes(q))
  }, [alunos, busca])

  function toggleSelecionado(id) {
    setSelecionados((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  }
  function selecionarTodos(marcar) {
    setSelecionados(marcar ? alunosFiltrados.map((a) => a.id) : [])
  }

  function mudarContexto(patch) {
    setSelecionados([])
    patchUi(patch)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Avaliação RAAC</h1>
          <div className="sub">Nota parte de 10 · só lance um registro quando houver ocorrência</div>
        </div>
      </div>

      <div className="card">
        <div className="row">
          <div className="field">
            <label>Turma</label>
            <select value={turma.id} onChange={(e) => mudarContexto({ turmaId: e.target.value })}>
              {data.turmas.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Período</label>
            <select value={ui.periodo} onChange={(e) => mudarContexto({ periodo: e.target.value })}>
              {PERIODOS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
          <div className="field" style={{ maxWidth: 110 }}>
            <label>Ano</label>
            <input type="text" value={ui.ano} onChange={(e) => mudarContexto({ ano: e.target.value || ui.ano })} />
          </div>
        </div>
      </div>

      {regrasNovas(ui.ano) && <Fechamento key={turma.id + ui.periodo + ui.ano} data={data} turma={turma} ui={ui} actions={actions} />}

      {alunosBaixaNota.length > 0 && (
        <div className="alert-card">
          <h4>⚠ {alunosBaixaNota.length} aluno(s) com nota abaixo de {NOTA_ALERTA.toFixed(1)} neste período</h4>
          {alunosBaixaNota.map((a) => (
            <span className="chip" key={a.id}>
              {a.nome} — {resultadoPeriodo(data, a.id, turma.id, ui.periodo, ui.ano).notaFinal.toFixed(1)}
            </span>
          ))}
        </div>
      )}

      <div className="card">
        <h3 style={{ marginBottom: 6 }}>
          {turma.nome} · {turma.disciplina}
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 14 }}>
          {ui.periodo} · {ui.ano} · {alunos.length} aluno(s)
        </p>

        {alunos.length === 0 ? (
          <div className="empty">
            <div className="ic">✎</div>
            <h3>Sem alunos nesta turma</h3>
            <p>Vá em Cadastro de Turma para adicionar alunos.</p>
          </div>
        ) : (
          <>
            <div className="toolbar">
              {alunos.length > 6 && (
                <div className="field">
                  <input type="text" placeholder="Buscar aluno por nome…" value={busca} onChange={(e) => setBusca(e.target.value)} />
                </div>
              )}
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500, fontSize: 13.5, color: 'var(--text)', marginBottom: 0, whiteSpace: 'nowrap' }}>
                <input
                  type="checkbox"
                  style={{ width: 16, height: 16 }}
                  checked={alunosFiltrados.length > 0 && selecionados.length === alunosFiltrados.length}
                  onChange={(e) => selecionarTodos(e.target.checked)}
                />{' '}
                Selecionar todos
              </label>
              <button className="btn btn-accent btn-sm" disabled={selecionados.length === 0} onClick={() => setLoteModalAberto(true)}>
                Lançar registro em lote ({selecionados.length})
              </button>
            </div>

            <div>
              {alunosFiltrados.map((a) => {
                const res = resultadoPeriodo(data, a.id, turma.id, ui.periodo, ui.ano)
                const regs = res.regs
                const nota = res.notaFinal
                return (
                  <div className="student-row" key={a.id}>
                    <div className="student-left">
                      <input type="checkbox" checked={selecionados.includes(a.id)} onChange={() => toggleSelecionado(a.id)} />
                      <div style={{ minWidth: 0 }}>
                        <div className="student-name">{a.nome}</div>
                        <div className="student-mat">
                          Matrícula {a.matricula || '—'} {regs.length ? `· ${regs.length} registro(s)` : '· sem registros'}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                      {res.notaRec !== null && (
                        <span className="student-mat">
                          RAAC {res.notaRaac.toFixed(1)} · Rec. {res.notaRec.toFixed(1)}
                        </span>
                      )}
                      <span className={`badge ${notaBadgeClass(nota)}`}>Nota {nota.toFixed(1)}</span>
                      <button className="btn btn-sm btn-ghost" onClick={() => setRegModalAlunoId(a.id)}>
                        Ver registros
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>

      {regModalAlunoId && (
        <RegistrosModal
          data={data}
          ui={ui}
          actions={actions}
          turma={turma}
          alunoId={regModalAlunoId}
          onFechar={() => setRegModalAlunoId(null)}
        />
      )}

      {loteModalAberto && (
        <LoteModal
          data={data}
          ui={ui}
          actions={actions}
          turma={turma}
          alunoIds={selecionados}
          onFechar={() => setLoteModalAberto(false)}
          onAplicado={() => {
            setLoteModalAberto(false)
            setSelecionados([])
          }}
        />
      )}
    </>
  )
}

function Fechamento({ data, turma, ui, actions }) {
  const salvo = dataFechamento(data, turma.id, ui.periodo, ui.ano)
  const [valor, setValor] = useState(salvo)
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <h3 style={{ fontSize: 16 }}>Fechamento da RAAC e recuperação paralela</h3>
      <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 12 }}>
        {salvo
          ? `Fechada em ${fmtData(salvo)}. Recuperação: 1ª semana até ${fmtData(somarDias(salvo, 7))}, 2ª semana até ${fmtData(somarDias(salvo, 14))}.`
          : 'Informe a data de fechamento, cerca de duas semanas antes do fim do trimestre. Registros posteriores contam só na recuperação.'}
      </p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <input type="date" aria-label="Data de fechamento" value={valor} onChange={(e) => setValor(e.target.value)} style={{ maxWidth: 180 }} />
        <button className="btn btn-primary btn-sm" disabled={valor === salvo} onClick={() => actions.salvarFechamento(turma.id, chaveFechamento(ui.periodo, ui.ano), valor)}>
          Salvar data
        </button>
      </div>
    </div>
  )
}

function Recuperacao({ res, actions, chave }) {
  const rec = res.recuperacao
  const [pontos, setPontos] = useState(rec && rec.plano ? rec.plano.map(String) : PLANO_PERGUNTAS.map(() => ''))
  if (!rec) {
    return (
      <div className="crit-group">
        <h4>Recuperação paralela</h4>
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>Informe a data de fechamento da turma para liberar a recuperação.</p>
      </div>
    )
  }
  function salvar() {
    const valores = pontos.map((v) => Number(String(v).replace(',', '.')))
    if (pontos.some((v) => v === '') || valores.some((v, i) => isNaN(v) || v < 0 || v > PLANO_PERGUNTAS[i].max)) {
      actions.notify('Preencha os quatro itens, sem passar do máximo de cada um.')
      return
    }
    actions.salvarPlano(chave, valores)
  }
  return (
    <div className="crit-group">
      <h4>Recuperação paralela</h4>
      <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Parte 1 · Plano de Melhoria (até 5,0)</p>
      {PLANO_PERGUNTAS.map((p, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <span style={{ flex: 1, fontSize: 13.5 }}>{i + 1}. {p.titulo}</span>
          <input
            type="text"
            inputMode="decimal"
            aria-label={`Pontos do item ${i + 1}`}
            style={{ width: 64 }}
            value={pontos[i]}
            onChange={(e) => setPontos((v) => v.map((x, j) => (j === i ? e.target.value : x)))}
          />
          <span style={{ fontSize: 12.5, color: 'var(--text-secondary)', width: 38 }}>/ {p.max.toFixed(1).replace('.', ',')}</span>
        </div>
      ))}
      <button className="btn btn-primary btn-sm" onClick={salvar}>Salvar plano</button>
      <p style={{ fontSize: 13, fontWeight: 600, margin: '14px 0 6px' }}>Parte 2 · Cumprimento (até 5,0, calculado pelos registros)</p>
      {rec.semanas.map((n, i) => (
        <p key={i} style={{ fontSize: 13.5 }}>
          {i + 1}ª semana, até {fmtData(i ? rec.fim : rec.fimSemana1)}: {n} nova(s) intercorrência(s) · {pontosDaSemana(n).toFixed(1)} ponto(s)
        </p>
      ))}
      <p style={{ fontSize: 13.5, marginTop: 10 }}>
        {rec.parte1 === null
          ? 'O aluno ainda não tem o plano lançado: vale a nota RAAC.'
          : rec.concluida
            ? <strong>Recuperação {rec.nota.toFixed(1)} · Nota final {res.notaFinal.toFixed(1)} (prevalece a maior)</strong>
            : `Parcial: ${(rec.parte1 + rec.parte2).toFixed(1)}. A nota da recuperação é confirmada após ${fmtData(rec.fim)}.`}
      </p>
    </div>
  )
}

// Registro com data posterior à recuperação: quase sempre é o período errado.
function textoForaDoPrazo(data, turma, ui, dia) {
  const fim = fimDaRecuperacao(data, turma.id, ui.periodo, ui.ano)
  return fim && dia > fim ? `O ${ui.periodo} de ${ui.ano} terminou em ${fmtData(fim)}. Este registro não muda a nota.` : ''
}
function AvisoPrazo({ texto }) {
  return texto ? (
    <div className="alert-card" role="alert">
      <p style={{ fontSize: 13.5 }}>⚠ {texto} Para lançar no trimestre atual, feche esta janela e troque o Período.</p>
    </div>
  ) : null
}

function situacaoOptions(situacoes) {
  return CRITERIOS.map((c) => (
    <optgroup key={c.key} label={c.label}>
      {situacoes
        .filter((s) => s.criterio === c.key)
        .map((s) => (
          <option key={s.codigo} value={s.codigo}>
            {s.codigo} — {s.label} (-{s.desconto.toFixed(1)})
          </option>
        ))}
    </optgroup>
  ))
}

function RegistrosModal({ data, ui, actions, turma, alunoId, onFechar }) {
  const aluno = data.alunos.find((a) => a.id === alunoId)
  const res = resultadoPeriodo(data, alunoId, turma.id, ui.periodo, ui.ano)
  const regs = res.regs
  const nota = res.notaRaac
  const obsExistente = data.observacoesPeriodo.find(
    (o) => o.alunoId === alunoId && o.turmaId === turma.id && o.periodo === ui.periodo && o.ano === ui.ano
  )
  const sugestao = reincidenciaSugerida(data.situacoes, regs)

  const [mostrarForm, setMostrarForm] = useState(false)
  const [situacaoCod, setSituacaoCod] = useState(sugestao ? sugestao.codigo : data.situacoes[0]?.codigo || '')
  const [dataReg, setDataReg] = useState(todayISO())
  const [obsReg, setObsReg] = useState('')

  const [obsSel, setObsSel] = useState(obsExistente ? obsExistente.observacoes : [])
  const [outros, setOutros] = useState(obsExistente ? obsExistente.outros || '' : '')

  const temLancadoPor = regs.some((r) => r.lancadoPor)

  function salvarRegistro() {
    const escolhida = data.situacoes.find((s) => s.codigo === situacaoCod)
    if (!escolhida) {
      actions.notify('Selecione a situação observada.')
      return
    }
    const aviso = textoForaDoPrazo(data, turma, ui, dataReg || todayISO())
    if (aviso && !window.confirm(`${aviso} Salvar mesmo assim?`)) return
    const sit = ajustarReincidencia(data, escolhida, alunoId, turma.id, ui.periodo, ui.ano)
    actions.salvarRegistro({
      alunoId,
      turmaId: turma.id,
      periodo: ui.periodo,
      ano: ui.ano,
      criterio: sit.criterio,
      situacaoCodigo: sit.codigo,
      situacaoLabel: sit.label,
      desconto: sit.desconto,
      data: dataReg || todayISO(),
      observacao: obsReg.trim(),
      lancadoPor: data.professorAtual || '',
    })
    setObsReg('')
    setMostrarForm(false)
  }

  function toggleObs(i) {
    setObsSel((sel) => (sel.includes(OBSERVACOES_OPCOES[i]) ? sel.filter((o) => o !== OBSERVACOES_OPCOES[i]) : [...sel, OBSERVACOES_OPCOES[i]]))
  }

  return (
    <div className="modal-bg" onClick={(e) => e.target === e.currentTarget && onFechar()}>
      <div className="modal">
        <h2 style={{ fontSize: 19 }}>{aluno?.nome}</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 16 }}>
          {turma.nome} · {ui.periodo} · {ui.ano}
        </p>

        <div className="nota-final" style={{ marginBottom: 18 }}>
          <div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', fontWeight: 700 }}>NOTA RAAC</div>
            <div className="val">{nota.toFixed(1)}</div>
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
            Parte de 10 · desconta {res.totalDesconto.toFixed(1)} ponto(s) em {res.antes.length} registro(s)
            {regrasNovas(ui.ano) && <><br />Limite de 4,0 pontos por critério</>}
            {res.fechamento && <><br />Fechamento em {fmtData(res.fechamento)}{res.depois.length > 0 && ` · ${res.depois.length} registro(s) após o fechamento, contados na recuperação`}</>}
            {res.foraDoPrazo.length > 0 && <><br />{res.foraDoPrazo.length} registro(s) após a recuperação, fora do prazo: não mudam a nota</>}
            {res.notaRec !== null && <><br /><strong>Nota final: {res.notaFinal.toFixed(1)}</strong> (recuperação {res.notaRec.toFixed(1)})</>}
          </div>
        </div>

        <h4 style={{ fontSize: 15, marginBottom: 8 }}>Registros do período</h4>
        {regs.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginBottom: 16 }}>Nenhum registro neste período — nota automática de 10,0.</p>
        ) : (
          <div className="table-wrap" style={{ marginBottom: 16 }}>
            <table>
              <thead>
                <tr>
                  <th>Critério</th>
                  <th>Situação observada</th>
                  <th>Desconto</th>
                  <th>Data</th>
                  <th>Observação</th>
                  {temLancadoPor && <th>Lançado por</th>}
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {regs.map((r) => (
                  <tr key={r.id}>
                    <td>{criterioLabel(r.criterio)}</td>
                    <td>
                      <span className={`badge ${badgeClassForDesconto(r.desconto)}`}>
                        {r.situacaoCodigo} {r.situacaoLabel}
                      </span>
                    </td>
                    <td>-{r.desconto.toFixed(1)}</td>
                    <td>{fmtData(r.data)}</td>
                    <td style={{ maxWidth: 160, fontSize: 12.5, color: 'var(--text-secondary)' }}>{r.observacao || '—'}</td>
                    {temLancadoPor && <td style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{r.lancadoPor || '—'}</td>}
                    <td>
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => {
                          if (window.confirm('Excluir este registro?')) actions.excluirRegistro(r.id)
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
        )}

        <button className="btn btn-accent btn-sm" style={{ marginBottom: 16 }} onClick={() => setMostrarForm((v) => !v)}>
          + Novo registro
        </button>
        {mostrarForm && (
          <div style={{ marginBottom: 20 }}>
            {sugestao && (
              <div className="note-card">
                ⚠ Já existe um registro de <strong>{sugestao.reincidenciaDe}</strong> neste período — sugerido abaixo:{' '}
                <strong>
                  {sugestao.codigo} {sugestao.label}
                </strong>{' '}
                (reincidência).
              </div>
            )}
            <div className="field">
              <label>Situação observada</label>
              <select value={situacaoCod} onChange={(e) => setSituacaoCod(e.target.value)}>
                {situacaoOptions(data.situacoes)}
              </select>
            </div>
            <div className="row">
              <div className="field" style={{ maxWidth: 180 }}>
                <label>Data</label>
                <input type="date" value={dataReg} onChange={(e) => setDataReg(e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label>Observação (opcional)</label>
              <textarea value={obsReg} onChange={(e) => setObsReg(e.target.value)} placeholder="Detalhe adicional sobre a ocorrência…" />
            </div>
            <AvisoPrazo texto={textoForaDoPrazo(data, turma, ui, dataReg || todayISO())} />
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-primary" onClick={salvarRegistro}>
                Salvar registro
              </button>
              <button className="btn btn-ghost" onClick={() => setMostrarForm(false)}>
                Cancelar
              </button>
            </div>
          </div>
        )}

        {regrasNovas(ui.ano) && <Recuperacao res={res} actions={actions} chave={{ alunoId, turmaId: turma.id, periodo: ui.periodo, ano: ui.ano }} />}

        <div className="crit-group">
          <h4>Observações gerais do período</h4>
          <div className="obs-list">
            {OBSERVACOES_OPCOES.map((o, i) => (
              <label className="obs-item" key={i}>
                <input type="checkbox" checked={obsSel.includes(o)} onChange={() => toggleObs(i)} />
                <span>{o}</span>
              </label>
            ))}
          </div>
          <div className="field" style={{ marginTop: 10 }}>
            <label>Outros</label>
            <textarea value={outros} onChange={(e) => setOutros(e.target.value)} placeholder="Comentário adicional…" />
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => actions.salvarObservacoes({ alunoId, turmaId: turma.id, periodo: ui.periodo, ano: ui.ano }, obsSel, outros.trim())}
          >
            Salvar observações
          </button>
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <button className="btn btn-primary" onClick={onFechar}>
            Concluído
          </button>
        </div>
      </div>
    </div>
  )
}

function LoteModal({ data, ui, actions, turma, alunoIds, onFechar, onAplicado }) {
  const nomes = alunoIds.map((id) => data.alunos.find((a) => a.id === id)).filter(Boolean)
  const [situacaoCod, setSituacaoCod] = useState(data.situacoes[0]?.codigo || '')
  const [dataReg, setDataReg] = useState(todayISO())
  const [obsReg, setObsReg] = useState('')

  function aplicar() {
    const sit = data.situacoes.find((s) => s.codigo === situacaoCod)
    if (!sit) {
      actions.notify('Selecione a situação observada.')
      return
    }
    const aviso = textoForaDoPrazo(data, turma, ui, dataReg || todayISO())
    if (aviso && !window.confirm(`${aviso} Salvar mesmo assim?`)) return
    // quem já tem a primeira ocorrência recebe a situação de reincidência
    const grupos = new Map()
    alunoIds.forEach((id) => {
      const s = ajustarReincidencia(data, sit, id, turma.id, ui.periodo, ui.ano)
      grupos.set(s.codigo, { s, ids: [...(grupos.get(s.codigo)?.ids || []), id] })
    })
    grupos.forEach(({ s: sit, ids }) => actions.salvarRegistrosEmLote(ids, {
      turmaId: turma.id,
      periodo: ui.periodo,
      ano: ui.ano,
      criterio: sit.criterio,
      situacaoCodigo: sit.codigo,
      situacaoLabel: sit.label,
      desconto: sit.desconto,
      data: dataReg || todayISO(),
      observacao: obsReg.trim(),
      lancadoPor: data.professorAtual || '',
    }))
    onAplicado()
  }

  return (
    <div className="modal-bg" onClick={(e) => e.target === e.currentTarget && onFechar()}>
      <div className="modal">
        <h2 style={{ fontSize: 19 }}>Lançar registro em lote</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 14 }}>
          {turma.nome} · {ui.periodo} · {ui.ano} · {nomes.length} aluno(s) selecionado(s)
        </p>
        <div style={{ marginBottom: 16 }}>
          {nomes.map((a) => (
            <span className="chip" key={a.id}>
              {a.nome}
            </span>
          ))}
        </div>
        <div className="field">
          <label>Situação observada</label>
          <select value={situacaoCod} onChange={(e) => setSituacaoCod(e.target.value)}>
            {situacaoOptions(data.situacoes)}
          </select>
        </div>
        <div className="row">
          <div className="field" style={{ maxWidth: 180 }}>
            <label>Data</label>
            <input type="date" value={dataReg} onChange={(e) => setDataReg(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label>Observação (opcional, aplicada a todos)</label>
          <textarea value={obsReg} onChange={(e) => setObsReg(e.target.value)} placeholder="Detalhe adicional sobre a ocorrência…" />
        </div>
            <AvisoPrazo texto={textoForaDoPrazo(data, turma, ui, dataReg || todayISO())} />
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-primary" onClick={aplicar}>
            Aplicar a {nomes.length} aluno(s)
          </button>
          <button className="btn btn-ghost" onClick={onFechar}>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  )
}
