/**
 * ============================================================================
 * PARA QUE SERVE ESTE ARQUIVO? (Ex: src/app/index.tsx ou app/index.tsx)
 * ============================================================================
 * Esta é a tela inicial (Home) da versão offline/local do aplicativo, onde os 
 * pedidos ficam salvos diretamente na memória do aparelho via AsyncStorage 
 * (em vez de um banco de dados na nuvem).
 * 
 * Principais funcionalidades implementadas aqui:
 * 1. Carregamento automático da lista de pedidos salvos no dispositivo sempre 
 *    que a tela entra em foco (`useFocusEffect`).
 * 2. Busca instantânea em memória por produto, comprador, nome do bebê ou ID.
 * 3. Exclusão segura de pedidos com diálogo nativo de confirmação (`Alert`) e 
 *    remoção imediata da tela sem precisar recarregar toda a lista.
 * 4. Navegação para editar um pedido existente (passando o `id`) ou criar um 
 *    novo pedido através do botão flutuante inferior (FAB).
 * ============================================================================
 */

// Importa Hooks fundamentais do React:
// - useCallback: memoriza funções para evitar recriações desnecessárias durante o ciclo de vida.
// - useMemo: memoriza o resultado da filtragem de busca para não reprocessar quando outros estados mudarem.
// - useState: gerencia a memória reativa da tela (lista de pedidos e texto da busca).
import { useCallback, useMemo, useState } from 'react';

// Importa componentes visuais e APIs nativas do React Native:
// - View, Text, TextInput, FlatList, Pressable, StyleSheet: blocos básicos de construção de interface e lista otimizada.
// - Alert: exibe caixas de diálogo nativas do sistema operacional (usada para confirmar a exclusão).
import { View, Text, TextInput, FlatList, Pressable, StyleSheet, Alert } from 'react-native';

// Importa ferramentas de navegação do Expo Router:
// - router: permite navegar para outras rotas via código (router.push).
// - useFocusEffect: dispara uma função toda vez que esta tela volta a ficar ativa/visível na frente do usuário.
import { router, useFocusEffect } from 'expo-router';

// Importa as funções de persistência local (AsyncStorage) e a tipagem TypeScript de `Pedido`.
import { listarPedidos, excluirPedido, Pedido } from '../lib/storage';

// Importa a paleta de cores padronizada do aplicativo.
import { cor } from '../lib/theme';

