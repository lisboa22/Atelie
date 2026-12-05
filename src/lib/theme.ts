/**
 * ============================================================================
 * PARA QUE SERVE ESTE ARQUIVO? (Ex: src/lib/theme.ts ou lib/theme.ts)
 * ============================================================================
 * Este é o arquivo central de identidade visual (Design Tokens / Tema) do 
 * aplicativo. Ele reúne em um único objeto todas as cores hexadecimais usadas 
 * nas telas, cabeçalhos, cartões, textos e botões.
 * 
 * Por que organizar as cores assim?
 * 1. Padronização: garante que todas as telas usem exatamente os mesmos tons, 
 *    mantendo a harmonia visual do aplicativo.
 * 2. Semântica: os nomes das propriedades (`fundo`, `tinta`, `destaque`) 
 *    explicam ONDE e PARA QUE cada cor deve ser usada, em vez de usar nomes 
 *    genéricos como "rosa" ou "cinza".
 * 3. Manutenção rápida: caso você queira mudar a cor principal da marca no 
 *    futuro, basta alterar o código hexadecimal aqui e o aplicativo inteiro 
 *    atualiza automaticamente.
 * ============================================================================
 */

// Exporta a constante 'cor' contendo a paleta de cores oficial do projeto:
export const cor = {
  fundo: '#FAF7F9',      // Cor de fundo principal das telas e do cabeçalho (um off-white levemente rosado/suave).
  superficie: '#FFFFFF', // Cor de fundo dos elementos em destaque/elevados, como cartões (cards) e caixas de texto (inputs).
  tinta: '#2E2430',      // Cor principal para textos, títulos e rótulos (um tom escuro arroxado, mais confortável para leitura que preto puro).
  suave: '#7C6F80',      // Cor secundária para textos de apoio, legendas, placeholders e mensagens de lista vazia.
  linha: '#E6DDE3',      // Cor sutil para bordas de inputs, contornos de cartões e linhas divisórias.
  destaque: '#B84A6E',   // Cor primária de ação/marca (rosa queimado/magenta), aplicada nos botões principais (como "Novo pedido" e "Salvar").
};