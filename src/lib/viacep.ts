/**
 * ============================================================================
 * PARA QUE SERVE ESTE ARQUIVO? (Ex: src/lib/viacep.ts ou lib/viacep.ts)
 * ============================================================================
 * Este é um módulo de serviço/integração externa (API Client) responsável por 
 * consultar endereços brasileiros a partir de um CEP utilizando o webservice 
 * público e gratuito ViaCEP.
 * 
 * Ele isola toda a lógica de comunicação HTTP (`fetch`), sanitização de texto e 
 * tradução dos nomes dos campos da API para o padrão do aplicativo (ex: `localidade` 
 * vira `cidade`), permitindo que as telas apenas chamem `buscarCep(cep)` sem se 
 * preocupar com detalhes da requisição ou tratamento de erros da rede.
 * ============================================================================
 */

// Define e exporta o contrato de tipagem (TypeScript) do objeto de endereço retornado por este serviço.
export type Endereco = { cidade: string; uf: string; bairro: string; rua: string };

// API pública, sem chave: https://viacep.com.br
// Função assíncrona que recebe uma string de CEP (com ou sem hífen/pontos) e retorna uma Promise contendo:
// - Um objeto `Endereco` preenchido, caso o CEP seja válido e encontrado;
// - `null`, caso o CEP seja inválido, inexistente ou a requisição falhe.
export async function buscarCep(cep: string): Promise<Endereco | null> {
  // Sanitização: usa Expressão Regular (\D = tudo que NÃO é dígito numérico) para remover hífens, pontos ou espaços.
  // Exemplo: "42800-000" vira "42800000".
  const digitos = cep.replace(/\D/g, '');

  // Validação rápida: todo CEP brasileiro possui exatamente 8 dígitos. Se for diferente, aborta antes mesmo de gastar internet.
  if (digitos.length !== 8) return null;

  // Faz a requisição HTTP GET para a API REST do ViaCEP usando Template String para injetar os 8 dígitos na URL.
  const resp = await fetch(`https://viacep.com.br/ws/${digitos}/json/`);

  // Verifica se o status HTTP foi bem-sucedido (faixa 200-299). Se o servidor estiver fora do ar, retorna null.
  if (!resp.ok) return null;

  // Converte o corpo da resposta de texto JSON para um objeto JavaScript manipulável.
  const dados = await resp.json();

  // A API do ViaCEP retorna HTTP 200 mesmo quando o CEP não existe, enviando `{ "erro": true }` no JSON.
  // Esta linha trata esse comportamento específico da API.
  if (dados.erro) return null;

  // Mapeia (adapta) os nomes originais retornados pelo ViaCEP (`localidade`, `logradouro`) 
  // para os nomes semânticos padronizados no tipo `Endereco` do nosso aplicativo.
  return {
    cidade: dados.localidade,
    uf: dados.uf,
    bairro: dados.bairro,
    rua: dados.logradouro,
  };
}