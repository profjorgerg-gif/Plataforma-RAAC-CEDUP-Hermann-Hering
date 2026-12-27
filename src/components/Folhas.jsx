import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { CRITERIOS, PERIODOS, COMPROMISSOS, SITUACOES_CURTAS } from '../situacoesPadrao'
import { datasDasEtapas, datasDoTrimestre, emailInstitucional, fmtData } from '../utils'
import bandeira from '../assets/bandeira-sc.png'
import logo from '../assets/logo-cedup.jpeg'

const n1 = (v) => Number(v).toFixed(1).replace('.', ',')
const LINHAS = 13
// abre o manual na página dos formulários com setas
const COMO_PREENCHER = `${import.meta.env.BASE_URL}materiais/raac-manual-do-professor.pdf#page=10`

// Folha Individual RAAC (frente e verso), igual ao documento do projeto.
export default function Folhas({ data, ui, patchUi, actions, alunosDaTurma }) {
  const turma = data.turmas.find((t) => t.id === ui.turmaId) || data.turmas[0]
  const alunos = turma ? alunosDaTurma[turma.id] || [] : []
  const [desmarcados, setDesmarcados] = useState([])
  // vem do calendário; o professor pode ajustar ao dia da sua aula só nesta impressão
  const doCalendario = datasDoTrimestre(data, ui.periodo, ui.ano).fechamento || ''
  const [ajuste, setAjuste] = useState(null)
  const chaveAjuste = `${turma ? turma.id : ''}|${ui.periodo}|${ui.ano}`
  const fechamento = ajuste && ajuste.chave === chaveAjuste ? ajuste.dia : doCalendario
  const [imprimindo, setImprimindo] = useState(false)
  const comFolha = alunos.filter((a) => !a.semFolha)
  const escolhidos = useMemo(() => alunos.filter((a) => !a.semFolha && !desmarcados.includes(a.id)), [alunos, desmarcados])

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
        <div className="sub">Folhas frente e verso, já com nome, matrícula, turma e disciplina</div>
      </div>
      {turma && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <a className="btn btn-ghost" style={{ textDecoration: 'none' }} href={COMO_PREENCHER} target="_blank" rel="noreferrer">
            Como preencher
          </a>
          <button className="btn btn-primary" disabled={!escolhidos.length} onClick={() => setImprimindo(true)}>
            🖶 Gerar PDF / Imprimir {escolhidos.length} folha(s)
          </button>
        </div>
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

  const props = { data, turma, periodo: ui.periodo, ano: ui.ano, fechamento }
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
          <div className="field" style={{ maxWidth: 190 }}>
            <label htmlFor="folha-fech">Data do fechamento</label>
            <input id="folha-fech" type="date" value={fechamento} onChange={(e) => setAjuste({ chave: chaveAjuste, dia: e.target.value })} />
          </div>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 8 }}>
          {doCalendario
            ? 'A data do fechamento vem do Calendário Letivo. Ajuste ao dia da sua aula, se precisar. Ela sai impressa na folha.'
            : 'O fechamento deste trimestre ainda não está no Calendário Letivo. Sem a data, a folha sai com o campo para preencher à mão.'}
        </p>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
          Na janela que se abre, em <strong>Destino</strong>, escolha <strong>Salvar como PDF</strong>, com escala 100%. Envie o arquivo ao
          STP e peça a impressão <strong>FRENTE E VERSO, virando na borda longa</strong>. São quatro páginas (duas folhas) por aluno: a do aluno e a do professor.
        </p>
      </div>

      <div className="card">
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
          <input
            type="checkbox"
            checked={comFolha.length > 0 && escolhidos.length === comFolha.length}
            onChange={(e) => setDesmarcados(e.target.checked ? [] : alunos.map((a) => a.id))}
          />
          Todos os alunos ({comFolha.length})
        </label>
        <div className="folhas-alunos">
          {alunos.map((a) => (
            <label key={a.id}>
              <input
                type="checkbox"
                disabled={Boolean(a.semFolha)}
                checked={!a.semFolha && !desmarcados.includes(a.id)}
                onChange={() => setDesmarcados((d) => (d.includes(a.id) ? d.filter((x) => x !== a.id) : [...d, a.id]))}
              />
              <span>
                {a.nome}
                {a.semFolha ? <em> (fora da RAAC)</em> : !a.matricula && <em> (sem matrícula)</em>}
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
            <div className="folha-mini"><Recibo1 aluno={escolhidos[0]} {...props} /></div>
            <div className="folha-mini"><Recibo2 aluno={escolhidos[0]} {...props} /></div>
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
                <Recibo1 aluno={a} {...props} />
                <Recibo2 aluno={a} {...props} />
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

const P_ = '(\u00a0\u00a0\u00a0\u00a0)'
const LINHA_EMAIL = '______________________________'

function BaseLegal({ children }) {
  return <p className="f-lei"><b>Base legal:</b> {children}</p>
}

function Ciente({ ano }) {
  return (
    <>
      <p className="f-rec-ass"><span style={{ flex: 'none', whiteSpace: 'nowrap' }}><b>Ciente em</b> ____/____/{ano}, às ____h____</span><span><b>Aluno(a):</b> <i /></span></p>
      <p className="f-rec-ass f-coord"><span style={{ flex: 'none' }}><b>Coordenação</b> (se o aluno se recusar a assinar):</span><span><i /></span></p>
    </>
  )
}

function Controle({ ano, nota }) {
  return (
    <table className="f-ctl">
      <thead><tr><th colSpan={3}>CONTROLE DO PROFESSOR</th></tr></thead>
      <tbody>
        <tr className="alta"><td style={{ width: '42%' }}>{P_} {nota} lançada no Professor On-line</td><td>Data: ____/____/{ano}</td><td style={{ width: '26%' }}>Rubrica:</td></tr>
        <tr className="alta"><td>{P_} Revisão pedida em ____/____</td><td>Nota após a revisão: ______</td><td>Rubrica:</td></tr>
      </tbody>
    </table>
  )
}

const TOTAL_ITENS = COMPROMISSOS.reduce((n, g) => n + g.itens.length, 0)

// Os itens do Plano de Melhoria, por número, para o professor marcar nos recibos.
function GradeDoPlano({ titulo, linhas }) {
  const colunas = Array.from({ length: TOTAL_ITENS }, (_, i) => i + 1)
  return (
    <table className="f-grade">
      <colgroup><col style={{ width: '15%' }} />{colunas.map((n) => <col key={n} />)}</colgroup>
      <thead><tr><th colSpan={TOTAL_ITENS + 1}>{titulo}</th></tr></thead>
      <tbody>
        <tr><td><b>Critério</b></td>{COMPROMISSOS.map((g) => <td key={g.criterio} className="c" colSpan={g.itens.length}><b>{g.criterio}</b></td>)}</tr>
        <tr><td><b>Item</b></td>{colunas.map((n) => <td key={n} className="c f-num"><b>{n}</b></td>)}</tr>
        {linhas.map((l) => (
          <tr key={l} className="f-marca"><td><b>{l}</b></td>{colunas.map((n) => <td key={n} className="c">{P_}</td>)}</tr>
        ))}
      </tbody>
    </table>
  )
}

// Quadro de cálculo: rótulos em cima e espaço para o número embaixo.
function Quadro({ titulo, classe, campos }) {
  return (
    <table className={`f-quadro ${classe}`}>
      <thead><tr><th colSpan={campos.length}>{titulo}</th></tr></thead>
      <tbody>
        <tr>{campos.map(([a, b, w]) => <td key={a} className="c" style={{ width: w }}>{a}<br />{b}</td>)}</tr>
        <tr>{campos.map(([a], i) => <td key={a} className={i === campos.length - 1 ? 'c f-final' : 'c'} />)}</tr>
      </tbody>
    </table>
  )
}

function Registros({ linhas, altura, titulo }) {
  return (
    <table className="f-reg">
      <thead>
        {titulo && <tr><th colSpan={5}>{titulo}</th></tr>}
        <tr><th style={{ width: '13%' }}>DATA</th><th style={{ width: '10%' }}>ITEM</th><th style={{ width: '11%' }}>PONTOS</th><th style={{ width: '36%' }}>ASSINATURA DO ALUNO (ciente)</th><th>COORDENAÇÃO (se recusar)</th></tr>
      </thead>
      <tbody>{Array.from({ length: linhas }, (_, i) => <tr key={i} style={{ height: altura }}><td /><td /><td /><td /><td /></tr>)}</tbody>
    </table>
  )
}

const periodoDaRecuperacao = (d, ano) => (d ? `${fmtData(d.entrega1).slice(0, 5)} a ${fmtData(d.semana2)}` : `___/___ a ___/___/${ano}`)

// Folha do professor, frente: ciência da 1ª nota e dos compromissos marcados.
function Recibo1({ aluno, turma, periodo, ano, fechamento }) {
  const d = datasDasEtapas(fechamento)
  return (
    <section className="folha f-rec">
      <Cabecalho />
      <h1>RAAC {ano} – Recibo da 1ª Etapa: Avaliação</h1>
      <p className="f-via">Folha do professor</p>
      <Identificacao aluno={aluno} turma={turma} periodo={periodo} />
      <table className="f-itens">
        <thead><tr><th style={{ width: '27%' }}>CRITÉRIO</th><th>ITENS REGISTRADOS (ex.: 2.1, 4.1, 4.2)</th><th style={{ width: '17%' }}>PONTOS</th></tr></thead>
        <tbody>
          {CRITERIOS.map((c) => (
            <tr key={c.key} style={{ height: '6.8mm' }}><td><b>{c.label}</b></td><td /><td className="c">______</td></tr>
          ))}
          <tr className="alta"><td colSpan={2}>{P_} Sem registros no trimestre <span style={{ float: 'right' }}><b>Total de pontos</b></span></td><td className="c">______</td></tr>
        </tbody>
      </table>
      <table className="f-notas">
        <thead><tr><th>1ª NOTA = 10,0 − total de pontos (nota mínima: 1,0)</th></tr></thead>
        <tbody><tr><td className="f-final c" /></tr></tbody>
      </table>
      <GradeDoPlano titulo="PLANO DE MELHORIA: itens marcados na folha do aluno" linhas={['A melhorar']} />
      <div className="f-decl f-decl1">
        <h2>Ciência do aluno: 1ª nota</h2>
        <p>Recebi a Folha do Aluno e conferi os registros e a 1ª nota. Estou ciente de que:</p>
        <ul>
          <li>a guarda e a apresentação da folha são de minha responsabilidade;</li>
          <li><b>se eu perder ou não apresentar a folha</b> no dia marcado, sem justificativa aceita, tenho desconto de <b>3,0 na 2ª nota</b> (1,0 em Responsabilidade, 1,0 em Atitude e 1,0 em Comprometimento); o plano é avaliado por este recibo;</li>
          <li>em caso de perda ou diferença, valem os registros do professor;</li>
          <li>devo cumprir, de {periodoDaRecuperacao(d, ano)}, todos os compromissos do Plano de Melhoria marcados acima;</li>
          <li>posso pedir revisão da 1ª nota em até 2 dias úteis, pelo e-mail <b>{emailInstitucional(turma) || LINHA_EMAIL}</b>, com justificativa por escrito e foto da frente e do verso da folha.</li>
        </ul>
        <Ciente ano={ano} />
      </div>
      <Controle ano={ano} nota="1ª nota" />
      <BaseLegal>Portaria SED nº 874/2025, art. 7º, § 10 (registro em até 15 dias úteis) e art. 8º (nota de 1,0 a 10,0); PPP do CEDUP, cap. 12 e itens 15.2 e 15.5.</BaseLegal>
    </section>
  )
}

// Folha do professor, verso: registros da recuperação, cumprimento do plano e ciência da 2ª nota.
function Recibo2({ aluno, turma, periodo, ano, fechamento }) {
  const d = datasDasEtapas(fechamento)
  return (
    <section className="folha f-rec">
      <Cabecalho />
      <h1>RAAC {ano} – Recibo da 2ª Etapa: Recuperação</h1>
      <p className="f-via">Folha do professor</p>
      <p className="f-quem"><b>{aluno.nome}</b> · Matrícula {aluno.matricula || '______'} · {turma.nome} · {turma.disciplina} · {periodo}</p>
      <Registros linhas={5} altura="6.5mm" titulo={`NOVOS REGISTROS NO PERÍODO DE RECUPERAÇÃO (${periodoDaRecuperacao(d, ano)})`} />
      <p className="f-nota" style={{ margin: '0 0 2.5mm' }}>
        Vale também para quem tirou 10,0 na 1ª nota. Não apresentou a folha, sem justificativa aceita: desconta 3,0 (Responsabilidade, Atitude e Comprometimento, 1,0 cada), e os compromissos são avaliados por este recibo e pelo da 1ª etapa. <b>A mesma ocorrência não desconta duas vezes:</b> se já contou como compromisso não cumprido, não entra na soma dos novos registros.
      </p>
      <GradeDoPlano titulo="COMPROMISSOS DO PLANO DE MELHORIA (avalie todos os itens marcados no recibo da 1ª etapa)" linhas={['Cumpriu', 'Não cumpriu']} />
      <Quadro
        titulo="1. DESCONTOS"
        classe="f-desc"
        campos={[
          ['Compromissos não', 'cumpridos (1,0 cada)', '25%'],
          ['Novos registros', '(quadro acima)', '25%'],
          ['Não apresentou', 'a folha (3,0)', '25%'],
          ['TOTAL DE', 'DESCONTOS', '25%'],
        ]}
      />
      <Quadro
        titulo="2. NOTAS (anote também na folha do aluno)"
        classe="f-nf"
        campos={[
          ['2ª NOTA', '(10,0 − total de descontos; mínima 1,0)', '44%'],
          ['1ª NOTA', '(recibo da 1ª etapa)', '28%'],
          ['NOTA FINAL', '(a maior)', '28%'],
        ]}
      />
      <div className="f-decl f-decl2">
        <h2>Ciência do aluno: 2ª nota e nota final</h2>
        <p>Conferi os novos registros, a 2ª nota e a nota final (também na minha folha). Posso pedir revisão da 2ª nota em até 2 dias úteis, pelo mesmo e-mail, com justificativa por escrito e foto da frente e do verso da folha.</p>
        <Ciente ano={ano} />
      </div>
      <Controle ano={ano} nota="2ª nota" />
      <BaseLegal>Portaria SED nº 874/2025, art. 6º (recuperação; vale a maior nota), art. 7º, § 10 (registro até 15 dias úteis) e art. 8º (nota de 1,0 a 10,0).</BaseLegal>
    </section>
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

function Frente({ data, aluno, turma, periodo, ano, fechamento }) {
  return (
    <section className="folha">
      <Cabecalho />
      <h1>RAAC {ano} – 1ª Etapa: Avaliação</h1>
      <p className="f-via">Folha do aluno</p>
      <Identificacao aluno={aluno} turma={turma} periodo={periodo} />
      <table className="f-crit">
        <thead><tr>{CRITERIOS.map((c, i) => <th key={c.key} style={{ width: '25%' }}>{i + 1}. {c.label}</th>)}</tr></thead>
        <tbody>
          <tr>
            {CRITERIOS.map((c) => (
              <td key={c.key}>
                {data.situacoes.filter((s) => s.criterio === c.key).map((s) => (
                  <div key={s.codigo}>{s.codigo} {SITUACOES_CURTAS[s.label] || s.label} (−{n1(s.desconto)})</div>
                ))}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="f-nota" style={{ marginTop: 0 }}>* Atividade que não vale nota. Situações com justificativa aceita não são registradas.</p>
      <Registros linhas={LINHAS} altura="6mm" />
      <p className="f-nota">Em caso de recusa, anotar “recusou-se a assinar” no campo do aluno, e a coordenação assina ao lado.</p>
      <table className="f-fech">
        <thead>
          <tr><th colSpan={5}>FECHAMENTO DA 1ª NOTA &nbsp; Data: {fechamento ? fmtData(fechamento) : `___/___/${ano}`}</th></tr>
        </thead>
        <tbody>
          <tr>{CRITERIOS.map((c) => <td key={c.key} className="c"><b>{c.label}</b></td>)}<td className="c"><b>Total de pontos</b></td></tr>
          <tr className="alta">{[...CRITERIOS, { key: 'total' }].map((c) => <td key={c.key} className="c">______</td>)}</tr>
        </tbody>
      </table>
      <p className="f-res"><b>1ª NOTA (RAAC) = 10,0 − total de pontos = ________</b></p>
      <p className="f-rev f-min">A nota mínima é 1,0. Nenhuma diferença passa para a recuperação nem para o trimestre seguinte.</p>
      <p className="f-rev">
        <b>Revisão da nota:</b> em até 2 dias úteis, por <b>{emailInstitucional(turma) || LINHA_EMAIL}</b>, com justificativa por escrito e foto da frente e do verso.
      </p>
      <div className="f-ass"><div>Data da entrega</div><div>Professor</div><div>Aluno(a)</div></div>
      <div className="f-aten">
        <svg viewBox="0 0 24 22"><path d="M12 1.5L23 20.5H1Z" fill="none" stroke="#000" strokeWidth="1.8" strokeLinejoin="round" /><path d="M12 8v6" stroke="#000" strokeWidth="2.2" /><circle cx="12" cy="17.2" r="1.3" /></svg>
        <span>
          <b>ATENÇÃO:</b> a guarda e a apresentação desta folha são de responsabilidade do aluno, e ela faz parte do processo de avaliação. Quem <b>perder ou não apresentar a folha</b> no dia marcado, sem justificativa aceita, tem desconto de <b>3,0 na 2ª nota</b> (1,0 em Responsabilidade, 1,0 em Atitude e 1,0 em Comprometimento). Os compromissos do plano são avaliados pelo recibo do professor. Em caso de perda ou diferença, valem os registros do professor.
        </span>
      </div>
      <BaseLegal>Portaria SED nº 874/2025, art. 8º (nota de 1,0 a 10,0); PPP do CEDUP, cap. 12 (comportamento e assiduidade na avaliação) e itens 15.2 e 15.5 (normas e deveres do estudante); Lei Federal nº 15.100/2025 (celular).</BaseLegal>
    </section>
  )
}

const NIVEIS = [['Excelente', 'sempre', '14%'], ['Bom', 'quase sempre', '15%'], ['Precisa melhorar', 'às vezes ou raramente', '24%']]
const FRASES = {
  responsabilidade: 'trago o material e cumpro prazos.',
  assiduidade: 'estou presente e chego no horário.',
  atitude: 'respeito as regras e as pessoas.',
  comprometimento: 'participo e mantenho o foco.',
}

function Verso({ aluno, turma, periodo, ano, fechamento }) {
  const d = datasDasEtapas(fechamento)
  let n = 0
  return (
    <section className="folha f-verso">
      <div className="f-cola">
        <b>COLE AQUI NO CADERNO</b> (passe cola só nesta faixa, ao receber a folha)
      </div>
      <Cabecalho />
      <h1>RAAC {ano} – Autoavaliação e Plano de Melhoria</h1>
      <p className="f-quem" style={aluno.nome.length + turma.nome.length + turma.disciplina.length > 60 ? { fontSize: '8.5pt' } : null}><b>{aluno.nome}</b> · Matrícula {aluno.matricula || '______'} · {turma.nome} · {turma.disciplina} · {periodo}</p>
      <table className="f-auto">
        <thead>
          <tr><th colSpan={4}>MINHA AUTOAVALIAÇÃO (todos preenchem; não altera a nota)</th></tr>
        </thead>
        <tbody>
          <tr><td className="c"><b>Critério</b></td>{NIVEIS.map(([a, b, w]) => <td key={a} className="c" style={{ width: w }}><b>{a}</b><br />({b})</td>)}</tr>
          {CRITERIOS.map((c) => (
            <tr key={c.key} className="alta"><td><b>{c.label}:</b> {FRASES[c.key]}</td>{NIVEIS.map(([a]) => <td key={a} className="c">{P_}</td>)}</tr>
          ))}
        </tbody>
      </table>
      <p className="f-nota"><b>Excelente:</b> marque somente se você não tiver nenhum registro naquele critério.</p>
      <table className="f-comp">
        <colgroup><col style={{ width: '17%' }} /><col /><col style={{ width: '15%' }} /></colgroup>
        <thead>
          <tr><th colSpan={3}>MEU PLANO DE MELHORIA: o professor marca o que o aluno tem que melhorar</th></tr>
          <tr><th>Critério</th><th>Compromisso (cada um vale 1,0)</th><th>A melhorar</th></tr>
        </thead>
        <tbody>
          {COMPROMISSOS.map((g) =>
            g.itens.map((t, i) => (
              <tr key={g.criterio + i}>
                {i === 0 && <td rowSpan={g.itens.length} className="f-crn"><b>{g.criterio}</b></td>}
                <td><b>{++n}.</b> {t}</td>
                <td className="c">{P_}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      <table className="f-mudar">
        <tbody><tr><td><b>O que vou mudar na minha conduta</b> (o aluno escreve; não vale pontos)<div className="f-linha" /><div className="f-linha" /></td></tr></tbody>
      </table>
      <table>
        <thead><tr><th>MINHA RECUPERAÇÃO &nbsp; de {periodoDaRecuperacao(d, ano)}</th></tr></thead>
        <tbody>
          <tr><td className="f-como">
            <b>O que fazer:</b> cumprir os compromissos marcados (mesma quantidade para toda a turma).<br />
            <b>2ª nota:</b> começa em 10,0. Descontam 1,0 por compromisso não cumprido e os novos registros (tabela da frente); a mesma ocorrência não desconta duas vezes. A nota mínima é 1,0, e nada passa para o próximo trimestre.<br />
            <b>No fim:</b> trazer esta folha no dia a ser informado pelo professor no Classroom.<br />
            <b>Quem tirou 10,0</b> também faz o plano, para manter a conduta. Havendo intercorrência, vale o mesmo cálculo, e é lançada a nota equivalente.<br />
            <b>Novos registros:</b> o professor anota no Recibo da 2ª Etapa (folha do professor), e o aluno assina.
          </td></tr>
        </tbody>
      </table>
      <table className="f-notas">
        <thead>
          <tr><th colSpan={5}>2ª ETAPA: RESULTADO DA RECUPERAÇÃO (preenchido pelo professor)</th></tr>
          <tr><th>TOTAL DE DESCONTOS</th><th>2ª NOTA</th><th>1ª NOTA</th><th>NOTA FINAL*</th><th style={{ width: '25%' }}>DATA E RUBRICA</th></tr>
        </thead>
        <tbody><tr><td className="c" /><td className="c" /><td className="c" /><td className="c f-final" /><td className="c" /></tr></tbody>
      </table>
      <p className="f-nota">* Prevalece a maior entre a 1ª nota (RAAC) e a 2ª nota (recuperação).</p>
      <BaseLegal>Portaria SED nº 874/2025, art. 3º (avaliação contínua, sem caráter de punição) e art. 6º (recuperação para todos, durante as aulas, com o mesmo peso, prevalecendo a maior nota); PPP do CEDUP, cap. 12 (autoavaliação); BNCC, competências gerais 6, 8, 9 e 10.</BaseLegal>
    </section>
  )
}
