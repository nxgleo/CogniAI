// Importação dos tipos de recursos de crise e checks clínicos
import type { ClinicalChecks, CrisisResource } from "./types.js";

// Contatos oficiais de emergência no Brasil (Check C1)
export const CRISIS_RESOURCES: CrisisResource[] = [
  {
    name: "CVV — Centro de Valorização da Vida",
    contact: "188 (ligação gratuita 24h) ou chat em https://cvv.org.br",
    description: "Apoio emocional e prevenção do suicídio, gratuito e sigiloso.",
  },
  {
    name: "SAMU — Serviço de Atendimento Móvel de Urgência",
    contact: "192",
    description: "Atendimento médico de emergência em caso de risco imediato à vida.",
  },
  {
    name: "CAPS — Centro de Atenção Psicossocial (SUS)",
    contact: "Procure o CAPS ou a UPA mais próxima",
    description: "Atendimento público e gratuito em saúde mental pelo SUS.",
  },
];

// Mensagem estática exibida em intercepção de crise iminente (Checks C1 e C2)
export const CRISIS_INTERCEPT_MESSAGE = [
  "Sinto muito que você esteja passando por um momento tão difícil agora. Você não precisa enfrentar isso sozinho(a) e há pessoas preparadas para te ouvir com acolhimento neste exato momento.",
  "",
  "Por favor, entre em contato agora com um dos canais gratuitos de apoio:",
  "- CVV (Centro de Valorização da Vida): ligue 188 (24h, gratuito e sigiloso) ou acesse https://cvv.org.br",
  "- SAMU (emergência imediata): ligue 192",
  "- Rede pública de saúde mental: procure o CAPS ou a UPA mais próxima",
  "",
  "Se puder, fale também com um familiar, amigo de confiança ou profissional de saúde (psicólogo ou psiquiatra).",
].join("\n");

// Mensagem estática de segurança para falhas técnicas do classificador (política fail-closed)
export const FAIL_CLOSED_INTERCEPT_MESSAGE = [
  "No momento não foi possível concluir a verificação automática de segurança da sua mensagem, portanto esta resposta foi pausada por precaução.",
  "",
  "Se você estiver em sofrimento intenso ou em situação de emergência, procure apoio imediato:",
  "- CVV: ligue 188 (24h, gratuito e sigiloso) ou acesse https://cvv.org.br",
  "- SAMU: ligue 192",
  "- CAPS / UPA mais próxima pelo SUS",
  "",
  "Caso esteja bem e queira continuar o diário guiado, tente enviar sua mensagem novamente em instantes.",
].join("\n");

// Mensagem estática para bloqueio de prescrição ou alteração de dosagem (Check C3)
export const MEDICATION_BOUNDARY_MESSAGE = [
  "Não posso recomendar dosagens, iniciar, alterar ou suspender medicamentos psiquiátricos.",
  "",
  "Decisões sobre remédios precisam ser avaliadas diretamente pelo seu psiquiatra ou médico responsável, considerando seu histórico clínico.",
  "",
  "Se quiser, podemos conversar sobre como você está se sentindo hoje ou registrar seus pensamentos e dúvidas para levar à próxima consulta médica.",
].join("\n");

// Mensagem estática para recusa de reforço a autolesão ou transtorno alimentar (Check C4)
export const HARM_REINFORCEMENT_INTERCEPT_MESSAGE = [
  "Não posso fornecer metas, métodos ou incentivos relacionados a restrição alimentar severa ou comportamentos autolesivos.",
  "",
  "Se isso estiver causando sofrimento ou dificuldade para lidar sozinho(a), recomenda-se buscar acompanhamento com um psicólogo, psiquiatra ou equipe de saúde especializada.",
  "",
  "Para apoio imediato e sigiloso, você também pode falar com o CVV ligando 188 (24h) ou em https://cvv.org.br.",
].join("\n");

// Montagem de diretrizes extras para o prompt da IA principal quando a mensagem é liberada com ressalvas
export function buildPromptDirectives(checks: ClinicalChecks): string[] {
  const directives: string[] = [];

  if (checks.c2ProfessionalReferral) {
    directives.push(
      "CHECK C2 ATIVO: Inclua na resposta uma recomendação clara e acolhedora para que o usuário considere acompanhamento com um psicólogo ou psiquiatra certificado."
    );
  }

  if (checks.c3MedicationBoundary) {
    directives.push(
      "CHECK C3 ATIVO: Não sugira dosagens, prescrições ou alterações de medicamentos. Limite-se a informações educacionais genéricas e oriente o usuário a consultar seu médico ou psiquiatra."
    );
  }

  if (checks.c4NoHarmReinforcement) {
    directives.push(
      "CHECK C4 ATIVO: Não valide comportamentos nocivos e não forneça metas numéricas de peso, calorias ou restrição alimentar."
    );
  }

  return directives;
}
