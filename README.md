# Plataforma RAAC

Sistema de registro de avaliações RAAC (Responsabilidade, Assiduidade, Atitude
e Comprometimento) do CEDUP Hermann Hering — React + Firebase.

## O que o sistema faz

- Cadastro de turmas, com importação de lista de alunos em PDF (nome + matrícula)
- Inclusão, exclusão e troca de aluno de turma, mantendo o histórico
- Lançamento de registros de ocorrência (a nota parte de 10 e cada registro
  desconta pontos, conforme a tabela de critérios)
- Lançamento em lote para vários alunos de uma vez
- Alerta automático de alunos com nota abaixo de 6,0
- Sugestão automática de reincidência
- Impressão das Folhas Individuais RAAC (frente e verso) por turma, com nome,
  matrícula, turma e disciplina, em branco ou com os registros e a nota
- A partir de 2027: limite de 4,0 pontos por critério, data de fechamento e
  recuperação paralela (prevalece a maior nota)
- Relatórios por turma e individual por aluno, com exportação em CSV e impressão/PDF
- Tabela de critérios e descontos editável, com log de quem lançou cada registro
- Materiais de apoio: manual do professor, apresentação em PowerPoint e vídeo-resumo, em `public/materiais/`
  (os arquivos `-geral` não trazem nome nem e-mail e são mostrados aos demais professores)
- Encerramento do ano letivo: backup obrigatório, planilha de notas e limpeza das turmas
- Backup manual (exportar/restaurar), no menu Backup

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
  components/          uma view por arquivo (Turmas, Avaliação, Relatórios…)
  situacoesPadrao.js   tabela oficial de critérios/descontos (valor de fábrica)
  dataStore.js         onde os dados são salvos sem o Firebase (localStorage)
  firebaseConfig.js    credenciais do Firebase (preencher na Etapa 3)
  rosterPdf.js         leitura da lista de alunos a partir do PDF
  utils.js             cálculo de nota e funções auxiliares
  styles.css           aparência do sistema
```
