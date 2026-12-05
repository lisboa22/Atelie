/**
 * ============================================================================
 * PARA QUE SERVE ESTE ARQUIVO? (Ex: src/app/novo-pedido.tsx ou app/novo-pedido.tsx)
 * ============================================================================
 * Esta é a tela de Cadastro e Edição de Pedidos da versão offline/local do app 
 * (que salva os dados diretamente na memória do aparelho via AsyncStorage).
 * 
 * Ela funciona de forma híbrida (reaproveitando a mesma interface para duas ações):
 * - Modo Criação: quando aberta sem parâmetro `id` (cadastra um novo pedido).
 * - Modo Edição: quando aberta com parâmetro `id` (busca o pedido salvo no 
 *   celular, preenche os campos e permite atualizar os dados).
 * 
 * Principais funcionalidades implementadas aqui:
 * 1. Alteração dinâmica do título do cabeçalho (`Novo pedido` vs `Editar pedido`) 
 *    usando `<Stack.Screen options={...} />`.
 * 2. Consulta automática de Cidade e UF via API pública do ViaCEP ao digitar 8 dígitos.
 * 3. Controle inteligente de teclado e rolagem automática (garante que o teclado 
 *    não cubra o campo focado e devolve a tela para a posição anterior ao fechar).
 * ============================================================================
 */

// Importa Hooks fundamentais do React:
// - useEffect: executa ações automáticas (buscar dados para edição, ouvir eventos do teclado).
// - useRef: guarda referências mutáveis sem disparar re-renderização (referência do ScrollView e posições Y dos campos).
// - useState: gerencia os estados reativos dos inputs e indicadores de carregamento.
import { useEffect, useRef, useState } from 'react';

// Importa componentes visuais e APIs nativas do React Native:
// - Alert: exibe caixas de diálogo nativas para validação e erros.
// - ActivityIndicator: ícone giratório de carregamento (usado ao abrir edição e ao consultar o CEP).
// - KeyboardAvoidingView / Keyboard: controlam o comportamento da tela quando o teclado virtual abre/fecha.
// - LayoutChangeEvent: tipagem do evento disparado quando a posição/dimensão de um campo é medida na tela.
import {
  View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert, ActivityIndicator,
  KeyboardAvoidingView, Keyboard, LayoutChangeEvent,
} from 'react-native';

// Importa ferramentas do Expo Router:
// - Stack: permite configurar dinamicamente opções do cabeçalho desta tela específica.
// - router: permite voltar à tela anterior (`router.back()`).
// - useLocalSearchParams: lê o parâmetro opcional `id` enviado pela rota.
import { Stack, router, useLocalSearchParams } from 'expo-router';

// Importa as funções de persistência local (AsyncStorage) definidas no módulo `storage`.
import { salvarPedido, atualizarPedido, buscarPedido } from '../lib/storage';

// Importa o serviço de consulta de CEP via API externa ViaCEP.
import { buscarCep } from '../lib/viacep';

// Importa a paleta de cores padronizada do aplicativo.
import { cor } from '../lib/theme';

