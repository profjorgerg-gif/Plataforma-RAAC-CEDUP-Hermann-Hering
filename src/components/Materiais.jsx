const pasta = `${import.meta.env.BASE_URL}materiais/`
const VIDEO = 'raac-video-resumo.mp4'
const SLIDES = 'raac-apresentacao.pptx'

// Arquivos em public/materiais. Para trocar um material, substitua o arquivo com o mesmo nome.
export default function Materiais({ notify }) {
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
          <div className="sub">Para explicar a RAAC em sala e publicar no Classroom</div>
        </div>
      </div>
      <div className="grid cols-2">
        <div className="card">
          <img className="mat-previa" src={`${pasta}raac-apresentacao.jpg`} alt="Primeiro slide da apresentação RAAC 2027" />
          <h3>Apresentação para a sala de aula</h3>
          <p className="mat-texto">PowerPoint com 15 slides, exercício para a turma e roteiro de fala nas anotações de cada slide.</p>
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
