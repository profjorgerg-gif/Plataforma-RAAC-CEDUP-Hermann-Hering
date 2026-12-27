import { useState } from 'react'
import { emailValido } from '../utils'

// Nome completo e e-mail institucional: pedidos uma única vez e usados em todas as turmas novas.
export default function MeusDados({ dados, turmas, notify, onSalvar, onCancelar, onSair }) {
  // quem já tem turma vê o nome e o e-mail que usou nela
  const modelo = turmas.find((t) => t.emailProfessor) || turmas[0] || {}
  const [nome, setNome] = useState(dados ? dados.nomeCompleto : modelo.professor || '')
  const [email, setEmail] = useState(dados ? dados.emailInstitucional : modelo.emailProfessor || '')
  const [levar, setLevar] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const diferentes = turmas.filter((t) => t.professor !== nome.trim() || (t.emailProfessor || '') !== email.trim()).length

  async function salvar(e) {
    e.preventDefault()
    if (nome.trim().split(/\s+/).length < 2) return notify('Informe o nome completo.')
    if (!emailValido(email.trim())) return notify('Confira o e-mail institucional.')
    setSalvando(true)
    await onSalvar({ nomeCompleto: nome.trim().replace(/\s+/g, ' '), emailInstitucional: email.trim() }, levar && diferentes > 0)
    setSalvando(false)
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <form noValidate className="card" style={{ maxWidth: 480, width: '100%' }} onSubmit={salvar}>
        <h2>{dados ? 'Meus dados' : 'Complete o seu cadastro'}</h2>
        <p style={{ color: 'var(--text-secondary)', margin: '8px 0 18px' }}>
          {dados ? 'Estes dados entram nas turmas novas e saem impressos nas folhas.' : 'Só no primeiro acesso. Estes dados entram sozinhos em todas as suas turmas e saem impressos nas folhas.'}
        </p>
        <div className="field">
          <label htmlFor="md-nome">Nome completo</label>
          <input id="md-nome" type="text" autoComplete="off" value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="md-email">E-mail institucional</label>
          <input id="md-email" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Recebe os pedidos de revisão da nota" />
        </div>
        {diferentes > 0 && (
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 16, fontWeight: 500 }}>
            <input type="checkbox" checked={levar} onChange={(e) => setLevar(e.target.checked)} />
            Atualizar também as turmas já cadastradas ({diferentes})
          </label>
        )}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" disabled={salvando}>
            {dados ? 'Salvar' : 'Salvar e continuar'}
          </button>
          {onCancelar ? (
            <button type="button" className="btn btn-ghost" onClick={onCancelar}>
              Cancelar
            </button>
          ) : (
            onSair && (
              <button type="button" className="btn btn-ghost" onClick={onSair}>
                Sair
              </button>
            )
          )}
        </div>
      </form>
    </div>
  )
}
