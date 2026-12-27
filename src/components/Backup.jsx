import { useRef, useState } from 'react'
import { PERIODOS } from '../situacoesPadrao'
import { dadosDoAno, resultadoPeriodo, downloadCSV, carimbo } from '../utils'
import { sanitizeState } from '../dataStore'

export default function Backup({ data, actions, perfil }) {
  const inputRef = useRef(null)

  function onArquivo(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result)
        if (!parsed.turmas || !parsed.alunos) throw new Error('formato inválido')
        if (window.confirm('Isso substituirá todos os dados atuais pelos dados do backup. Continuar?')) {
          actions.restaurarBackup(sanitizeState(parsed))
        }
      } catch {
        actions.notify('Arquivo inválido.')
      }
    }
    reader.readAsText(file)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Backup</h1>
          <div className="sub">Exporte ou restaure os dados do sistema</div>
        </div>
      </div>
      <div className="grid cols-2">
        <div className="card">
          <h3>Exportar backup</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, margin: '8px 0 16px' }}>
            Gera um arquivo .json com todas as turmas, alunos, registros e critérios configurados.
          </p>
          <button className="btn btn-primary" onClick={() => actions.exportarBackup()}>
            ⭳ Baixar backup agora
          </button>
        </div>
        <div className="card">
          <h3>Restaurar backup</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, margin: '8px 0 16px' }}>
            Carrega um arquivo .json exportado anteriormente. Isso substitui os dados atuais,
            inclusive os do novo ano letivo.
          </p>
          <input type="file" accept="application/json" ref={inputRef} style={{ display: 'none' }} onChange={onArquivo} />
          <button className="btn btn-ghost" onClick={() => inputRef.current.click()}>
            ⭱ Selecionar arquivo
          </button>
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: 8 }}>Resumo atual</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
          {data.turmas.length} turma(s) · {data.alunos.length} aluno(s) · {data.registros.length} registro(s) de ocorrência
        </p>
      </div>
      <Encerramento data={data} actions={actions} perfil={perfil} />
    </>
  )
}

