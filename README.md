# Plataforma RAAC

Cadastro das turmas e geração das Folhas Individuais da RAAC (Responsabilidade,
Assiduidade, Atitude e Comprometimento) do CEDUP Hermann Hering — React + Firebase.

## O que o sistema faz

- Primeiro acesso: o professor informa nome completo e e-mail institucional uma única vez (`usuarios/{uid}`)
- Turma nova a partir do PDF: nome da turma, disciplina e alunos vêm da lista; o professor vem do cadastro
  e o ano letivo, do calendário
- Inclusão, exclusão e troca de aluno de turma; aluno cujo plano individual (PEI) prevê outra avaliação fica na turma sem folha impressa
- Impressão por turma, com os dados do aluno e o e-mail do professor: 2 folhas por aluno,
  frente e verso. Folha do aluno (1ª nota; autoavaliação, compromissos do plano e 2ª nota) e folha do
  professor (recibo da 1ª etapa; registros da recuperação e recibo da 2ª etapa)
- Calendário letivo (2027 já preenchido em `src/calendarioPadrao.js`): datas dos trimestres, prazo das notas, fechamento e recuperação,
  que saem impressas nas folhas
- Tabela de critérios e descontos editável, impressa nas folhas
- Materiais de apoio: manual do professor, apresentação em PowerPoint, vídeo-resumo para o aluno e dois vídeos
  institucionais (plataforma e formulários, iguais para todos os perfis), em `public/materiais/`
  (os arquivos `-geral` não trazem nome nem e-mail e são mostrados aos demais professores)
- Encerramento do ano letivo: backup obrigatório e limpeza das turmas
- Backup manual (exportar/restaurar), no menu Backup

## Regras da nota (Portaria SED nº 874/2025)

- 1ª nota = 10,0 − pontos dos registros. 2ª nota = 10,0 − compromissos não cumpridos (1,0 cada) − novos
  registros − 3,0 se a folha não for apresentada. Mínima 1,0; prevalece a maior; nada passa ao trimestre seguinte.
- Os compromissos do Plano de Melhoria estão em `src/situacoesPadrao.js` (`COMPROMISSOS`).

## Registros e notas

Os registros, as duas notas e a recuperação ficam nas folhas em papel. As notas vão para
os recibos e são lançadas no Professor On-line, para não haver lançamento em dois sistemas.
O lançamento digital existiu até a versão `9b0d174` e foi retirado em 27/12/2026.

## Estado atual

Login com Google e dados no Firestore. Contas novas ficam
pendentes até o administrador liberar em **Usuários**. As regras de segurança
estão em `firestore.rules` e são publicadas pelo console do Firebase.

## Como rodar localmente (opcional)

Não é obrigatório — o GitHub Actions publica o site sozinho a cada envio de
arquivos. Mas se quiser ver no próprio computador antes de subir:

```
npm install
npm run dev
```

## Como publicar

1. Fazer upload de todos os arquivos deste projeto para o repositório no GitHub
   (mantendo a estrutura de pastas, especialmente a pasta `src/`).
2. Em **Settings → Pages**, em "Build and deployment", escolher **Source: GitHub
   Actions**.
3. O arquivo `.github/workflows/deploy.yml` já está pronto: a cada novo envio
   de arquivos para a branch `main`, o site é gerado e publicado automaticamente.

## Estrutura

```
src/
  App.jsx              tela principal e estado geral do sistema
  components/          uma view por arquivo (Turmas, Folhas, Materiais…)
  situacoesPadrao.js   tabela oficial de critérios/descontos (valor de fábrica)
  dataStore.js         onde os dados são salvos sem o Firebase (localStorage)
  firebaseConfig.js    credenciais do Firebase (preencher na Etapa 3)
  rosterPdf.js         leitura da lista de alunos a partir do PDF
  utils.js             funções auxiliares
  styles.css           aparência do sistema
```
