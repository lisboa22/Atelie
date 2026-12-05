/**
 * ============================================================================
 * PARA QUE SERVE ESTE ARQUIVO? (Ex: src/lib/storage.ts ou lib/storage.ts)
 * ============================================================================
 * Este é o módulo de persistência de dados local (camada de armazenamento / DAO) 
 * do aplicativo utilizando o AsyncStorage. Ele permite que o app funcione 100% 
 * offline, salvando os pedidos diretamente na memória interna do celular.
 * 
 * Como funciona o AsyncStorage por baixo dos panos:
 * - Ele funciona como um banco de dados simples de "Chave -> Valor" que aceita 
 *   APENAS texto (strings).
 * - Por isso, toda vez que salvamos a lista de pedidos, precisamos converter o 
 *   array de objetos para texto JSON (`JSON.stringify`).
 * - E toda vez que lemos os dados do aparelho, convertemos o texto de volta 
 *   para um array de objetos JavaScript (`JSON.parse`).
 * 
 * Aqui estão centralizadas todas as operações completas de um CRUD (Create, 
 * Read, Update, Delete): listar, salvar, buscar por ID, atualizar e excluir.
 * ============================================================================
 */

// Importa a biblioteca oficial de armazenamento local assíncrono do React Native.
import AsyncStorage from '@react-native-async-storage/async-storage';

// Pedido guardado na memória do próprio celular (sem banco de dados na nuvem)
// Define e exporta o contrato de tipagem (TypeScript) com todos os campos de um Pedido salvo localmente.
export type Pedido = {
  id: string;
  produto: string;
  comprador: string;
  shopeeId: string;
  bebe: string;
  matriz: string;
  cep: string;
  cidade: string;
  uf: string;
  obs: string;
  criadoEm: string;
};

// Constante com o nome da "gaveta" (chave única) onde a lista de pedidos será gravada no aparelho.
// O prefixo '@ateliamor:' é uma boa prática para evitar conflito de nomes com outras bibliotecas.
const CHAVE = '@ateliamor:pedidos';

// READ (Ler todos): Lê a lista completa (o AsyncStorage guarda apenas texto, por isso o JSON.parse)
export async function listarPedidos(): Promise<Pedido[]> {
  try {
    // Busca o conteúdo bruto (string JSON) armazenado na chave '@ateliamor:pedidos'.
    const bruto = await AsyncStorage.getItem(CHAVE);
    // Se existir algum texto salvo, converte de volta para array de Pedido; se for a primeira vez (null), retorna array vazio [].
    return bruto ? (JSON.parse(bruto) as Pedido[]) : [];
  } catch {
    // Bloco de segurança: se o arquivo estiver corrompido ou falhar a leitura, evita que o app trave e devolve uma lista vazia.
    return [];
  }
}

// CREATE (Criar): Acrescenta um pedido no início da lista e grava tudo de volta
// O tipo utilitário `Omit<Pedido, 'id' | 'criadoEm'>` indica que quem chama essa função envia todos os dados do pedido,
// EXCETO 'id' e 'criadoEm', pois esses dois campos são gerados automaticamente aqui dentro.
export async function salvarPedido(dados: Omit<Pedido, 'id' | 'criadoEm'>): Promise<void> {
  const lista = await listarPedidos(); // 1. Carrega a lista atual já salva no aparelho.
  
  // 2. Monta o objeto completo copiando os dados digitados (`...dados`) e gerando:
  // - id: timestamp atual em milissegundos convertido para texto (garante um identificador único simples).
  // - criadoEm: data e hora exatas no padrão internacional ISO-8601.
  const novo: Pedido = { ...dados, id: String(Date.now()), criadoEm: new Date().toISOString() };
  
  // 3. Coloca o pedido recém-criado no topo (`[novo, ...lista]`), converte tudo para texto JSON e grava no celular.
  await AsyncStorage.setItem(CHAVE, JSON.stringify([novo, ...lista]));
}

// Tipo auxiliar interno que representa apenas os campos editáveis de um pedido (sem 'id' e sem 'criadoEm').
type DadosPedido = Omit<Pedido, 'id' | 'criadoEm'>;

// Função auxiliar interna (privada, sem `export`) criada para evitar repetição de código (DRY)
// nas operações de atualização e exclusão que precisam salvar a lista modificada.
async function gravarLista(lista: Pedido[]): Promise<void> {
  await AsyncStorage.setItem(CHAVE, JSON.stringify(lista));
}

// READ ONE (Ler um): Busca um pedido específico pelo id (usado na tela de edição para preencher os campos)
export async function buscarPedido(id: string): Promise<Pedido | null> {
  const lista = await listarPedidos();
  // Percorre a lista procurando o primeiro item cujo `p.id` seja igual ao `id` informado; se não achar, retorna `null` (`?? null`).
  return lista.find((p) => p.id === id) ?? null;
}

// UPDATE (Atualizar): Troca os dados do pedido, mantendo o id e a data de criação originais
export async function atualizarPedido(id: string, dados: DadosPedido): Promise<void> {
  const lista = await listarPedidos();
  // Usa `.map()` para criar um novo array: quando encontra o pedido com o `id` correspondente, 
  // mescla o objeto antigo (`...p`) com os novos valores (`...dados`); os demais pedidos permanecem intactos.
  await gravarLista(lista.map((p) => (p.id === id ? { ...p, ...dados } : p)));
}

// DELETE (Excluir): Remove o pedido da lista definitivamente
export async function excluirPedido(id: string): Promise<void> {
  const lista = await listarPedidos();
  // Usa `.filter()` para manter na lista apenas os pedidos cujo `id` seja DIFERENTE (`!==`) do `id` que se deseja apagar.
  await gravarLista(lista.filter((p) => p.id !== id));
}