function Encerramento({ data, actions, perfil }) {
  const mestre = perfil && perfil.role === 'mestre'
  const meuUid = perfil ? perfil.uid : null
  const [escopo, setEscopo] = useState('minhas')
  const [anoEscolhido, setAnoEscolhido] = useState('')
  const [backupDe, setBackupDe] = useState(null) // os dados exatos que foram para o arquivo
  const [conferiu, setConferiu] = useState(false)
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState('') // '', 'apagando', 'erro'

  const dono = mestre && escopo === 'todas' ? null : meuUid
  const visiveis = data.turmas.filter((t) => !dono || t.professorUid === dono)
  const anos = [...new Set(visiveis.map((t) => String(t.ano)))].sort()
  const ano = anos.includes(anoEscolhido) ? anoEscolhido : anos[0]
  const itens = ano ? dadosDoAno(data, ano, dono) : null
  const backupOk = backupDe === data
  const frase = `ENCERRAR ${ano}`
  const pronto = backupOk && conferiu && texto.trim().toUpperCase() === frase && estado !== 'apagando'

  function recomecar() {
    setConferiu(false)
    setTexto('')
    setEstado('')
  }
  function baixarBackup() {
    actions.exportarBackup(`encerramento_${ano}`)
    setBackupDe(data)
    setConferiu(false)
    setEstado('')
  }
  function baixarNotas() {
    const linhas = itens.alunos
      .map((a) => ({ a, t: itens.turmas.find((t) => t.id === a.turmaId) }))
      .filter((x) => x.t)
      .sort((x, y) => x.t.nome.localeCompare(y.t.nome, 'pt-BR') || x.a.nome.localeCompare(y.a.nome, 'pt-BR'))
      .map(({ a, t }) => [
        t.nome,
        t.disciplina,
        t.professor,
        a.nome,
        a.matricula || '',
        ...PERIODOS.map((p) => resultadoPeriodo(data, a.id, t.id, p, String(ano)).notaFinal.toFixed(1).replace('.', ',')),
      ])
    downloadCSV(`notas_raac_${ano}_${carimbo()}.csv`, ['Turma', 'Disciplina', 'Professor(a)', 'Aluno', 'Matrícula', ...PERIODOS], linhas)
  }
  async function encerrar() {
    setEstado('apagando')
    const ok = await actions.encerrarAno(itens, ano)
    setBackupDe(null)
    setConferiu(false)
    setTexto('')
    setEstado(ok ? '' : 'erro')
  }

  return (
    <div className="card" style={{ borderColor: 'var(--insuficiente)' }}>
      <h3>Encerrar ano letivo</h3>
      <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, margin: '8px 0 16px' }}>
        Guarda um backup e apaga as turmas do ano, com alunos, registros e recuperações, para começar o próximo. Os critérios e os
        usuários são mantidos.
      </p>
      {estado === 'erro' && (
        <div className="alert-card">
          <h4>O encerramento não foi concluído</h4>
          <p style={{ fontSize: 13.5 }}>
            Parte dos dados pode já ter sido apagada. Guarde o primeiro backup, que está completo, verifique a conexão e repita os passos.
          </p>
        </div>
      )}
      {!itens ? (
        <>
          {mestre && <SeletorEscopo escopo={escopo} mudar={(v) => { setEscopo(v); recomecar() }} />}
          <p style={{ fontSize: 14 }}>Não há turmas para encerrar.</p>
        </>
      ) : (
        <>
          <div className="row">
            {mestre && <SeletorEscopo escopo={escopo} mudar={(v) => { setEscopo(v); recomecar() }} />}
            <div className="field" style={{ maxWidth: 200 }}>
              <label htmlFor="enc-ano">Ano a encerrar</label>
              <select id="enc-ano" value={ano} onChange={(e) => { setAnoEscolhido(e.target.value); recomecar() }}>
                {anos.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </div>
          </div>
          <p style={{ fontSize: 14, marginBottom: 16 }}>
            Serão apagados: <strong>{itens.turmas.length} turma(s), {itens.alunos.length} aluno(s) e {itens.registros.length} registro(s)</strong>
            {mestre && escopo === 'todas' && ', de todos os professores'}.
          </p>

          <p style={{ fontWeight: 600, fontSize: 14, marginBottom: 8 }}>1. Baixe os arquivos</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
            <button className="btn btn-primary" onClick={baixarBackup}>⭳ Backup geral (obrigatório)</button>
            <button className="btn btn-ghost" onClick={baixarNotas}>⭳ Notas finais em planilha</button>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 16 }}>
            {backupDe && !backupOk
              ? 'Os dados mudaram depois do backup. Baixe de novo.'
              : 'A planilha permite consultar as notas depois, sem restaurar o backup.'}
          </p>

          <p style={{ fontWeight: 600, fontSize: 14, marginBottom: 8 }}>2. Confirme</p>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12, color: 'var(--text)' }}>
            <input type="checkbox" checked={conferiu} disabled={!backupOk} onChange={(e) => setConferiu(e.target.checked)} />
            Conferi que o backup está salvo no computador
          </label>
          <div className="field" style={{ maxWidth: 300 }}>
            <label htmlFor="enc-frase">Digite {frase}</label>
            <input id="enc-frase" type="text" autoComplete="off" value={texto} disabled={!backupOk} onChange={(e) => setTexto(e.target.value)} />
          </div>
          <button className="btn btn-danger" disabled={!pronto} onClick={encerrar}>
            {estado === 'apagando' ? 'Encerrando…' : `Encerrar ${ano} e zerar`}
          </button>
        </>
      )}
    </div>
  )
}

function SeletorEscopo({ escopo, mudar }) {
  return (
    <div className="field" style={{ maxWidth: 340 }}>
      <label htmlFor="enc-escopo">Turmas</label>
      <select id="enc-escopo" value={escopo} onChange={(e) => mudar(e.target.value)}>
        <option value="minhas">Somente as minhas</option>
        <option value="todas">De todos os professores</option>
      </select>
    </div>
  )
}
