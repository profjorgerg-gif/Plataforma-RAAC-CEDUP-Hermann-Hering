import { EMAIL_ADMIN } from '../firebaseConfig'

const pasta = `${import.meta.env.BASE_URL}materiais/`
const MANUAL = 'raac-manual-do-professor.pdf'

// Arquivos em public/materiais. Para trocar um material, substitua o arquivo com o mesmo nome.
// A apresentação e o vídeo "geral" não trazem o nome nem o e-mail do Prof. Jorge: são os dos demais professores.
export default function Materiais({ notify, perfil }) {
  const geral = Boolean(perfil) && String(perfil.email || '').toLowerCase() !== EMAIL_ADMIN
  const VIDEO = geral ? 'raac-video-resumo-geral.mp4' : 'raac-video-resumo.mp4'
  const SLIDES = geral ? 'raac-apresentacao-geral.pptx' : 'raac-apresentacao.pptx'
  const linkVideo = new URL(pasta + VIDEO, window.location.href).href

  function copiarLink() {
    navigator.clipboard
      .writeText(linkVideo)
      .then(() => notify('Link do vídeo copiado.'))
      .catch(() => window.prompt('Copie o link do vídeo:', linkVideo))
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Materiais de Apoio</h1>
          <div className="sub">Manual do Professor, apresentação para a sala e vídeo para o Classroom</div>
        </div>
      </div>
      <div className="card mat-manual">
        <img src={`${pasta}raac-manual-do-professor.jpg`} alt="Capa do Manual do Professor" />
        <div>
          <h3>Manual do Professor</h3>
          <p className="mat-texto">
            Passo a passo completo: regras da nota, calendário do trimestre, uso da folha individual, cálculo da nota, cadastro das turmas e calendário, dúvidas
            frequentes.
          </p>
          <div className="mat-botoes">
            <a className="btn btn-primary" href={pasta + MANUAL} download="RAAC - Manual do Professor.pdf">
              ⭳ Baixar manual (PDF)
            </a>
            <a className="btn btn-ghost" href={pasta + MANUAL} target="_blank" rel="noreferrer">
              Abrir
            </a>
          </div>
        </div>
      </div>
      <div className="grid cols-2">
        <div className="card">
          <img className="mat-previa" src={`${pasta}${geral ? 'raac-apresentacao-geral' : 'raac-apresentacao'}.jpg`} alt="Primeiro slide da apresentação RAAC 2027" />
          <h3>Apresentação para a sala de aula</h3>
          <p className="mat-texto">PowerPoint com 20 slides, exercício para a turma e roteiro de fala nas anotações de cada slide.{geral && ' Escreva a sua disciplina e o seu nome no slide 1 e o seu e-mail no slide 18.'}</p>
          <div className="mat-botoes">
            <a className="btn btn-primary" href={pasta + SLIDES} download="RAAC - Apresentação para a turma.pptx">
              ⭳ Baixar PowerPoint
            </a>
          </div>
        </div>
        <div className="card">
          <video className="mat-previa" controls preload="none" playsInline poster={`${pasta}raac-video-resumo.jpg`} src={pasta + VIDEO} />
          <h3>Vídeo-resumo para o aluno</h3>
          <p className="mat-texto">Vídeo narrado e com legendas, para publicar no Classroom. O link abre sem precisar de login.</p>
          <div className="mat-botoes">
            <a className="btn btn-primary" href={pasta + VIDEO} download="RAAC - Vídeo-resumo para o aluno.mp4">
              ⭳ Baixar vídeo
            </a>
            <button className="btn btn-ghost" onClick={copiarLink}>
              Copiar link
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
