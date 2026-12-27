import { useEffect, useMemo, useRef, useState } from 'react'
import { loadState, saveState, estadoInicial } from './dataStore'
import { firebaseAtivo, aoMudarAutenticacao, sair } from './firebase'
import * as cloud from './cloudSync'
import { SITUACOES_PADRAO, PERIODOS } from './situacoesPadrao'
import { uid, criarAluno, downloadJSON, carimbo, anoLetivo } from './utils'

import Login from './components/Login.jsx'
import Sidebar from './components/Sidebar.jsx'
import Dashboard from './components/Dashboard.jsx'
import Turmas from './components/Turmas.jsx'
import Calendario from './components/Calendario.jsx'
import Folhas from './components/Folhas.jsx'
import Criterios from './components/Criterios.jsx'
import Backup from './components/Backup.jsx'
import Usuarios from './components/Usuarios.jsx'
import ProtecaoTela from './components/ProtecaoTela.jsx'
import Materiais from './components/Materiais.jsx'
import MeusDados from './components/MeusDados.jsx'
import Toast from './components/Toast.jsx'

const anoAtual = anoLetivo()

// Cópia do nome e do e-mail do professor neste navegador, usada se o banco ainda não os aceitar.
const chaveDados = (uidConta) => `raac_meus_dados_${uidConta || 'local'}`
function lerDadosLocais(uidConta) {
  try {
    return JSON.parse(localStorage.getItem(chaveDados(uidConta))) || null
  } catch {
    return null
  }
}
function guardarDadosLocais(uidConta, dados) {
  try {
    if (dados) localStorage.setItem(chaveDados(uidConta), JSON.stringify(dados))
    else localStorage.removeItem(chaveDados(uidConta))
  } catch {
    // sem armazenamento no navegador
  }
}

