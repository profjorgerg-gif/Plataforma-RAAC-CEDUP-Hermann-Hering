import { useEffect, useMemo, useRef, useState } from 'react'
import { loadState, saveState, estadoInicial } from './dataStore'
import { firebaseAtivo, aoMudarAutenticacao, sair } from './firebase'
import * as cloud from './cloudSync'
import { SITUACOES_PADRAO, PERIODOS } from './situacoesPadrao'
import { uid, criarAluno, downloadJSON, carimbo } from './utils'

import Login from './components/Login.jsx'
import Sidebar from './components/Sidebar.jsx'
import Dashboard from './components/Dashboard.jsx'
import Turmas from './components/Turmas.jsx'
import Avaliacao from './components/Avaliacao.jsx'
import Folhas from './components/Folhas.jsx'
import Relatorios from './components/Relatorios.jsx'
import Criterios from './components/Criterios.jsx'
import Backup from './components/Backup.jsx'
import Usuarios from './components/Usuarios.jsx'
import ProtecaoTela from './components/ProtecaoTela.jsx'
import Materiais from './components/Materiais.jsx'
import Toast from './components/Toast.jsx'

const anoAtual = String(new Date().getFullYear())

// Cada conta volta no último trimestre usado, para não lançar no período errado.
const chavePeriodo = (uidConta) => `raac_periodo_${uidConta || 'local'}`
function lerPeriodo(uidConta) {
  try {
    const p = JSON.parse(localStorage.getItem(chavePeriodo(uidConta)))
    if (p && PERIODOS.includes(p.periodo) && /^\d{4}$/.test(p.ano) && Number(p.ano) >= Number(anoAtual)) return { periodo: p.periodo, ano: p.ano }
  } catch {
    // sem armazenamento no navegador: começa no 1º trimestre
  }
  return { periodo: PERIODOS[0], ano: anoAtual }
}
function guardarPeriodo(uidConta, { periodo, ano }) {
  try {
    localStorage.setItem(chavePeriodo(uidConta), JSON.stringify({ periodo, ano }))
  } catch {
    // idem
  }
}

