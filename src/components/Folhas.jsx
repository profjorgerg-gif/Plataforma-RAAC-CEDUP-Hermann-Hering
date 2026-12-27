import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { CRITERIOS, PERIODOS, PLANO_PERGUNTAS, LIMITE_POR_CRITERIO } from '../situacoesPadrao'
import { emailInstitucional, resultadoPeriodo, fmtData, pontosDaSemana } from '../utils'
import bandeira from '../assets/bandeira-sc.png'
import logo from '../assets/logo-cedup.jpeg'

const n1 = (v) => Number(v).toFixed(1).replace('.', ',')
const LINHAS = 8
const MAX_LINHAS = 11

// Folha Individual RAAC (frente e verso), igual ao documento do projeto.
export default function Folhas({ data, ui, patchUi, actions, alunosDaTurma }) {
  const turma = data.turmas.find((t) => t.id === ui.turmaId) || data.turmas[0]
  const alunos = turma ? alunosDaTurma[turma.id] || [] : []
  const [desmarcados, setDesmarcados] = useState([])
  const [tipo, setTipo] = useState('branco')
  const [imprimindo, setImprimindo] = useState(false)
  const escolhidos = useMemo(() => alunos.filter((a) => !desmarcados.includes(a.id)), [alunos, desmarcados])

  // Monta as folhas só na hora de imprimir e limpa tudo depois.
  useEffect(() => {
    if (!imprimindo) return
    const estilo = document.createElement('style')
    estilo.textContent = '@page{size:A4 portrait;margin:0}'
    document.head.appendChild(estilo)
    document.body.classList.add('imprimindo-folhas')
    const tituloAntigo = document.title
    document.title = `Folhas RAAC - ${turma.nome} - ${ui.periodo} ${ui.ano}`
    const fim = () => setImprimindo(false)
    window.addEventListener('afterprint', fim)
    let vivo = true
    const imgs = [...document.querySelectorAll('#folhas-print img')]
    Promise.all(imgs.map((i) => i.decode().catch(() => {}))).then(() => vivo && window.print())
    return () => {
      vivo = false
      window.removeEventListener('afterprint', fim)
      estilo.remove()
      document.body.classList.remove('imprimindo-folhas')
      document.title = tituloAntigo
    }
  }, [imprimindo])

  const cabecalho = (
    <div className="page-head">
      <div>
        <h1>Folhas Individuais</h1>
        <div className="sub">Impressão frente e verso, com nome, matrícula, turma e disciplina</div>
      </div>
      {turma && (
        <button className="btn btn-primary" disabled={!escolhidos.length} onClick={() => setImprimindo(true)}>
          🖶 Imprimir {escolhidos.length} folha(s)
        </button>
      )}
    </div>
  )
  if (!turma) {
    return (
      <>
        {cabecalho}
        <div className="card empty">
          <h3>Nenhuma turma cadastrada</h3>
          <p>Cadastre uma turma para imprimir as folhas.</p>
        </div>
      </>
    )
  }

  const props = { data, turma, periodo: ui.periodo, ano: ui.ano, preenchida: tipo === 'preenchida' }
  return (
    <>
      {cabecalho}
      <div className="card">
        <div className="row">
          <div className="field">
            <label>Turma</label>
            <select
              value={turma.id}
              onChange={(e) => {
                setDesmarcados([])
                patchUi({ turmaId: e.target.value })
              }}
            >
              {data.turmas.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome} · {t.disciplina}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Período</label>
            <select value={ui.periodo} onChange={(e) => patchUi({ periodo: e.target.value })}>
              {PERIODOS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
          <div className="field" style={{ maxWidth: 110 }}>
            <label>Ano</label>
            <input type="text" value={ui.ano} onChange={(e) => patchUi({ ano: e.target.value || ui.ano })} />
          </div>
          <div className="field">
            <label>Tipo de folha</label>
            <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
              <option value="branco">Em branco (início do trimestre)</option>
              <option value="preenchida">Com registros e nota (fechamento)</option>
            </select>
          </div>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
          Na janela de impressão, marque <strong>frente e verso, virar na borda longa</strong>, escala 100%. Assim, a faixa de colar do verso
          fica atrás da margem esquerda da frente.
        </p>
      </div>

      <div className="card">
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
          <input
            type="checkbox"
            checked={alunos.length > 0 && escolhidos.length === alunos.length}
            onChange={(e) => setDesmarcados(e.target.checked ? [] : alunos.map((a) => a.id))}
          />
          Todos os alunos ({alunos.length})
        </label>
        <div className="folhas-alunos">
          {alunos.map((a) => (
            <label key={a.id}>
              <input
                type="checkbox"
                checked={!desmarcados.includes(a.id)}
                onChange={() => setDesmarcados((d) => (d.includes(a.id) ? d.filter((x) => x !== a.id) : [...d, a.id]))}
              />
              <span>
                {a.nome}
                {!a.matricula && <em> (sem matrícula)</em>}
              </span>
            </label>
          ))}
        </div>
      </div>

      {escolhidos[0] && (
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Prévia: {escolhidos[0].nome}</h3>
          <div className="folhas-previa">
            <div className="folha-mini"><Frente aluno={escolhidos[0]} {...props} /></div>
            <div className="folha-mini"><Verso aluno={escolhidos[0]} {...props} /></div>
          </div>
        </div>
      )}

      {imprimindo &&
        createPortal(
          <div id="folhas-print">
            {escolhidos.map((a) => (
              <div key={a.id}>
                <Frente aluno={a} {...props} />
                <Verso aluno={a} {...props} />
              </div>
            ))}
          </div>,
          document.body
        )}
    </>
  )
}

function Cabecalho() {
  return (
    <div className="f-cab">
      <img src={bandeira} alt="Bandeira de Santa Catarina" />
      <div>
        ESTADO DE SANTA CATARINA<br />
        SECRETARIA DE ESTADO DA EDUCAÇÃO<br />
        CRE – COORDENADORIA REGIONAL DE EDUCAÇÃO<br />
        CENTRO DE EDUCAÇÃO PROFISSIONAL HERMANN HERING<br />
        <span>Rua Benjamin Constant, 857, Escola Agrícola, CEP 89037-501</span><br />
        <span>Email: ceduphh@sed.sc.gov.br &nbsp;Fone: 473378-8610</span>
      </div>
      <img src={logo} alt="CEDUP Hermann Hering" />
    </div>
  )
}

function Assinaturas() {
  return (
    <div className="f-ass">
      <div>Assinatura do aluno(a)</div>
      <div>Assinatura do professor</div>
    </div>
  )
}

// Parte destacável no pé do verso: assinada pelo aluno, fica com o professor.
function Recibo({ aluno, turma, periodo, ano, res }) {
  const fechada = res && res.fechamento
  const recuperou = res && res.notaRec !== null
  return (
    <div className="f-recibo">
      <small>Corte aqui. O recibo assinado fica com o professor.</small>
      <h2>RECIBO DE ENTREGA DA AVALIAÇÃO – RAAC {ano}</h2>
      <p><b>Aluno(a):</b> {aluno.nome} &nbsp; <b>Matrícula:</b> {aluno.matricula || '____________'} &nbsp; <b>Turma:</b> {turma.nome}</p>
      <p>
        <b>Disciplina:</b> {turma.disciplina} &nbsp; <b>Período:</b> {periodo} &nbsp; <b>Nota RAAC:</b> {fechada ? n1(res.notaRaac) : '______'} &nbsp;{' '}
        <b>Recuperação:</b> {recuperou ? n1(res.notaRec) : '______'} &nbsp; <b>Nota final:</b> {recuperou ? n1(res.notaFinal) : '______'}
      </p>
      <p>
        Recebi esta avaliação e conferi a nota final. Estou ciente de que devo guardá-la e de que o pedido de revisão deve ser enviado, em até 48 horas, ao <span style={{ whiteSpace: 'nowrap' }}>e-mail</span>{' '}
        institucional do professor ({emailInstitucional(turma) || '______________________________'}), com foto da frente e do verso da folha. Sem ela, o pedido será analisado somente pelos registros do professor, e a nota lançada será mantida se eles não indicarem erro.
      </p>
      <p className="f-rec-ass"><span><b>Data:</b> ____/____/{ano}</span><span><b>Assinatura do aluno(a):</b> <i /></span></p>
    </div>
  )
}

function Identificacao({ aluno, turma, periodo }) {
  return (
    <>
    <table className="f-id f-id1">
      <tbody>
        <tr>
          <td style={{ width: '60%' }}><b>Aluno(a):</b> {aluno.nome}</td>
          <td><b>Matrícula:</b> {aluno.matricula}</td>
          <td><b>Turma:</b> {turma.nome}</td>
        </tr>
      </tbody>
    </table>
    <table className="f-id">
      <tbody>
        <tr>
          <td><b>Disciplina:</b> {turma.disciplina}</td>
          <td><b>Professor(a):</b> {turma.professor}</td>
          <td style={{ whiteSpace: 'nowrap' }}>
            <b>Trimestre:</b>
            {PERIODOS.map((p) => (
              <span key={p} style={{ marginLeft: '1.5mm' }}>({p === periodo ? 'X' : '\u00a0\u00a0'}) {p.split(' ')[0]}</span>
            ))}
          </td>
        </tr>
      </tbody>
    </table>
    </>
  )
}

function Frente({ data, aluno, turma, periodo, ano, preenchida }) {
  const res = resultadoPeriodo(data, aluno.id, turma.id, periodo, ano)
  const cronologicos = preenchida ? res.antes.slice().reverse() : []
  const regs = cronologicos.slice(0, MAX_LINHAS)
  const total = Math.max(LINHAS, regs.length)
  const altura = `${49.6 / total}mm`
  return (
    <section className="folha">
      <Cabecalho />
      <h1>Folha Individual RAAC {ano} – Controle e Nota</h1>
      <Identificacao aluno={aluno} turma={turma} periodo={periodo} />
      <table className="f-crit">
        <thead><tr><th style={{ width: '27%' }}>Critério</th><th>Situação observada</th><th style={{ width: '16%' }}>Desconto</th></tr></thead>
        <tbody>
          {CRITERIOS.map((c, ci) => {
            const sits = data.situacoes.filter((s) => s.criterio === c.key)
            return sits.map((s, i) => (
              <tr key={s.codigo}>
                {i === 0 && <td rowSpan={sits.length}><b>{ci + 1}. {c.label}</b></td>}
                <td>{s.codigo} {s.label}</td>
                <td className="c">−{n1(s.desconto)}</td>
              </tr>
            ))
          })}
        </tbody>
      </table>
      <p className="f-nota">Cada critério desconta no máximo {n1(LIMITE_POR_CRITERIO)} pontos por trimestre. Situações com justificativa aceita não são registradas.</p>
      <table className="f-reg">
        <thead><tr><th style={{ width: '13%' }}>DATA</th><th style={{ width: '10%' }}>ITEM</th><th style={{ width: '11%' }}>PONTOS</th><th style={{ width: '36%' }}>ASSINATURA DO ALUNO (ciente)</th><th>TESTEMUNHA (se recusar)</th></tr></thead>
        <tbody>
          {Array.from({ length: total }, (_, i) => {
            const r = regs[i]
            return (
              <tr key={i} style={{ height: altura }}>
                <td className="c">{r && fmtData(r.data.slice(0, 10))}</td><td className="c">{r && r.situacaoCodigo}</td><td className="c">{r && n1(r.desconto)}</td><td /><td />
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="f-nota">
        {cronologicos.length > MAX_LINHAS
          ? `Mais ${cronologicos.length - MAX_LINHAS} registro(s) no relatório individual, já somados na nota.`
          : 'Em caso de recusa, anotar “recusou-se a assinar” no campo do aluno. Assina como testemunha o líder ou o vice-líder da turma; na ausência de ambos, alguém indicado pelo professor (outro aluno, coordenação ou 2º professor).'}
      </p>
      <table className="f-fech">
        <thead>
          <tr><th colSpan={5}>FECHAMENTO, DUAS SEMANAS ANTES DO FIM DO TRIMESTRE &nbsp; Data: {preenchida && res.fechamento ? fmtData(res.fechamento) : `___/___/${ano}`}</th></tr>
        </thead>
        <tbody>
          <tr>{CRITERIOS.map((c) => <td key={c.key} className="c"><b>{c.label}</b></td>)}<td className="c"><b>Total de pontos</b></td></tr>
          <tr className="alta">
            {CRITERIOS.map((c) => <td key={c.key} className="c">{preenchida ? n1(res.porCriterio[c.key]) : '____'} (máx. {n1(LIMITE_POR_CRITERIO)})</td>)}
            <td className="c">{preenchida ? <b>{n1(res.totalDesconto)}</b> : '______'}</td>
          </tr>
        </tbody>
      </table>
      <p className="f-res"><b>Nota RAAC = 10,0 − total de pontos = {preenchida ? n1(res.notaRaac) : '________'}</b> &nbsp; (mínimo zero; sem registros, 10,0)</p>
      <p className="f-rev">
        <b>Revisão da nota:</b> pedir em até 48 horas pelo e-mail institucional <b>{emailInstitucional(turma) || '______________________________'}</b>, com foto da frente e do verso.
      </p>
      <Assinaturas />
    </section>
  )
}

const NIVEIS = [['Excelente', 'sempre'], ['Bom', 'quase sempre'], ['Regular', 'às vezes'], ['Insuficiente', 'raramente']]
const FRASES = {
  responsabilidade: 'trago o material e cumpro prazos.',
  assiduidade: 'estou presente e chego no horário.',
  atitude: 'respeito as regras e as pessoas.',
  comprometimento: 'participo e mantenho o foco.',
}

function Verso({ data, aluno, turma, periodo, ano, preenchida }) {
  const res = resultadoPeriodo(data, aluno.id, turma.id, periodo, ano)
  const rec = preenchida ? res.recuperacao : null
  const plano = rec && rec.plano
  const semanasProntas = rec && rec.concluida
  return (
    <section className="folha f-verso">
      <div className="f-cola">
        <b>COLE AQUI NO CADERNO</b> (passe cola só nesta faixa, depois de encerrada a avaliação)
      </div>
      <Cabecalho />
      <h1>Folha Individual RAAC {ano} – Autoavaliação e Plano de Melhoria</h1>
      <p className="f-quem" style={aluno.nome.length + turma.nome.length + turma.disciplina.length > 60 ? { fontSize: '8.5pt' } : null}><b>{aluno.nome}</b> · Matrícula {aluno.matricula || '______'} · {turma.nome} · {turma.disciplina} · {periodo}</p>
      <table className="f-auto">
        <thead>
          <tr><th colSpan={5}>MINHA AUTOAVALIAÇÃO (todos preenchem; não altera a nota)</th></tr>
        </thead>
        <tbody>
          <tr><td className="c"><b>Critério</b></td>{NIVEIS.map(([a, b]) => <td key={a} className="c" style={{ width: '14.5%' }}><b>{a}</b><br />({b})</td>)}</tr>
          {CRITERIOS.map((c) => (
            <tr key={c.key}><td><b>{c.label}:</b> {FRASES[c.key]}</td>{NIVEIS.map(([a]) => <td key={a} className="c">(&nbsp;&nbsp;&nbsp;&nbsp;)</td>)}</tr>
          ))}
        </tbody>
      </table>
      <table className="f-plano">
        <thead><tr><th>PLANO DE MELHORIA, PARTE 1: ESCRITO EM AULA (até 5,0)</th><th style={{ width: '14%' }}>PONTOS</th></tr></thead>
        <tbody>
          {PLANO_PERGUNTAS.map((p, i) => (
            <tr key={i}>
              <td><b>{i + 1}. {p.titulo}</b> {p.texto}{Array.from({ length: p.linhas }, (_, j) => <div key={j} className="f-linha" />)}</td>
              <td className="c">{plano ? n1(plano[i]) : '____'} / {n1(p.max)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <table>
        <thead><tr><th colSpan={6}>PLANO DE MELHORIA, PARTE 2: CUMPRIMENTO (até 5,0)</th></tr></thead>
        <tbody>
          <tr><td className="c"><b>Período</b></td><td className="c"><b>Novas intercorrências</b></td><td className="c"><b>Nenhuma</b> (2,5)</td><td className="c"><b>Uma</b> (1,5)</td><td className="c"><b>Duas ou mais</b> (0)</td><td className="c"><b>Visto do aluno</b></td></tr>
          {[0, 1].map((i) => {
            const q = semanasProntas ? rec.semanas[i] : null
            const marca = (v) => (q !== null && pontosDaSemana(q) === v ? '( X )' : '(\u00a0\u00a0\u00a0\u00a0)')
            return (
              <tr key={i} className="alta"><td className="c">{i + 1}ª semana</td><td className="c">{q}</td><td className="c">{marca(2.5)}</td><td className="c">{marca(1.5)}</td><td className="c">{marca(0)}</td><td /></tr>
            )
          })}
        </tbody>
      </table>
      <table>
        <thead><tr><th colSpan={4}>RESULTADO DA RECUPERAÇÃO PARALELA</th></tr></thead>
        <tbody>
          <tr className="alta">
            <td><b>Parte 1:</b> {plano ? n1(rec.parte1) : '____'} / 5,0</td>
            <td><b>Parte 2:</b> {semanasProntas ? n1(rec.parte2) : '____'} / 5,0</td>
            <td><b>Recuperação:</b> {rec && rec.nota !== null ? n1(rec.nota) : '____'} / 10,0</td>
            <td><b>Nota final*:</b> {rec && rec.nota !== null ? n1(res.notaFinal) : '______'}</td>
          </tr>
          <tr className="alta">
            <td colSpan={2} style={{ fontSize: '9.5pt' }}>* Prevalece a maior nota entre a RAAC e a recuperação.</td>
            <td colSpan={2}><b>Professor(a):</b> _________________________</td>
          </tr>
        </tbody>
      </table>
      <Recibo aluno={aluno} turma={turma} periodo={periodo} ano={ano} res={preenchida ? res : null} />
    </section>
  )
}
