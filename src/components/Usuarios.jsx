import { useEffect, useState } from 'react'
import { observarUsuarios, definirPapel, excluirUsuario } from '../cloudSync'
import { EMAIL_ADMIN } from '../firebaseConfig'

const PAPEIS = {
  pendente: ['Aguardando liberação', 'regular'],
  professor: ['Professor', 'bom'],
  mestre: ['Administrador', 'excelente'],
  bloqueado: ['Bloqueado', 'insuficiente'],
}
const ORDEM = ['pendente', 'mestre', 'professor', 'bloqueado']

export default function Usuarios({ perfil, turmas, notify }) {
  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState('')

  useEffect(() => observarUsuarios(setLista, () => setErro('Não foi possível ler a lista. Confira as regras de segurança no Firebase.')), [])

  function mudar(u, role, pergunta) {
    if (pergunta && !window.confirm(pergunta)) return
    definirPapel(u.uid, role)
      .then(() => notify('Acesso atualizado.'))
      .catch((e) => {
        console.error(e)
        notify('Não foi possível alterar este acesso.')
      })
  }

  // Cadastros antigos (criados pelo console) podem não ter e-mail nem nome.
  const email = (u) => String(u.email || (u.uid === perfil.uid ? perfil.email : '') || '')
  const nome = (u) => String(u.nomeCompleto || u.nome || email(u) || 'Conta sem e-mail registrado')
  function excluir(u) {
    const qtd = turmas.filter((t) => t.professorUid === u.uid).length
    const aviso = qtd ? ` As ${qtd} turma(s) dessa pessoa não são apagadas e só os administradores continuarão a vê-las.` : ''
    if (!window.confirm(`Excluir o cadastro de ${u.nome || email(u) || `código ${u.uid}`}?${aviso} Se a pessoa entrar de novo, precisará de nova liberação.`)) return
    excluirUsuario(u.uid)
      .then(() => notify('Usuário excluído.'))
      .catch((e) => {
        console.error(e)
        notify(e.code === 'permission-denied' ? 'O Firebase recusou. Publique as regras de segurança atualizadas.' : 'Não foi possível excluir este usuário.')
      })
  }

  const ordenada = (lista || []).slice().sort((a, b) => ORDEM.indexOf(a.role) - ORDEM.indexOf(b.role) || nome(a).localeCompare(nome(b), 'pt-BR'))

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Usuários</h1>
          <div className="sub">Libere, bloqueie ou exclua o acesso à plataforma</div>
        </div>
      </div>
      <div className="card">
        <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginBottom: 10 }}>
          O professor vê só as próprias turmas. O administrador vê todas e altera os critérios.
        </p>
        {erro && <p style={{ color: 'var(--insuficiente)' }}>{erro}</p>}
        {!erro && !lista && <p>Carregando…</p>}
        {ordenada.map((u) => {
          const [rotulo, cor] = PAPEIS[u.role] || PAPEIS.pendente
          const fixo = u.uid === perfil.uid || email(u).toLowerCase() === EMAIL_ADMIN
          return (
            <div className="student-row" key={u.uid} style={{ flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0 }}>
                <div className="student-name">{nome(u)}</div>
                <div className="student-mat">{email(u) || `Código ${u.uid}`}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <span className={`badge ${cor}`}>{rotulo}</span>
                {!fixo && u.role !== 'professor' && (
                  <button className="btn btn-sm btn-primary" onClick={() => mudar(u, 'professor')}>
                    {u.role === 'mestre' ? 'Tornar professor' : 'Liberar como professor'}
                  </button>
                )}
                {!fixo && u.role === 'professor' && (
                  <button className="btn btn-sm btn-ghost" onClick={() => mudar(u, 'mestre', `Tornar ${nome(u)} administrador? Essa pessoa verá todas as turmas e poderá liberar usuários.`)}>
                    Tornar administrador
                  </button>
                )}
                {!fixo && u.role !== 'bloqueado' && (
                  <button className="btn btn-sm btn-danger" onClick={() => mudar(u, 'bloqueado', `Bloquear o acesso de ${nome(u)}? As turmas dessa pessoa são mantidas.`)}>
                    Bloquear
                  </button>
                )}
                {!fixo && (
                  <button className="btn btn-sm btn-danger" onClick={() => excluir(u)}>
                    Excluir
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
