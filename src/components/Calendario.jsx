import { useState } from 'react'
import { PERIODOS } from '../situacoesPadrao'
import { avisosDoTrimestre, datasDaRecuperacao, fmtData, sugerirFechamento } from '../utils'

const CAMPOS = [
  ['inicio', 'Início do trimestre'],
  ['fim', 'Fim do trimestre'],
  ['notas', 'Prazo das notas no Professor On-line'],
  ['fechamento', 'Fechamento da RAAC'],
]

// Datas da escola, iguais para todos os professores. Só o administrador altera.
export default function Calendario({ data, ui, patchUi, actions, perfil }) {
  const podeEditar = !perfil || perfil.role === 'mestre'
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Calendário Letivo</h1>
          <div className="sub">Datas dos trimestres, do fechamento e da recuperação</div>
        </div>
      </div>
      <div className="card">
        <div className="field" style={{ maxWidth: 140, marginBottom: 6 }}>
          <label htmlFor="cal-ano">Ano letivo</label>
          <input id="cal-ano" type="text" inputMode="numeric" value={ui.ano} onChange={(e) => patchUi({ ano: e.target.value || ui.ano })} />
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
          {podeEditar
            ? 'Preencha conforme o calendário da escola. A data de fechamento é sugerida 18 dias antes do prazo das notas e pode ser alterada.'
            : 'Datas definidas pelo administrador. Se alguma estiver errada ou em branco, fale com ele.'}
        </p>
      </div>
      {/^\d{4}$/.test(ui.ano) && (
        <Ano key={ui.ano + JSON.stringify((data.calendario || {})[ui.ano] || {})} ano={ui.ano} salvo={(data.calendario || {})[ui.ano] || {}} actions={actions} podeEditar={podeEditar} />
      )}
    </>
  )
}

function Ano({ ano, salvo, actions, podeEditar }) {
  const inicial = Object.fromEntries(PERIODOS.map((p) => [p, { inicio: '', fim: '', notas: '', fechamento: '', ...(salvo[p] || {}) }]))
  const [datas, setDatas] = useState(inicial)
  const mudou = JSON.stringify(datas) !== JSON.stringify(inicial)

  function mudar(p, campo, valor) {
    setDatas((d) => {
      const t = { ...d[p], [campo]: valor }
      // a sugestão acompanha o prazo enquanto a pessoa não escolher outra data
      if (campo === 'notas' && (!d[p].fechamento || d[p].fechamento === sugerirFechamento(d[p].notas))) t.fechamento = sugerirFechamento(valor)
      return { ...d, [p]: t }
    })
  }

  return (
    <>
      {PERIODOS.map((p) => {
        const t = datas[p]
        const r = datasDaRecuperacao(t.fechamento)
        return (
          <div className="card" key={p}>
            <h3 style={{ marginBottom: 12 }}>{p}</h3>
            <div className="cal-campos">
              {CAMPOS.map(([campo, rotulo]) => (
                <div className="field" key={campo}>
                  <label htmlFor={`cal-${p}-${campo}`}>{rotulo}</label>
                  {podeEditar ? (
                    <input id={`cal-${p}-${campo}`} type="date" value={t[campo]} onChange={(e) => mudar(p, campo, e.target.value)} />
                  ) : (
                    <strong>{t[campo] ? fmtData(t[campo]) : 'A definir'}</strong>
                  )}
                </div>
              ))}
            </div>
            {r && (
              <p style={{ fontSize: 13.5 }}>
                Recuperação: 1ª semana até <strong>{fmtData(r.semana1)}</strong>, 2ª semana até <strong>{fmtData(r.semana2)}</strong>. Entrega das folhas a
                partir de <strong>{fmtData(r.entrega)}</strong>.
              </p>
            )}
            {avisosDoTrimestre(t).map((a) => (
              <p key={a} role="alert" style={{ fontSize: 13.5, color: 'var(--insuficiente)', marginTop: 6 }}>⚠ {a}</p>
            ))}
          </div>
        )
      })}
      {podeEditar && (
        <button className="btn btn-primary" disabled={!mudou} onClick={() => actions.salvarCalendario(ano, datas)}>
          Salvar calendário de {ano}
        </button>
      )}
    </>
  )
}
