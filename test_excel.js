const XLSX = require('xlsx');
const fs = require('fs');

console.log('Analisando planilha de feriados da ANBIMA...');

try {
  // Ler o arquivo Excel
  const workbook = XLSX.readFile('feriados_nacionais.xls');
  
  console.log('Planilhas encontradas:', workbook.SheetNames);
  
  // Pegar a primeira planilha
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  
  console.log('Planilha ativa:', sheetName);
  
  // Converter para JSON com diferentes opções
  console.log('\n=== Dados brutos ===');
  const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
  console.log('Total de linhas:', jsonData.length);
  
  // Mostrar as primeiras 10 linhas
  for (let i = 0; i < Math.min(10, jsonData.length); i++) {
    console.log(`Linha ${i}:`, jsonData[i]);
  }
  
  // Tentar com opções diferentes
  console.log('\n=== Dados com header ===');
  const jsonWithHeader = XLSX.utils.sheet_to_json(worksheet, { header: 'A' });
  console.log('Primeiras 5 linhas com header:');
  for (let i = 0; i < Math.min(5, jsonWithHeader.length); i++) {
    console.log(`Linha ${i}:`, jsonWithHeader[i]);
  }
  
  // Mostrar range da planilha
  console.log('\n=== Range da planilha ===');
  console.log('Range:', worksheet['!ref']);
  
  // Mostrar algumas células específicas
  console.log('\n=== Células específicas ===');
  const range = XLSX.utils.decode_range(worksheet['!ref']);
  for (let R = range.s.r; R <= Math.min(range.e.r, range.s.r + 5); R++) {
    for (let C = range.s.c; C <= Math.min(range.e.c, range.s.c + 3); C++) {
      const cellAddress = XLSX.utils.encode_cell({r: R, c: C});
      const cell = worksheet[cellAddress];
      if (cell) {
        console.log(`${cellAddress}:`, cell.v, `(tipo: ${cell.t})`);
      }
    }
  }
  
} catch (error) {
  console.error('Erro ao analisar planilha:', error);
}
