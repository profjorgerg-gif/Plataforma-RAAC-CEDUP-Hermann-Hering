import { useState } from 'react'
import { entrar, entrarComGoogle } from '../firebase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  // Os campos de e-mail e senha só existem depois do clique, e ficam travados
  // até receberem o foco: assim o navegador não os preenche ao abrir a página.
  const [comSenha, setComSenha] = useState(false)
  const [travado, setTravado] = useState({ email: true, senha: true })

  async function onSubmit(e) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await entrar(email.trim(), senha)
    } catch (err) {
      setErro(mensagemErro(err.code))
    } finally {
      setEnviando(false)
    }
  }

  async function onGoogle() {
    setErro('')
    setEnviando(true)
    try {
      await entrarComGoogle()
    } catch (err) {
      setErro(mensagemErro(err.code))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <form className="card" style={{ maxWidth: 380, width: '100%' }} onSubmit={onSubmit} autoComplete="off">
        <h1 style={{ fontSize: 22, marginBottom: 4 }}>RAAC</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginBottom: 20 }}>
          Entre com sua conta Google. No primeiro acesso, o administrador precisa liberar a entrada.
        </p>
        <button className="btn btn-ghost" type="button" onClick={onGoogle} disabled={enviando} style={{ width: '100%', justifyContent: 'center', gap: 10, padding: '11px 16px' }}>
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          Entrar com o Google
        </button>
        {erro && (
          <p style={{ color: 'var(--insuficiente)', fontSize: 13, margin: '12px 0' }}>{erro}</p>
        )}
        {!comSenha ? (
          <button
            type="button"
            onClick={() => setComSenha(true)}
            style={{ display: 'block', margin: '16px auto 0', background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: 13, textDecoration: 'underline' }}
          >
            Entrar com e-mail e senha
          </button>
        ) : (
          <div style={{ marginTop: 18 }}>
            <div className="field">
              <label htmlFor="login-email">E-mail</label>
              <input
                id="login-email"
                type="text"
                inputMode="email"
                autoComplete="off"
                readOnly={travado.email}
                onFocus={() => setTravado((t) => ({ ...t, email: false }))}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="login-senha">Senha</label>
              <input
                id="login-senha"
                type="password"
                autoComplete="new-password"
                readOnly={travado.senha}
                onFocus={() => setTravado((t) => ({ ...t, senha: false }))}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
              />
            </div>
            <button className="btn btn-primary" type="submit" disabled={enviando} style={{ width: '100%', justifyContent: 'center' }}>
              {enviando ? 'Entrando…' : 'Entrar'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

function mensagemErro(code) {
  if (code === 'auth/invalid-email') return 'E-mail inválido.'
  if (code === 'auth/user-not-found' || code === 'auth/invalid-credential') return 'E-mail ou senha incorretos.'
  if (code === 'auth/wrong-password') return 'E-mail ou senha incorretos.'
  if (code === 'auth/too-many-requests') return 'Muitas tentativas — aguarde um pouco e tente de novo.'
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return 'A janela do Google foi fechada antes de concluir.'
  if (code === 'auth/popup-blocked') return 'O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente de novo.'
  if (code === 'auth/operation-not-allowed') return 'O login com Google ainda não foi ativado no Firebase.'
  if (code === 'auth/unauthorized-domain') return 'Este endereço ainda não foi autorizado no Firebase (Authentication, Domínios autorizados).'
  if (code === 'auth/user-disabled') return 'Esta conta foi desativada.'
  if (code === 'auth/network-request-failed') return 'Sem conexão com a internet.'
  return 'Não foi possível entrar. Tente novamente.'
}
