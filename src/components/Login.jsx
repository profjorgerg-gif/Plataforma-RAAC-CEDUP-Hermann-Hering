import { useState } from 'react'
import { entrarComGoogle } from '../firebase'
import bandeira from '../assets/bandeira-sc.png'
import logo from '../assets/logo-cedup.jpeg'

const CRITERIOS_INICIO = [
  ['Responsabilidade', 'Material em ordem e atividades no prazo'],
  ['Assiduidade', 'Presença e pontualidade'],
  ['Atitude', 'Respeito às regras e às pessoas'],
  ['Comprometimento', 'Participação e foco nas aulas'],
]
const PASSOS = [
  ['Conhecer', 'O professor apresenta os critérios e entrega a folha individual.'],
  ['Registrar', 'Cada intercorrência é anotada na folha, com a ciência do aluno.'],
  ['Autoavaliar', 'O aluno avalia a própria conduta, e o professor marca o que ele tem que melhorar.'],
  ['Conferir', 'O aluno recebe a folha com a 1ª nota, confere e assina.'],
  ['Recuperar', 'Duas semanas para cumprir o Plano de Melhoria e alcançar uma nota melhor.'],
]

export default function Login() {
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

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
    <div className="inicio">
      <header className="ini-topo">
        <section className="ini-apresenta">
          <div className="ini-escola">
            <img src={bandeira} alt="Bandeira de Santa Catarina" />
            <img src={logo} alt="CEDUP Hermann Hering" />
            <div>
              <strong>CEDUP Hermann Hering</strong>
              <span>Centro de Educação Profissional</span>
            </div>
          </div>
          <h1>Plataforma RAAC</h1>
          <p className="ini-lema">
            Turmas, folhas individuais e materiais da autoavaliação do estudante: todos começam o trimestre com nota 10, e cada atitude conta.
          </p>
          <ul className="ini-criterios">
            {CRITERIOS_INICIO.map(([nome, texto]) => (
              <li key={nome}>
                <b aria-hidden="true">{nome[0]}</b>
                <div>
                  <strong>{nome}</strong>
                  <span>{texto}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="ini-entrar">
          <div className="ini-cartao">
            <h2>Entrar no sistema</h2>
            <p>Acesso dos professores, com conta Google. Não é preciso criar senha.</p>
            <button className="ini-google" type="button" onClick={onGoogle} disabled={enviando}>
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
            </svg>
              {enviando ? 'Entrando…' : 'Entrar com o Google'}
            </button>
            {erro && (
              <p role="alert" className="ini-erro">
                {erro}
              </p>
            )}
            <p className="ini-obs">No primeiro acesso, o administrador precisa liberar a entrada. A tela abre sozinha após a liberação.</p>
          </div>
        </section>
      </header>

      <section className="ini-passos">
        <h2>Como funciona em cada trimestre</h2>
        <ol>
          {PASSOS.map(([titulo, texto]) => (
            <li key={titulo}>
              <strong>{titulo}</strong>
              <span>{texto}</span>
            </li>
          ))}
        </ol>
      </section>

      <footer className="ini-rodape">
        <p>
          <strong>© 2026 JLC · Desenvolvido por Prof. Jorge Cardoso.</strong> Todos os direitos reservados.
        </p>
        <p>Plataforma didática desenvolvida para o CEDUP Hermann Hering.</p>
      </footer>
    </div>
  )
}

function mensagemErro(code) {
  if (code === 'auth/too-many-requests') return 'Muitas tentativas — aguarde um pouco e tente de novo.'
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return 'A janela do Google foi fechada antes de concluir.'
  if (code === 'auth/popup-blocked') return 'O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente de novo.'
  if (code === 'auth/operation-not-allowed') return 'O login com Google ainda não foi ativado no Firebase.'
  if (code === 'auth/unauthorized-domain') return 'Este endereço ainda não foi autorizado no Firebase (Authentication, Domínios autorizados).'
  if (code === 'auth/user-disabled') return 'Esta conta foi desativada.'
  if (code === 'auth/network-request-failed') return 'Sem conexão com a internet.'
  return 'Não foi possível entrar. Tente novamente.'
}