export default function App() {
  // user: undefined = ainda verificando · null = deslogado · objeto = logado
  const [user, setUser] = useState(firebaseAtivo ? undefined : null)
  const [perfil, setPerfil] = useState(null) // { uid, email, role }
  const [data, setData] = useState(() => (firebaseAtivo ? estadoInicial() : loadState()))
  const [carregando, setCarregando] = useState(firebaseAtivo)
  const [erroConexao, setErroConexao] = useState(null)
  const [ui, setUi] = useState({
    view: 'dashboard',
    turmaId: null,
    ...lerPeriodo(null),
    relTurmaId: null,
    relAlunoId: null,
    relTab: 'turma',
    sidebarOpen: false,
  })
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  // Observa o login/logout.
  useEffect(() => {
    if (!firebaseAtivo) return
    return aoMudarAutenticacao(setUser)
  }, [])

  function falhaConexao(err) {
    console.error(err)
    setErroConexao(
      err.code === 'permission-denied'
        ? 'O banco de dados recusou o acesso. O administrador precisa publicar as regras de segurança atualizadas no Firebase.'
        : err.message || String(err)
    )
    setCarregando(false)
  }

  // Assim que alguém entra, garante e acompanha o perfil (usuarios/{uid}).
  useEffect(() => {
    if (!firebaseAtivo) return
    setPerfil(null)
    setErroConexao(null)
    setData(estadoInicial())
    setUi((u) => ({ ...u, view: 'dashboard', turmaId: null, relTurmaId: null, relAlunoId: null, sidebarOpen: false, ...lerPeriodo(user && user.uid) }))
    if (!user) return
    let unsub
    let cancelado = false
    cloud
      .observarPerfil(
        user,
        (p) => !cancelado && setPerfil((a) => (a && a.uid === p.uid && a.role === p.role ? a : p)),
        (err) => !cancelado && falhaConexao(err)
      )
      .then((u) => (cancelado ? u() : (unsub = u)))
      .catch((err) => !cancelado && falhaConexao(err))
    return () => {
      cancelado = true
      if (unsub) unsub()
    }
  }, [user])

  // Só sincroniza os dados de quem já foi liberado: o professor vê os
  // próprios; o administrador vê todos.
  const liberado = perfil && (perfil.role === 'mestre' || perfil.role === 'professor')
  useEffect(() => {
    if (!firebaseAtivo || !liberado) return
    let cancelado = false
    setErroConexao(null)
    setCarregando(true)
    const unsub = cloud.subscribeToData(
      (d) => {
        if (cancelado) return
        setData(d)
        setCarregando(false)
      },
      perfil,
      (err) => !cancelado && falhaConexao(err)
    )
    return () => {
      cancelado = true
      unsub()
    }
  }, [perfil])

  // Sem Firebase configurado: continua salvando no navegador, como o protótipo.
  useEffect(() => {
    if (!firebaseAtivo) saveState(data)
  }, [data])

  function notify(msg) {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
  }
  function avisarErro(err) {
    console.error(err)
    notify('Não foi possível salvar agora — verifique sua conexão.')
  }

  function patchUi(patch) {
    if (patch.periodo || patch.ano) guardarPeriodo(user && user.uid, { periodo: ui.periodo, ano: ui.ano, ...patch })
    setUi((u) => ({ ...u, ...patch }))
  }

  function turmaAtual(turmaId) {
    return data.turmas.find((t) => t.id === turmaId)
  }
  const meuUid = perfil ? perfil.uid : null

  // ---------- ações: turmas ----------
  function criarTurma({ nome, disciplina, professor, emailProfessor, ano }) {
    if (firebaseAtivo) {
      cloud.criarTurma({ nome, disciplina, professor, emailProfessor, ano }, meuUid).catch(avisarErro)
    } else {
      setData((d) => ({
        ...d,
        turmas: [...d.turmas, { id: uid('turma'), nome, disciplina: disciplina || '—', professor, emailProfessor: emailProfessor || '', ano: ano || anoAtual }],
      }))
    }
    notify('Turma criada.')
  }
  function editarTurma(id, dados) {
    if (firebaseAtivo) {
      cloud.editarTurma(id, dados).catch(avisarErro)
    } else {
      setData((d) => ({ ...d, turmas: d.turmas.map((t) => (t.id === id ? { ...t, ...dados, disciplina: dados.disciplina || '—' } : t)) }))
    }
    notify('Turma atualizada.')
  }
  function excluirTurma(id) {
    if (firebaseAtivo) {
      cloud.excluirTurma(id, perfil).catch(avisarErro)
    } else {
      setData((d) => ({
        ...d,
        turmas: d.turmas.filter((t) => t.id !== id),
        alunos: d.alunos.filter((a) => a.turmaId !== id),
        registros: d.registros.filter((r) => r.turmaId !== id),
        observacoesPeriodo: d.observacoesPeriodo.filter((o) => o.turmaId !== id),
      }))
    }
    patchUi({ turmaId: null })
    notify('Turma excluída.')
  }

  // ---------- ações: alunos ----------
  function adicionarAluno(nome, matricula, turmaId) {
    const dono = firebaseAtivo ? (turmaAtual(turmaId) || {}).professorUid || meuUid : null
    if (firebaseAtivo) {
      cloud.adicionarAluno(nome, matricula, turmaId, dono).catch(avisarErro)
    } else {
      setData((d) => ({ ...d, alunos: [...d.alunos, criarAluno(nome, matricula, turmaId)] }))
    }
    notify('Aluno adicionado.')
  }
  function importarAlunos(rows, turmaId) {
    const dono = firebaseAtivo ? (turmaAtual(turmaId) || {}).professorUid || meuUid : null
    if (firebaseAtivo) {
      cloud.importarAlunos(rows, turmaId, dono).catch(avisarErro)
    } else {
      setData((d) => ({
        ...d,
        alunos: [...d.alunos, ...rows.filter((r) => r.nome.trim()).map((r) => criarAluno(r.nome.trim(), r.matricula.trim(), turmaId))],
      }))
    }
    notify(`${rows.length} aluno(s) importado(s).`)
  }
  function excluirAluno(id) {
    if (firebaseAtivo) {
      cloud.excluirAluno(id).catch(avisarErro)
    } else {
      setData((d) => ({ ...d, alunos: d.alunos.filter((a) => a.id !== id) }))
    }
    notify('Aluno excluído.')
  }
  function moverAluno(alunoId, novaTurmaId) {
    const aluno = data.alunos.find((a) => a.id === alunoId)
    if (!aluno || aluno.turmaId === novaTurmaId) return
    if (firebaseAtivo) {
      const novoDono = (turmaAtual(novaTurmaId) || {}).professorUid || meuUid
      cloud.moverAluno(aluno, novaTurmaId, novoDono).catch(avisarErro)
    } else {
      setData((d) => ({
        ...d,
        alunos: d.alunos.map((a) => {
          if (a.id !== alunoId) return a
          const origemId = a.turmaOrigemId || a.turmaId
          const historico = a.historicoTurmas || [{ turmaId: a.turmaId, data: new Date().toISOString() }]
          return {
            ...a,
            turmaOrigemId: origemId,
            turmaId: novaTurmaId,
            historicoTurmas: [...historico, { turmaId: novaTurmaId, data: new Date().toISOString() }],
          }
        }),
      }))
    }
    notify('Aluno movido de turma.')
  }

  // ---------- ações: registros (ocorrências) ----------
  function salvarRegistro(reg) {
    const dono = firebaseAtivo ? (turmaAtual(reg.turmaId) || {}).professorUid || meuUid : null
    const regCompleto = { ...reg, lancadoPor: (perfil && perfil.email) || '' }
    if (firebaseAtivo) {
      cloud.salvarRegistro(regCompleto, dono).catch(avisarErro)
    } else {
      setData((d) => ({ ...d, registros: [...d.registros, { id: uid('reg'), ...regCompleto }] }))
    }
    notify('Registro salvo.')
  }
  function salvarRegistrosEmLote(alunoIds, base) {
    const dono = firebaseAtivo ? (turmaAtual(base.turmaId) || {}).professorUid || meuUid : null
    const baseCompleta = { ...base, lancadoPor: (perfil && perfil.email) || '' }
    if (firebaseAtivo) {
      cloud.salvarRegistrosEmLote(alunoIds, baseCompleta, dono).catch(avisarErro)
    } else {
      setData((d) => ({
        ...d,
        registros: [...d.registros, ...alunoIds.map((alunoId) => ({ id: uid('reg'), alunoId, ...baseCompleta }))],
      }))
    }
    notify(`Registro aplicado a ${alunoIds.length} aluno(s).`)
  }
  function excluirRegistro(id) {
    if (firebaseAtivo) {
      cloud.excluirRegistro(id).catch(avisarErro)
    } else {
      setData((d) => ({ ...d, registros: d.registros.filter((r) => r.id !== id) }))
    }
    notify('Registro excluído.')
  }
  function salvarObservacoes(chave, observacoes, outros) {
    const existente = data.observacoesPeriodo.find(
      (o) => o.alunoId === chave.alunoId && o.turmaId === chave.turmaId && o.periodo === chave.periodo && o.ano === chave.ano
    )
    if (firebaseAtivo) {
      const dono = (turmaAtual(chave.turmaId) || {}).professorUid || meuUid
      cloud.salvarObservacoes(chave, existente ? existente.id : null, observacoes, outros, dono).catch(avisarErro)
    } else {
      setData((d) => {
        const lista = existente
          ? d.observacoesPeriodo.map((o) => (o.id === existente.id ? { ...o, observacoes, outros } : o))
          : [...d.observacoesPeriodo, { id: uid('obs'), ...chave, observacoes, outros }]
        return { ...d, observacoesPeriodo: lista }
      })
    }
    notify('Observações salvas.')
  }

  function salvarPlano(chave, planoPontos) {
    const existente = data.observacoesPeriodo.find(
      (o) => o.alunoId === chave.alunoId && o.turmaId === chave.turmaId && o.periodo === chave.periodo && o.ano === chave.ano
    )
    if (firebaseAtivo) {
      const dono = (turmaAtual(chave.turmaId) || {}).professorUid || meuUid
      cloud.salvarPlano(chave, existente ? existente.id : null, planoPontos, dono).catch(avisarErro)
    } else {
      setData((d) => ({
        ...d,
        observacoesPeriodo: existente
          ? d.observacoesPeriodo.map((o) => (o.id === existente.id ? { ...o, planoPontos } : o))
          : [...d.observacoesPeriodo, { id: uid('obs'), ...chave, observacoes: [], outros: '', planoPontos }],
      }))
    }
    notify('Recuperação salva.')
  }
  function salvarFechamento(turmaId, chave, dataFech) {
    const turma = turmaAtual(turmaId)
    if (firebaseAtivo) {
      cloud.salvarFechamento(turma, chave, dataFech).catch(avisarErro)
    } else {
      setData((d) => ({
        ...d,
        turmas: d.turmas.map((t) => (t.id === turmaId ? { ...t, fechamentos: { ...(t.fechamentos || {}), [chave]: dataFech } } : t)),
      }))
    }
    notify(dataFech ? 'Data de fechamento salva.' : 'Fechamento removido.')
  }

  // ---------- ações: critérios/situações (somente mestre) ----------
  function salvarSituacao(situacao, codigoOriginal) {
    if (firebaseAtivo) {
      cloud.salvarSituacao(data.situacoes, situacao, codigoOriginal).catch(avisarErro)
    } else {
      setData((d) => {
        const existe = codigoOriginal && d.situacoes.some((s) => s.codigo === codigoOriginal)
        const situacoes = existe ? d.situacoes.map((s) => (s.codigo === codigoOriginal ? situacao : s)) : [...d.situacoes, situacao]
        return { ...d, situacoes }
      })
    }
    notify('Situação salva.')
  }
  function excluirSituacao(codigo) {
    if (firebaseAtivo) {
      cloud.excluirSituacao(data.situacoes, codigo).catch(avisarErro)
    } else {
      setData((d) => ({ ...d, situacoes: d.situacoes.filter((s) => s.codigo !== codigo) }))
    }
    notify('Situação excluída.')
  }
  function restaurarSituacoesPadrao() {
    if (firebaseAtivo) {
      cloud.restaurarSituacoesPadrao().catch(avisarErro)
    } else {
      setData((d) => ({ ...d, situacoes: JSON.parse(JSON.stringify(SITUACOES_PADRAO)) }))
    }
    notify('Tabela restaurada.')
  }

  // ---------- backup ----------
  async function encerrarAno(itens, ano) {
    try {
      if (firebaseAtivo) {
        await cloud.encerrarAno(itens)
      } else {
        const fora = new Set(Object.values(itens).flat().map((x) => x.id))
        const fica = (x) => !fora.has(x.id)
        setData((d) => ({
          ...d,
          turmas: d.turmas.filter(fica),
          alunos: d.alunos.filter(fica),
          registros: d.registros.filter(fica),
          observacoesPeriodo: d.observacoesPeriodo.filter(fica),
        }))
      }
      patchUi({ turmaId: null, relTurmaId: null, relAlunoId: null })
      notify(`Ano letivo ${ano} encerrado.`)
      return true
    } catch (err) {
      console.error(err)
      return false
    }
  }
  function exportarBackup(rotulo) {
    downloadJSON(`backup_raac_${typeof rotulo === 'string' ? rotulo + '_' : ''}${carimbo()}.json`, data)
    notify('Backup baixado.')
  }
  function restaurarBackup(novoEstado) {
    if (firebaseAtivo) {
      notify('Restaurando backup no Firestore…')
      cloud
        .restaurarBackupNoFirestore(novoEstado, meuUid, perfil && perfil.role === 'mestre')
        .then(() => notify('Backup restaurado.'))
        .catch(avisarErro)
    } else {
      setData(novoEstado)
      notify('Backup restaurado.')
    }
  }

  // ---------- dados de exemplo (tela Painel, quando vazia) ----------
  function carregarDemo() {
    const turmaId = uid('turma')
    const ano = String(Math.max(2027, Number(anoAtual)))
    const professorNome = (perfil && perfil.email) || 'Jorge Lima Cardoso'
    const nomes = [
      'Ana Beatriz Souza',
      'Carlos Eduardo Lima',
      'Débora Fernandes',
      'Eduardo Matos',
      'Fernanda Ribeiro',
      'Gustavo Henrique Alves',
    ]
    const alunosNovos = nomes.map((n, i) => criarAluno(n, String(20270001 + i), turmaId))
    const porNome = Object.fromEntries(alunosNovos.map((a) => [a.nome, a]))
    const addReg = (nome, codigo, observacao) => {
      const sit = SITUACOES_PADRAO.find((s) => s.codigo === codigo)
      return {
        id: uid('reg'),
        alunoId: porNome[nome].id,
        turmaId,
        periodo: PERIODOS[0],
        ano,
        criterio: sit.criterio,
        situacaoCodigo: sit.codigo,
        situacaoLabel: sit.label,
        desconto: sit.desconto,
        data: new Date().toISOString().slice(0, 10),
        observacao,
        lancadoPor: professorNome,
      }
    }
    const registrosNovos = [
      addReg('Carlos Eduardo Lima', '2.1', 'Chegou 15 minutos atrasado.'),
      addReg('Débora Fernandes', '1.2', 'Não entregou a atividade de fixação.'),
      addReg('Débora Fernandes', '3.2', 'Veio sem o uniforme completo.'),
      addReg('Eduardo Matos', '4.1', 'Usou o celular durante a explicação.'),
      addReg('Fernanda Ribeiro', '1.2', 'Não entregou 2 atividades.'),
      addReg('Fernanda Ribeiro', '3.1', 'Discussão com colega em sala.'),
      addReg('Fernanda Ribeiro', '2.1', 'Chegou atrasada.'),
    ]
    const turma = { id: turmaId, nome: '2º ADM 201', disciplina: 'Gestão de Pessoas', professor: professorNome, ano }

    if (firebaseAtivo) {
      cloud.carregarDemoNoFirestore(turma, alunosNovos, registrosNovos, meuUid).catch(avisarErro)
    } else {
      setData((d) => ({
        ...d,
        turmas: [...d.turmas, turma],
        alunos: [...d.alunos, ...alunosNovos],
        registros: [...d.registros, ...registrosNovos],
      }))
    }
    patchUi({ ano, turmaId })
    notify('Dados de exemplo carregados.')
  }

  const alunosDaTurma = useMemo(() => {
    const map = {}
    data.turmas.forEach((t) => {
      map[t.id] = data.alunos.filter((a) => a.turmaId === t.id).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    })
    return map
  }, [data.turmas, data.alunos])

  const actions = {
    notify,
    criarTurma,
    editarTurma,
    excluirTurma,
    adicionarAluno,
    importarAlunos,
    excluirAluno,
    moverAluno,
    salvarRegistro,
    salvarRegistrosEmLote,
    excluirRegistro,
    salvarObservacoes,
    salvarPlano,
    salvarFechamento,
    salvarSituacao,
    excluirSituacao,
    restaurarSituacoesPadrao,
    exportarBackup,
    encerrarAno,
    restaurarBackup,
    carregarDemo,
  }

  const MENU = [
    { id: 'dashboard', label: 'Painel', icon: '◧' },
    { id: 'turmas', label: 'Cadastro de Turma', icon: '▤' },
    { id: 'avaliacao', label: 'Avaliação RAAC', icon: '✎' },
    { id: 'folhas', label: 'Folhas Individuais', icon: '🖶' },
    { id: 'relatorios', label: 'Relatórios', icon: '▦' },
    { id: 'materiais', label: 'Materiais de Apoio', icon: '▶' },
    { id: 'criterios', label: 'Critérios & Config.', icon: '⚙' },
    { id: 'backup', label: 'Backup', icon: '⭳' },
    ...(perfil && perfil.role === 'mestre' ? [{ id: 'usuarios', label: 'Usuários', icon: '☺' }] : []),
  ]

  if (firebaseAtivo && user === undefined) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
        Verificando sessão…
      </div>
    )
  }
  if (firebaseAtivo && user === null) {
    return <Login />
  }
  if (firebaseAtivo && perfil && !liberado) {
    return <AguardandoAcesso perfil={perfil} />
  }
  if (erroConexao) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="card" style={{ maxWidth: 480, textAlign: 'center' }}>
          <h2>Não foi possível conectar</h2>
          <p style={{ color: 'var(--text-secondary)', margin: '10px 0' }}>{erroConexao}</p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>
            Tentar novamente
          </button>{' '}
          <button className="btn btn-ghost" onClick={sair}>
            Sair
          </button>
        </div>
      </div>
    )
  }

  if (carregando || (firebaseAtivo && !perfil)) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
        Conectando ao banco de dados…
      </div>
    )
  }
  return (
    <>
      <div id="topbar">
        <button id="hamburger" aria-label="Abrir menu" onClick={() => patchUi({ sidebarOpen: true })}>
          ☰
        </button>
        <span className="brand-title">RAAC</span>
      </div>
      <div id="overlay" className={ui.sidebarOpen ? 'show' : ''} onClick={() => patchUi({ sidebarOpen: false })} />

      <div id="shell">
        <Sidebar menu={MENU} ui={ui} patchUi={patchUi} perfil={perfil} onSair={firebaseAtivo ? sair : null} />
        <main id="content">
          <ProtecaoTela key={ui.view}>
          {ui.view === 'dashboard' && <Dashboard data={data} ui={ui} patchUi={patchUi} actions={actions} />}
          {ui.view === 'turmas' && (
            <Turmas data={data} ui={ui} patchUi={patchUi} actions={actions} alunosDaTurma={alunosDaTurma} />
          )}
          {ui.view === 'avaliacao' && (
            <Avaliacao data={data} ui={ui} patchUi={patchUi} actions={actions} alunosDaTurma={alunosDaTurma} />
          )}
          {ui.view === 'folhas' && <Folhas data={data} ui={ui} patchUi={patchUi} actions={actions} alunosDaTurma={alunosDaTurma} />}
          {ui.view === 'relatorios' && <Relatorios data={data} ui={ui} patchUi={patchUi} alunosDaTurma={alunosDaTurma} />}
          {ui.view === 'materiais' && <Materiais notify={notify} perfil={perfil} />}
          {ui.view === 'criterios' && <Criterios data={data} ui={ui} patchUi={patchUi} actions={actions} perfil={perfil} />}
          {ui.view === 'usuarios' && perfil && perfil.role === 'mestre' && <Usuarios perfil={perfil} turmas={data.turmas} notify={notify} />}
          {ui.view === 'backup' && <Backup data={data} actions={actions} perfil={perfil} />}
          </ProtecaoTela>
        </main>
      </div>

      {toast && <Toast message={toast} />}
    </>
  )
}

function AguardandoAcesso({ perfil }) {
  const bloqueado = perfil.role === 'bloqueado'
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div className="card" style={{ maxWidth: 440, textAlign: 'center' }}>
        <h2>{bloqueado ? 'Acesso bloqueado' : 'Aguardando liberação'}</h2>
        <p style={{ color: 'var(--text-secondary)', margin: '10px 0 16px' }}>
          {bloqueado
            ? 'Esta conta não tem acesso à plataforma. Fale com o administrador.'
            : 'Seu pedido de acesso foi registrado. Assim que o administrador liberar, a plataforma abre nesta tela.'}
        </p>
        <p style={{ fontSize: 13, marginBottom: 16 }}>{perfil.email}</p>
        <button className="btn btn-ghost" onClick={sair}>
          Entrar com outra conta
        </button>
      </div>
    </div>
  )
}
