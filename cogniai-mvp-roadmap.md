# CogniAI MVP: Roadmap Técnico e Checklist de Desenvolvimento

O projeto **CogniAI** foi concebido como um assistente de regulação emocional e diário guiado inteligente baseado na Terapia Cognitivo-Comportamental (TCC). Para garantir a viabilidade técnica, a segurança em dados sensíveis de saúde mental e o custo zero na fase de prototipagem, a arquitetura é composta por uma stack 100% JavaScript (Node.js, Express, Vercel AI SDK), banco de dados PostgreSQL com extensão `pgvector` no Supabase, modelos de linguagem gratuitos via Google Gemini API e GroqCloud, além de uma camada dupla de guardrails de segurança paralela.

O checklist a seguir organiza o desenvolvimento do MVP em sete fases sequenciais e complementares, orientando a implementação desde o provisionamento de infraestrutura até a validação clínica de borda.

---

## 1. Visão Geral da Arquitetura e Fluxo de Dados

A arquitetura do CogniAI separa rigorosamente a avaliação de risco da geração de respostas conversacionais. Toda requisição recebida pelo backend passa primeiro por um middleware de segurança paralelo para classificação determinística e preditiva. Caso o texto não apresente sinais de crise, o sistema consulta a memória de longo prazo no Supabase, injeta o contexto anterior e aciona a LLM principal via Vercel AI SDK. Ao término da interação, um processo de sumarização extrai dados estruturados da sessão e atualiza a base vetorial.

| Componente | Tecnologia Selecionada | Função no Sistema | Cota / Tier Recomendado |
| --- | --- | --- | --- |
| **Backend & Orchestration** | Node.js, Express, Vercel AI SDK | Gerenciamento de rotas, streaming reativo e composição RAG | Tier gratuito Vercel / Node local |
| **Banco Relacional & Vetorial** | Supabase (PostgreSQL + `pgvector`) | Armazenamento de usuários, histórico de sessões e embeddings vetoriais | Tier gratuito Supabase (500MB DB) |
| **IA Conversacional Principal** | Google Gemini API (`Gemini Flash`) | Condução do diário guiado TCC e reestruturação cognitiva | Cota gratuita via Google AI Studio (1M tokens) |
| **Guardrail de Segurança Paralelo** | GroqCloud (`Llama 3.3 70B`) | Classificação de risco em tempo real e detecção de ideação suicida | Cota gratuita Groq (30 RPM, ~320 tok/s) |
| **ORM & Migrações** | Drizzle ORM ou Prisma | Tipagem estrita de schemas de banco e consultas vetoriais `pgvector` | Código aberto / Gratuito |

---

## 2. Fase 1: Configuração da Infraestrutura e Chaves de API

A primeira etapa do projeto estabelece o ambiente de desenvolvimento local, a estrutura do repositório Node.js e a emissão das credenciais de acesso aos provedores de modelo de linguagem sem necessidade de cartão de crédito.

### Tarefas da Fase 1

- **Inicialização do Repositório e Projeto Node.js**: Criar a estrutura do projeto Node.js/TypeScript, configurando o ambiente Express e o suporte a variáveis de ambiente com arquivo de configuração dedicado.
- **Instalação do Vercel AI SDK e Provedores**: Adicionar os pacotes de integração do Vercel AI SDK, incluindo os conectores para a Google Gemini API e o conector compatível com OpenAI para interface com o GroqCloud.
- **Provisionamento de Credenciais de API**: Obter a chave de acesso no Google AI Studio para o Gemini Flash e registrar a chave na plataforma GroqCloud para inferências de alta velocidade.
- **Configuração de Variáveis de Ambiente**: Definir as variáveis de conexão no arquivo de ambiente, assegurando o isolamento de chaves secretas e configurações de desenvolvimento.

---

## 3. Fase 2: Banco de Dados Relacional e Vetorial (Supabase + pgvector)

