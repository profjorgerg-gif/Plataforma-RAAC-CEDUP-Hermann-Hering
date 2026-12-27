export default function Sidebar({ menu, ui, patchUi, perfil, meusDados, onMeusDados, onSair }) {
  return (
    <aside id="sidebar" className={ui.sidebarOpen ? 'open' : ''}>
      <div className="brand">
        <div className="brand-title">RAAC</div>
        <div className="brand-sub">
          Responsabilidade · Assiduidade
          <br />
          Atitude · Comprometimento
        </div>
      </div>
      <nav className="menu">
        {menu.map((m) => (
          <button
            key={m.id}
            className={`menu-item ${ui.view === m.id ? 'active' : ''}`}
            onClick={() => patchUi({ view: m.id, sidebarOpen: false })}
          >
            <span className="ic">{m.icon}</span>
            <span>{m.label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-foot">
        {perfil && (
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,.65)', marginBottom: 10, wordBreak: 'break-all' }}>
            {meusDados && <strong style={{ display: 'block', color: '#fff', wordBreak: 'normal' }}>{meusDados.nomeCompleto}</strong>}
            {perfil.email}
            <br />
            <span className="badge neutro" style={{ marginTop: 4 }}>
              {perfil.role === 'mestre' ? 'Administrador' : 'Professor'}
            </span>
          </div>
        )}
        <button className="exit-btn" style={{ marginBottom: 8 }} onClick={onMeusDados}>
          Meus dados
        </button>
        {onSair && (
          <button className="exit-btn" onClick={onSair}>
            🚪 Sair
          </button>
        )}
      </div>
    </aside>
  )
}
