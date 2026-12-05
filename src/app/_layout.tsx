/**
 * ============================================================================
 * PARA QUE SERVE ESTE ARQUIVO? (Ex: src/app/_layout.tsx ou app/_layout.tsx)
 * ============================================================================
 * Este é o arquivo de configuração principal de navegação (Layout Raiz) do 
 * aplicativo utilizando o Expo Router (sistema de rotas baseado em arquivos).
 * 
 * Ele organiza as telas no formato de "pilha" (Stack Navigation): funciona como 
 * um baralho onde cada nova tela aberta fica por cima da anterior, gerando 
 * automaticamente o cabeçalho superior e o botão de voltar. Aqui definimos a 
 * identidade visual padrão das telas (cores de fundo e texto) e registramos 
 * as rotas disponíveis nesta versão inicial.
 * ============================================================================
 */

// Importa o componente Stack do Expo Router, responsável por gerenciar a navegação 
// em formato de pilha (uma tela sobreposta à outra) e renderizar o cabeçalho superior.
import { Stack } from 'expo-router';

// Importa o objeto 'cor' do arquivo de tema para manter as cores padronizadas em todo o app.
import { cor } from '../lib/theme';

// Componente principal exportado que envolve e controla todas as telas registradas dentro dele.
export default function Layout() {
  return (
    // O <Stack> atua como o contêiner de navegação principal.
    <Stack
      // screenOptions aplica configurações visuais padrão para TODAS as telas filhas:
      screenOptions={{
        headerStyle: { backgroundColor: cor.fundo },  // Define a cor de fundo da barra superior (cabeçalho).
        headerTintColor: cor.tinta,                   // Define a cor do texto do título e da seta de "Voltar".
        headerShadowVisible: false,                   // Remove a linha/sombra divisória abaixo do cabeçalho para um visual mais limpo.
        contentStyle: { backgroundColor: cor.fundo }, // Define a cor de fundo padrão do corpo de todas as telas.
      }}
    >
      {/* 1. TELA INICIAL (corresponde ao arquivo index.tsx) */}
      {/* Define o título exibido no topo da tela principal como 'Ateliê'. */}
      <Stack.Screen name="index" options={{ title: 'Ateliê' }} />

      {/* 2. TELA DE NOVO PEDIDO (corresponde ao arquivo novo-pedido.tsx) */}
      {/* presentation: 'modal' faz a tela abrir deslizando de baixo para cima como um cartão/janela sobreposta, 
          em vez da transição lateral padrão. */}
      <Stack.Screen name="novo-pedido" options={{ title: 'Novo pedido', presentation: 'modal' }} />
    </Stack>
  );
}