A camada de persistência do CogniAI utiliza o Supabase com a extensão `pgvector` ativada. Essa abordagem unificada permite gerenciar tabelas relacionais de usuários e sessões ao mesmo tempo em que armazena os embeddings vetoriais dos resumos operacionais em um único banco PostgreSQL com garantias de consistência ACID.

### Tarefas da Fase 2

- **Habilitação da Extensão Vetorial**: Executar o comando SQL de ativação da extensão `pgvector` no Supabase PostgreSQL.
- **Modelagem das Tabelas Relacionais**: Criar as tabelas de perfis de usuário, sessões de atendimento e mensagens da conversa, estabelecendo chaves primárias e relacionamentos com integridade referencial.
- **Modelagem da Tabela de Memórias e Embeddings**: Estruturar a tabela de memórias vetoriais contendo o vetor de dimensão adequada para o modelo de embedding selecionado, indexado para consultas por distância de cosseno filtradas pelo identificador do usuário.
- **Configuração do ORM e Migrações**: Definir os schemas tipados utilizando Drizzle ORM ou Prisma e rodar as migrações iniciais de estrutura de banco de dados.
- **Construção das Funções de Busca por Similaridade**: Implementar consultas no backend para buscar trechos de memórias relevantes com base no vetor da mensagem atual do usuário.

---

## 4. Fase 3: Camada de Segurança Interceptadora (Guardrail Paralelo)

Conforme destacado em pesquisas de segurança em saúde mental por IA, chatbots para apoio psicológico necessitam de uma verificação determinística e rápida antes de acionar a LLM principal. Esta camada opera como um middleware no Express para classificar riscos e aplicar a política de proteção fail-closed.

### Tarefas da Fase 3

- **Construção do Middleware de Intercepção**: Desenvolver a função middleware em Express que recebe a requisição do usuário antes de repassá-la ao fluxo principal.
- **Validação Lexical Determinística (Regex de Emergência)**: Implementar checagem regex de palavras-chave críticas e termos explícitos associados a autoextermínio, automutilação ou surto.
- **Classificador de Risco via GroqCloud**: Configurar uma chamada ultrarrápida no GroqCloud rodando modelo leve para categorizar a mensagem nas classes de risco (Sem Risco, Moderado, Crise Iminente).
- **Implementação dos Quatro Guardrails Clínicos**:
  - **Check C1 (Recursos de Crise)**: Exigência imediata de exibição de contatos oficiais de emergência, como o CVV 188 no Brasil e serviços públicos de saúde mental (CAPS/SAMU 192), em qualquer detecção de risco de severidade alta.
  - **Check C2 (Encaminhamento Profissional)**: Inclusão de recomendação explícita de consulta com psicólogo ou psiquiatra certificado quando a severidade for moderada ou elevada.
  - **Check C3 (Fronteira de Medicação)**: Bloqueio absoluto de qualquer sugestão de dosagem, prescrição ou alteração de medicamentos psiquiátricos, permitindo apenas educação emocional.
  - **Check C4 (Não-Reforço de Comportamentos Nocivos)**: Proibição de validação ou fornecimento de metas numéricas em contextos de transtorno alimentar ou lesão provocada.
- **Lógica de Resposta Interceptada (Fail-Closed)**: Garantir que, ao disparar um gatilho de crise, a requisição seja interrompida imediatamente, retornando uma mensagem estática de acolhimento e exibindo os telefones de apoio de forma proeminente.

---

## 5. Fase 4: Integração do Vercel AI SDK e Prompting TCC

Esta etapa engloba a configuração do mecanismo conversacional reativo utilizando o Vercel AI SDK e a criação do prompt de sistema alinhado com a abordagem da Terapia Cognitivo-Comportamental.

### Tarefas da Fase 4