// Componente principal da tela inicial (Home).
export default function Home() {
  // Estados locais do componente:
  const [pedidos, setPedidos] = useState<Pedido[]>([]); // Armazena todos os pedidos lidos do armazenamento do celular.
  const [busca, setBusca] = useState('');               // Armazena o texto digitado na barra de pesquisa.

  // Recarrega do celular sempre que a tela volta ao foco (ex.: depois de salvar um pedido)
  useFocusEffect(
    useCallback(() => {
      // Chama listarPedidos() (que retorna uma Promise) e passa o resultado direto para setPedidos.
      listarPedidos().then(setPedidos);
    }, [])
  );

  // Exibe um alerta nativo de confirmação antes de apagar definitivamente um pedido da memória do aparelho.
  function confirmarExclusao(p: Pedido) {
    Alert.alert('Excluir pedido?', `${p.produto} - ${p.comprador}\n\nEssa ação não pode ser desfeita.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive', // Destaca o botão em vermelho no iOS indicando ação irreversível.
        onPress: async () => {
          await excluirPedido(p.id); // Remove o pedido do AsyncStorage.
          setPedidos((lista) => lista.filter((x) => x.id !== p.id)); // some da tela na hora (atualiza o estado local removendo o item pelo ID).
        },
      },
    ]);
  }

  // Filtra a lista de pedidos em memória conforme o termo digitado na barra de busca.
  // O useMemo garante que o filtro só rode novamente se 'pedidos' ou 'busca' sofrerem alteração.
  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase(); // Remove espaços nas pontas e ignora maiúsculas/minúsculas.
    if (!termo) return pedidos;              // Se a busca estiver vazia, retorna a lista completa sem filtrar.
    
    // Verifica se o texto pesquisado aparece em qualquer um dos 4 campos principais do pedido:
    return pedidos.filter((p) =>
      [p.produto, p.comprador, p.bebe, p.shopeeId].some((t) => t.toLowerCase().includes(termo))
    );
  }, [pedidos, busca]);

  return (
    <View style={s.tela}>
      {/* Campo de texto superior para pesquisa rápida */}
      <TextInput
        style={s.busca}
        placeholder="Buscar por produto, comprador, bebê ou ID"
        placeholderTextColor={cor.suave}
        value={busca}
        onChangeText={setBusca}
      />

      {/* Lista vertical otimizada que renderiza apenas os cartões visíveis na tela */}
      <FlatList
        data={visiveis} // Recebe apenas os pedidos filtrados pelo useMemo.
        keyExtractor={(p) => p.id} // Identificador único de cada item da lista.
        style={{ marginTop: 12 }}
        // Espaço extra no final da rolagem para o botão flutuante ("Novo pedido") não cobrir o último cartão:
        contentContainerStyle={{ paddingBottom: 110 }}
        // Mensagem exibida automaticamente quando 'visiveis' está vazio (diferencia lista vazia de busca sem resultados):
        ListEmptyComponent={
          <Text style={s.vazio}>
            {pedidos.length === 0
              ? 'Nenhum pedido ainda. Toque em "Novo pedido" para cadastrar o primeiro.'
              : 'Nenhum pedido encontrado para essa busca.'}
          </Text>
        }
        // Define o visual de cada cartão de pedido ('p'):
        renderItem={({ item: p }) => (
          // Tocar no cartão abre a tela '/novo-pedido' enviando o 'id' como parâmetro para editar este pedido:
          <Pressable style={s.card} onPress={() => router.push({ pathname: '/novo-pedido', params: { id: p.id } })}>
            {/* Cabeçalho do cartão: Nome do produto à esquerda e botão "Excluir" à direita */}
            <View style={s.topo}>
              <Text style={s.produto} numberOfLines={1}>{p.produto}</Text>
              {/* hitSlop={8} amplia a área de toque ao redor do botão "Excluir" para facilitar o clique no celular */}
              <Pressable style={s.excluir} onPress={() => confirmarExclusao(p)} hitSlop={8}>
                <Text style={s.excluirTxt}>Excluir</Text>
              </Pressable>
            </View>

            {/* Detalhes do pedido (os campos opcionais usam operador ternário para só aparecerem se estiverem preenchidos) */}
            <Text style={s.campo}>Comprador: <Text style={s.valor}>{p.comprador}</Text></Text>
            {p.bebe ? <Text style={s.campo}>Bebê: <Text style={s.valor}>{p.bebe}</Text></Text> : null}
            {p.matriz ? <Text style={s.campo}>Matriz: <Text style={s.valor}>{p.matriz}</Text></Text> : null}
            {p.shopeeId ? <Text style={s.campo}>ID: <Text style={s.valor}>{p.shopeeId}</Text></Text> : null}
            {p.cidade ? <Text style={s.campo}>Envio: <Text style={s.valor}>{p.cidade}/{p.uf}</Text></Text> : null}
            {p.obs ? <Text style={s.obs}>{p.obs}</Text> : null}
          </Pressable>
        )}
      />

      {/* Botão flutuante fixo na parte inferior (FAB) para cadastrar um novo pedido (abre '/novo-pedido' sem parâmetro 'id') */}
      <Pressable style={s.fab} onPress={() => router.push('/novo-pedido')}>
        <Text style={s.fabTxt}>Novo pedido</Text>
      </Pressable>
    </View>
  );
}

// Folha de estilos da tela inicial.
const s = StyleSheet.create({
  tela: { flex: 1, paddingHorizontal: 16 },
  busca: { backgroundColor: cor.superficie, borderWidth: 1, borderColor: cor.linha, borderRadius: 10, padding: 12, fontSize: 16, color: cor.tinta },
  card: { backgroundColor: cor.superficie, borderRadius: 10, borderWidth: 1, borderColor: cor.linha, padding: 14, marginBottom: 10 },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 },
  produto: { flex: 1, fontSize: 17, fontWeight: '700', color: cor.tinta },
  excluir: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1, borderColor: '#B3261E' },
  excluirTxt: { color: '#B3261E', fontSize: 13, fontWeight: '600' },
  campo: { color: cor.suave, fontSize: 14, marginTop: 2 },
  valor: { color: cor.tinta, fontWeight: '500' },
  obs: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: cor.linha, color: cor.tinta, fontSize: 14 },
  vazio: { textAlign: 'center', color: cor.suave, marginTop: 40, paddingHorizontal: 24 },
  fab: { position: 'absolute', right: 16, bottom: 68, left: 16, backgroundColor: cor.destaque, borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  fabTxt: { color: '#fff', fontSize: 16, fontWeight: '700' },
});