// Cada conta volta no último trimestre usado, para não gerar a folha do período errado.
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
    sidebarOpen: false,
  })
  const [dadosLocais, setDadosLocais] = useState(null)
  const [editandoDados, setEditandoDados] = useState(false)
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
    setEditandoDados(false)
    setDadosLocais(lerDadosLocais(user && user.uid))
    setErroConexao(null)
    setData(estadoInicial())
    setUi((u) => ({ ...u, view: 'dashboard', turmaId: null, sidebarOpen: false, ...lerPeriodo(user && user.uid) }))
    if (!user) return
    let unsub
    let cancelado = false
    cloud
      .observarPerfil(
        user,
        (p) => !cancelado && setPerfil((a) => (a && Object.keys(p).every((k) => a[k] === p[k]) ? a : p)),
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
  }, [perfil && perfil.uid, perfil && perfil.role])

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

  // ---------- nome e e-mail do professor ----------
  const naNuvem = Boolean(perfil && perfil.nomeCompleto && perfil.emailInstitucional)
  const meusDados = naNuvem ? { nomeCompleto: perfil.nomeCompleto, emailInstitucional: perfil.emailInstitucional } : dadosLocais
  const minhasTurmas = data.turmas.filter((t) => !firebaseAtivo || t.professorUid === meuUid)

  // Guardado só no navegador: tenta levar para o banco quando ele passar a aceitar.
  useEffect(() => {
    if (!firebaseAtivo || !liberado || naNuvem || !dadosLocais) return
    cloud.salvarMeusDados(meuUid, dadosLocais).then(() => guardarDadosLocais(meuUid, null)).catch(() => {})
  }, [meuUid, liberado, naNuvem])

  async function salvarMeusDados(novos, atualizarTurmas) {
    let soLocal = !firebaseAtivo
    if (firebaseAtivo) {
      try {
        await cloud.salvarMeusDados(meuUid, novos)
        guardarDadosLocais(meuUid, null)
      } catch (err) {
        if (err.code !== 'permission-denied') return avisarErro(err)
        soLocal = true
      }
    }
    if (soLocal) guardarDadosLocais(meuUid, novos)
    setDadosLocais(novos)
    if (atualizarTurmas) {
      const alvo = { professor: novos.nomeCompleto, emailProfessor: novos.emailInstitucional }
      const ids = minhasTurmas.map((t) => t.id)
      if (firebaseAtivo) cloud.atualizarProfessorNasTurmas(ids, alvo).catch(avisarErro)
      else setData((d) => ({ ...d, turmas: d.turmas.map((t) => ({ ...t, ...alvo })) }))
    }
    setEditandoDados(false)
    notify(soLocal && firebaseAtivo ? 'Dados salvos só neste navegador.' : 'Dados salvos.')
  }

  // ---------- ações: turmas ----------
  function criarTurma({ nome, disciplina, professor, emailProfessor, ano }, alunos = []) {
    const rows = alunos.filter((r) => r.nome.trim())
    if (firebaseAtivo) {
      cloud.criarTurma({ nome, disciplina, professor, emailProfessor, ano }, meuUid, rows).catch(avisarErro)
    } else {
      const id = uid('turma')
      setData((d) => ({
        ...d,
        alunos: [...d.alunos, ...rows.map((r) => criarAluno(r.nome.trim(), r.matricula.trim(), id))],
        turmas: [...d.turmas, { id, nome, disciplina: disciplina || '—', professor, emailProfessor: emailProfessor || '', ano: ano || anoAtual }],
      }))
    }
    notify(rows.length ? `Turma criada com ${rows.length} aluno(s).` : 'Turma criada.')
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
  // Aluno com outro tipo de avaliação: continua na turma, mas a folha não é impressa.
  function marcarSemFolha(id, semFolha) {
    if (firebaseAtivo) {
      cloud.marcarSemFolha(id, semFolha).catch(avisarErro)
    } else {
      setData((d) => ({ ...d, alunos: d.alunos.map((a) => (a.id === id ? { ...a, semFolha } : a)) }))
    }
    notify(semFolha ? 'A folha deste aluno não será impressa.' : 'O aluno voltou para a RAAC.')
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
  function salvarCalendario(ano, datas) {
    const calendario = { ...(data.calendario || {}), [ano]: datas }
    if (firebaseAtivo) {
      cloud.salvarCalendario(calendario).catch(avisarErro)
    } else {
      setData((d) => ({ ...d, calendario }))
    }
    notify('Calendário salvo.')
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
      patchUi({ turmaId: null })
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
    const professorNome = (meusDados && meusDados.nomeCompleto) || (perfil && perfil.email) || 'Jorge Lima Cardoso'
    const nomes = [
      'Ana Beatriz Souza',
      'Carlos Eduardo Lima',
      'Débora Fernandes',
      'Eduardo Matos',
      'Fernanda Ribeiro',
      'Gustavo Henrique Alves',
    ]
    const alunosNovos = nomes.map((n, i) => criarAluno(n, String(20270001 + i), turmaId))
    const turma = { id: turmaId, nome: '2º ADM 201', disciplina: 'Gestão de Pessoas', professor: professorNome, ano }

    if (firebaseAtivo) {
      cloud.carregarDemoNoFirestore(turma, alunosNovos, meuUid).catch(avisarErro)
    } else {
      setData((d) => ({
        ...d,
        turmas: [...d.turmas, turma],
        alunos: [...d.alunos, ...alunosNovos],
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
    marcarSemFolha,
    salvarSituacao,
    excluirSituacao,
    restaurarSituacoesPadrao,
    salvarCalendario,
    exportarBackup,
    encerrarAno,
    restaurarBackup,
    carregarDemo,
  }

  const MENU = [
    { id: 'dashboard', label: 'Painel', icon: '◧' },
    { id: 'turmas', label: 'Cadastro de Turma', icon: '▤' },
    { id: 'calendario', label: 'Calendário Letivo', icon: '▦' },
    { id: 'folhas', label: 'Folhas Individuais', icon: '🖶' },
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
  // Primeiro acesso depois da liberação: nome e e-mail, uma única vez.
  if ((firebaseAtivo && !meusDados) || editandoDados) {
    return (
      <>
        <MeusDados
          dados={meusDados}
          turmas={minhasTurmas}
          notify={notify}
          onSalvar={salvarMeusDados}
          onCancelar={meusDados || !firebaseAtivo ? () => setEditandoDados(false) : null}
          onSair={firebaseAtivo ? sair : null}
        />
        {toast && <Toast message={toast} />}
      </>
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
        <Sidebar menu={MENU} ui={ui} patchUi={patchUi} perfil={perfil} meusDados={meusDados} onMeusDados={() => setEditandoDados(true)} onSair={firebaseAtivo ? sair : null} />
        <main id="content">
          <ProtecaoTela key={ui.view}>
          {ui.view === 'dashboard' && <Dashboard data={data} ui={ui} patchUi={patchUi} actions={actions} />}
          {ui.view === 'turmas' && (
            <Turmas data={data} ui={ui} patchUi={patchUi} actions={actions} alunosDaTurma={alunosDaTurma} meusDados={meusDados} />
          )}
          {ui.view === 'calendario' && <Calendario data={data} ui={ui} patchUi={patchUi} actions={actions} perfil={perfil} />}
          {ui.view === 'folhas' && <Folhas data={data} ui={ui} patchUi={patchUi} actions={actions} alunosDaTurma={alunosDaTurma} />}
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
