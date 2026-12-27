// Datas iniciais, tiradas do Calendário Escolar 2027 da SED/SC (sugestão dos trimestres).
// Valem enquanto o administrador não salvar outras na tela Calendário Letivo.
export const CALENDARIO_PADRAO = {
  2027: {
    '1º Trimestre': { inicio: '2027-02-15', fim: '2027-05-20', notas: '', fechamento: '2027-04-30' },
    '2º Trimestre': { inicio: '2027-05-21', fim: '2027-09-09', notas: '', fechamento: '2027-08-20' },
    '3º Trimestre': { inicio: '2027-09-10', fim: '2027-12-17', notas: '', fechamento: '2027-11-29' },
  },
}

// Dias sem aula: [primeiro, último, motivo]
export const DIAS_SEM_AULA = [
  ['2027-02-08', '2027-02-10', 'recesso de Carnaval'],
  ['2027-03-26', '2027-03-26', 'Sexta-feira Santa'],
  ['2027-04-21', '2027-04-21', 'Tiradentes'],
  ['2027-05-01', '2027-05-01', 'Dia do Trabalhador'],
  ['2027-05-27', '2027-05-27', 'Corpus Christi'],
  ['2027-07-22', '2027-07-31', 'recesso de julho'],
  ['2027-09-07', '2027-09-07', 'Independência do Brasil'],
  ['2027-10-12', '2027-10-12', 'Nossa Senhora Aparecida'],
  ['2027-10-15', '2027-10-15', 'Dia do Professor'],
  ['2027-11-02', '2027-11-02', 'Finados'],
  ['2027-11-15', '2027-11-15', 'Proclamação da República'],
  ['2027-11-20', '2027-11-20', 'Dia da Consciência Negra'],
]