// Sem parâmetro "id" = novo pedido; com "id" = edição (a mesma tela serve para os dois)
export default function NovoPedido() {
  // Captura o parâmetro opcional `id` da URL (ex: /novo-pedido?id=123).
  const { id } = useLocalSearchParams<{ id?: string }>();
  
  // Converte `id` para booleano (!!): true se estiver editando, false se for cadastro novo.
  const editando = !!id;
  
  // Se estiver editando, inicia como `true` para mostrar o loading enquanto busca os dados no AsyncStorage.
  const [carregando, setCarregando] = useState(editando);

  // Estados dos campos de texto do formulário:
  const [produto, setProduto] = useState('');       // Nome do produto (obrigatório).
  const [comprador, setComprador] = useState('');   // Usuário comprador na Shopee (obrigatório).
  const [shopeeId, setShopeeId] = useState('');     // Código do pedido na Shopee (opcional).
  const [bebe, setBebe] = useState('');             // Nome do bebê para bordar (opcional).
  const [matriz, setMatriz] = useState('');         // Nome/código da matriz de bordado (opcional).
  const [obs, setObs] = useState('');               // Observações adicionais (opcional).

  // Estados de endereço e controle de operações assíncronas:
  const [cep, setCep] = useState('');                 // CEP digitado.
  const [cidade, setCidade] = useState('');           // Cidade (preenchida via ViaCEP ou manualmente).
  const [uf, setUf] = useState('');                   // Estado/UF (preenchido via ViaCEP ou manualmente).
  const [buscandoCep, setBuscandoCep] = useState(false); // Controla o spinner ao lado do rótulo CEP.
  const [salvando, setSalvando] = useState(false);       // Bloqueia o botão "Salvar" durante a gravação.

  // Na edição, carrega o pedido salvo e preenche os campos
  useEffect(() => {
    if (!id) return; // Se for cadastro novo, sai imediatamente.
    
    // Busca o pedido pelo ID no AsyncStorage e popula todos os estados do formulário:
    buscarPedido(id).then((p) => {
      if (!p) {
        Alert.alert('Pedido não encontrado');
        return router.back();
      }
      setProduto(p.produto);
      setComprador(p.comprador);
      setShopeeId(p.shopeeId);
      setBebe(p.bebe);
      setMatriz(p.matriz);
      setCep(p.cep);
      setCidade(p.cidade);
      setUf(p.uf);
      setObs(p.obs);
      setCarregando(false); // Libera a exibição do formulário preenchido.
    });
  }, [id]);

  // --- Rolagem automática ao focar um campo (o teclado não cobre o que está sendo digitado) ---
  const scrollRef = useRef<ScrollView>(null);             // Referência direta ao ScrollView para comandar a rolagem via código.
  const posicoes = useRef<Record<string, number>>({});  // Dicionário que guarda a coordenada vertical (Y) de cada campo.
  const offsetAtual = useRef(0);                          // Armazena a posição atual da barra de rolagem.
  const offsetAntesTeclado = useRef<number | null>(null); // Salva a posição antes do teclado abrir para restaurar depois.

  // Escuta o evento global de fechamento do teclado para devolver a tela à posição original:
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidHide', () => {
      if (offsetAntesTeclado.current !== null) {
        scrollRef.current?.scrollTo({ y: offsetAntesTeclado.current, animated: true });
        offsetAntesTeclado.current = null;
      }
    });
    // Remove o ouvinte ao sair da tela para evitar vazamento de memória (memory leak).
    return () => sub.remove();
  }, []);

  // Função fábrica usada na prop `onLayout` de cada campo para mapear sua coordenada vertical (Y).
  const registrar = (chave: string) => (e: LayoutChangeEvent) => {
    posicoes.current[chave] = e.nativeEvent.layout.y;
  };

  // Disparada no evento `onFocus` de cada input: rola a tela para deixar o campo visível acima do teclado.
  function aoFocar(chave: string) {
    if (offsetAntesTeclado.current === null) offsetAntesTeclado.current = offsetAtual.current;
    // Aguarda 300ms (tempo da animação de abertura do teclado) antes de rolar:
    setTimeout(() => {
      const y = posicoes.current[chave] ?? 0;
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 120), animated: true });
    }, 300);
  }

  // --- ViaCEP: com 8 dígitos, preenche cidade e UF sozinho ---
  async function aoMudarCep(texto: string) {
    setCep(texto);
    // Remove caracteres não numéricos (\D) e só consulta a API quando completar exatamente 8 dígitos.
    if (texto.replace(/\D/g, '').length !== 8) return;
    setBuscandoCep(true);
    try {
      const end = await buscarCep(texto);
      if (end) { setCidade(end.cidade); setUf(end.uf); }
      else Alert.alert('CEP não encontrado', 'Confira os números ou preencha a cidade manualmente.');
    } catch {
      Alert.alert('Sem conexão', 'Não foi possível consultar o CEP agora.');
    } finally {
      setBuscandoCep(false); // Desliga o spinner independentemente de sucesso ou erro.
    }
  }

  // Valida os campos obrigatórios e decide entre atualizar ou criar um novo pedido no AsyncStorage.
  async function salvar() {
    if (!produto.trim()) return Alert.alert('Falta o produto', 'Digite o nome do produto.');
    if (!comprador.trim()) return Alert.alert('Falta o comprador', 'Informe o usuário da Shopee.');

    setSalvando(true);
    try {
      // Monta o objeto higienizado removendo espaços extras nas pontas:
      const dados = {
        produto: produto.trim(),
        comprador: comprador.trim(),
        shopeeId: shopeeId.trim(),
        bebe: bebe.trim(),
        matriz: matriz.trim(),
        cep: cep.replace(/\D/g, ''), // Salva apenas os números do CEP.
        cidade: cidade.trim(),
        uf: uf.trim().toUpperCase(), // Padroniza a sigla do estado em letras maiúsculas.
        obs: obs.trim(),
      };
      // Se existe `id`, atualiza o registro existente; senão, cria um novo registro:
      if (id) await atualizarPedido(id, dados);
      else await salvarPedido(dados);
      router.back(); // Retorna para a tela inicial após salvar.
    } catch {
      Alert.alert('Erro ao salvar', 'Não foi possível gravar o pedido no celular.');
    } finally {
      setSalvando(false);
    }
  }

  // Enquanto carrega os dados no modo edição, exibe apenas o ícone giratório centralizado.
  if (carregando) return <ActivityIndicator style={{ marginTop: 60 }} color={cor.destaque} />;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      {/* Configura dinamicamente o título do cabeçalho conforme o modo da tela */}
      <Stack.Screen options={{ title: editando ? 'Editar pedido' : 'Novo pedido' }} />
      
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={s.tela}
        keyboardShouldPersistTaps="handled" // Permite clicar no botão "Salvar" sem precisar fechar o teclado antes.
        onScroll={(e) => { offsetAtual.current = e.nativeEvent.contentOffset.y; }}
        scrollEventThrottle={16} // Atualiza o evento de rolagem a ~60fps.
      >
        {/* Campos reutilizáveis construídos com o subcomponente <Campo /> declarado abaixo */}
        <Campo rotulo="Produto" valor={produto} onChange={setProduto}
          onLayout={registrar('produto')} onFoco={() => aoFocar('produto')} />
        <Campo rotulo="Comprador (usuário Shopee)" valor={comprador} onChange={setComprador} autoCapitalize="none"
          onLayout={registrar('comprador')} onFoco={() => aoFocar('comprador')} />
        <Campo rotulo="ID do pedido" valor={shopeeId} onChange={setShopeeId} autoCapitalize="characters"
          onLayout={registrar('id')} onFoco={() => aoFocar('id')} />
        <Campo rotulo="Bebê" valor={bebe} onChange={setBebe}
          onLayout={registrar('bebe')} onFoco={() => aoFocar('bebe')} />
        <Campo rotulo="Matriz" valor={matriz} onChange={setMatriz}
          onLayout={registrar('matriz')} onFoco={() => aoFocar('matriz')} />

        {/* Bloco de Endereço (CEP, Cidade e UF) */}
        <View onLayout={registrar('cep')}>
          <Text style={s.rotulo}>CEP {buscandoCep && <ActivityIndicator size="small" />}</Text>
          <TextInput
            style={s.input}
            value={cep}
            onChangeText={aoMudarCep}
            onFocus={() => aoFocar('cep')}
            keyboardType="number-pad"
            maxLength={9}
            placeholder="00000-000"
            placeholderTextColor={cor.suave}
          />
          <View style={s.linha}>
            <TextInput style={[s.input, { flex: 1 }]} value={cidade} onChangeText={setCidade} onFocus={() => aoFocar('cep')} placeholder="Cidade" placeholderTextColor={cor.suave} />
            <TextInput style={[s.input, { width: 70 }]} value={uf} onChangeText={setUf} onFocus={() => aoFocar('cep')} placeholder="UF" maxLength={2} autoCapitalize="characters" placeholderTextColor={cor.suave} />
          </View>
        </View>

        {/* Campo de Observações com suporte a múltiplas linhas */}
        <Campo rotulo="Obs" valor={obs} onChange={setObs} multiline
          onLayout={registrar('obs')} onFoco={() => aoFocar('obs')} />

        {/* Botão de submissão com texto dinâmico conforme o estado (`salvando`) e o modo (`editando`) */}
        <Pressable style={[s.salvar, salvando && { opacity: 0.6 }]} onPress={salvar} disabled={salvando}>
          <Text style={s.salvarTxt}>{salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Salvar pedido'}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ============================================================================
// SUBCOMPONENTE: Campo de Formulário Reutilizável (Rótulo + TextInput)
// ============================================================================
function Campo(props: {
  rotulo: string; valor: string; onChange: (t: string) => void; multiline?: boolean;
  autoCapitalize?: 'none' | 'characters'; onLayout?: (e: LayoutChangeEvent) => void; onFoco?: () => void;
}) {
  return (
    <View onLayout={props.onLayout}>
      <Text style={s.rotulo}>{props.rotulo}</Text>
      <TextInput
        style={[s.input, props.multiline && { minHeight: 80, textAlignVertical: 'top' }]}
        value={props.valor}
        onChangeText={props.onChange}
        onFocus={props.onFoco}
        multiline={props.multiline}
        autoCapitalize={props.autoCapitalize}
      />
    </View>
  );
}

// Folha de estilos da tela.
const s = StyleSheet.create({
  tela: { padding: 16, paddingBottom: 160 }, // Espaço inferior extra para permitir rolar o último campo acima do teclado.
  rotulo: { fontSize: 14, fontWeight: '600', color: cor.tinta, marginTop: 16, marginBottom: 6 },
  input: { backgroundColor: cor.superficie, borderWidth: 1, borderColor: cor.linha, borderRadius: 10, padding: 12, fontSize: 16, color: cor.tinta },
  linha: { flexDirection: 'row', gap: 8, marginTop: 8 },
  salvar: { marginTop: 28, backgroundColor: cor.destaque, borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  salvarTxt: { color: '#fff', fontSize: 16, fontWeight: '700' },
});