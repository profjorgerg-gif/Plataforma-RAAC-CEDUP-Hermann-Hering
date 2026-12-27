import { useState } from 'react'
import { PERIODOS } from '../situacoesPadrao'
import { avisosDoTrimestre, calendarioDoAno, datasDasEtapas, fmtData, sugerirFechamento } from '../utils'

const CAMPOS = [
  ['inicio', 'Início do trimestre'],
  ['fim', 'Fim do trimestre'],
  ['notas', 'Prazo das notas no Professor On-line'],
  ['fechamento', 'Fechamento da 1ª nota'],
]

// Datas da escola, iguais para todos os professores. Só o administrador altera.
export default function Calendario({ data, ui, patchUi, actions, perfil }) {
  const podeEditar = !perfil || perfil.role === 'mestre'
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Calendário Letivo</h1>
          <div className="sub">Datas dos trimestres, da 1ª nota e da recuperação</div>
        </div>
      </div>
      <div className="card">
        <div className="field" style={{ maxWidth: 140, marginBottom: 6 }}>
          <label htmlFor="cal-ano">Ano letivo</label>
          <input id="cal-ano" type="text" inputMode="numeric" value={ui.ano} onChange={(e) => patchUi({ ano: e.target.value || ui.ano })} />
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
          {podeEditar
            ? 'Preencha conforme o calendário da escola. A data de fechamento é sugerida 25 dias antes do prazo das notas (ou do fim do trimestre) e pode ser alterada.'
            : 'Datas definidas pelo administrador. Se alguma estiver errada ou em branco, fale com ele.'}
        </p>
        {!(data.calendario || {})[ui.ano] && Object.keys(calendarioDoAno(data, ui.ano)).length > 0 && (
          <p style={{ fontSize: 13, marginTop: 8 }}>
            Datas do Calendário Escolar {ui.ano} da SED/SC, sujeitas a alteração.{podeEditar && ' Confira com a escola e preencha o prazo das notas quando for divulgado.'}
          </p>
        )}
      </div>
      {/^\d{4}$/.test(ui.ano) && (
        <Ano key={ui.ano + JSON.stringify((data.calendario || {})[ui.ano] || {})} ano={ui.ano} salvo={calendarioDoAno(data, ui.ano)} actions={actions} podeEditar={podeEditar} />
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
      // a sugestão acompanha as datas enquanto a pessoa não escolher outra data
      if (['notas', 'fim'].includes(campo) && (!d[p].fechamento || d[p].fechamento === sugerirFechamento(d[p]))) t.fechamento = sugerirFechamento(t)
      return { ...d, [p]: t }
    })
  }

  return (
    <>
      {PERIODOS.map((p) => {
        const t = datas[p]
        const r = datasDasEtapas(t.fechamento)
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
                Entrega da 1ª nota e do plano: <strong>{fmtData(r.entrega1)}</strong>. Recuperação: 1ª semana até <strong>{fmtData(r.semana1)}</strong>, 2ª
                semana até <strong>{fmtData(r.semana2)}</strong>. Entrega da 2ª nota: a partir de <strong>{fmtData(r.entrega2)}</strong>.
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
