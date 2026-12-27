import { Component } from 'react'

// Se uma tela falhar, mostra um aviso no lugar dela e mantém o menu funcionando,
// em vez de deixar a página inteira em branco. A "key" no App reinicia a cada tela.
export default class ProtecaoTela extends Component {
  state = { erro: null }
  static getDerivedStateFromError(erro) {
    return { erro }
  }
  componentDidCatch(erro) {
    console.error(erro)
  }
  render() {
    if (!this.state.erro) return this.props.children
    return (
      <div className="card empty">
        <h3>Não foi possível abrir esta tela</h3>
        <p>Escolha outra opção no menu. Se o erro continuar, informe a mensagem abaixo ao suporte.</p>
        <p style={{ fontSize: 12.5, marginTop: 10 }}>{String(this.state.erro.message || this.state.erro)}</p>
      </div>
    )
  }
}