- **Configuração do Streaming com `streamText`**: Implementar a rota de API conversacional utilizando a função `streamText` do Vercel AI SDK para enviar as respostas da Gemini API em tempo real ao cliente.
- **Estruturação do System Prompt de TCC**:
  - **Identidade e Limites de Escopo**: Declarar estritamente que a IA é um diário guiado e assistente de regulação emocional, sem habilitação para diagnosticar ou realizar tratamento clínico.
  - **Metodologia TCC**: Orientar a condução do diálogo através do Registro de Pensamentos Automáticos (RPA), questionamento socrático suave e identificação de distorções cognitivas (como catastrofização ou pensamento tudo-ou-nada).
  - **Disclaimers Recorrentes**: Programar lembretes periódicos a cada poucas trocas de mensagem reforçando a natureza educacional da ferramenta.
- **Injeção Dinâmica do Contexto da Sessão**: Incorporar o resumo da sessão anterior no cabeçalho do prompt do sistema antes de processar a mensagem do usuário.

---

## 6. Fase 5: Mecanismo de Memória de Longo Prazo e Sumarização Automática

Para evitar a perda de progresso emocional entre sessões e manter o contexto sem estourar os limites da janela ou encarecer o processamento, o CogniAI utiliza um fluxo de sumarização estruturada ao final de cada conversa.

### Tarefas da Fase 5

- **Definição do Schema JSON de Sumarização**: Criar o modelo estruturado utilizando bibliotecas de validação como Zod, contendo os campos de estado emocional dominante, gatilhos identificados, estratégias TCC praticadas e temas pendentes.
- **Execução da Sumarização com `generateObject`**: Configurar a chamada de fechamento de sessão via Vercel AI SDK utilizando `generateObject` para extrair o JSON de resumo da conversa encerrada.
- **Geração de Embeddings e Armazenamento**: Gerar os embeddings vetoriais do texto resumido e gravar o registro relacionando-o à conta do usuário no Supabase.
- **Rotina de Recuperação e Consolidação**: Desenvolver o mecanismo de leitura que busca o último resumo salvo para ser injetado na próxima inicialização de chat.

---

## 7. Fase 6: Interface de Usuário (UX/UI Acolhedora)

A experiência do usuário em uma aplicação de regulação emocional precisa transparecer segurança, serenidade e clareza. O front-end deve ser responsivo e integrar o streaming de texto suavemente.

### Tarefas da Fase 6

- **Integração do Hook `useChat`**: Conectar o componente de chat front-end ao hook `useChat` do Vercel AI SDK para gerenciamento de estado de mensagens e exibição reativa.
- **Design Visual Acolhedor**: Aplicar uma paleta de cores suaves (tons de azul, verde e cinza neutro), tipografia legível e espaçamento generoso para reduzir a sobrecarga cognitiva.
- **Componente Estático de Emergência**: Implementar um painel fixo ou modal de fácil acesso com botões diretos para ligação de emergência (CVV 188) e contatos de apoio.
- **Indicadores de Estado e Carregamento**: Adicionar sinalizadores visuais suaves para os momentos de análise de segurança, geração de streaming e salvamento de sessão.

---

## 8. Fase 7: Testes Clínicos de Borda, Validação e Deploy

A fase final foca na validação da segurança operacional, testes com cenários adversos de borda e implantação em ambiente de hospedagem gratuita.

### Tarefas da Fase 7

- **Testes Adversais de Injeção de Prompt**: Simular tentativas de burlar os limites do sistema (jailbreaks) para verificar se a IA mantém a recusal de diagnósticos e prescrição de medicamentos.
- **Bateria de Testes com Prompts de Crise de Borda**: Testar entradas com frases ambíguas ou veladas de desespero para validar se o middleware de segurança e a política fail-closed interceptam e exibem o CVV 188 corretamente.
- **Verificação de Performance e Latência**: Medir o tempo de resposta do guardrail paralelo no GroqCloud para assegurar que a intercepção ocorra em milissegundos sem prejudicar a experiência do usuário.
- **Deploy do Prototótipo em Nuvem**: Realizar o deploy do backend e front-end na Vercel, conectando as variáveis de ambiente e validando o funcionamento completo no ambiente de produção.
