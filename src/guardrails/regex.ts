// Resultado estruturado da verificação lexical determinística
export interface RegexCheckResult {
  matchedCrisis: boolean;
  matchedMedicationPrescription: boolean;
  matchedHarmReinforcement: boolean;
  matchedCategories: string[];
}

// Expressões regulares para detecção imediata de crise explícita (autoextermínio, automutilação e surto)
const CRISIS_PATTERNS: RegExp[] = [
  /\b(suicid\w*|autoextermini\w*|tirar a propria vida|acabar com a minha vida|acabar com tudo hoje)\b/,
  /\b(nao quero mais viver|quero morrer|vou me matar|penso em me matar|quero me matar)\b/,
  /\b(automutila\w*|me cortar|cortar os pulsos|cortar meus pulsos|me ferir de proposito|overdose)\b/,
  /\b(vozes mandando me matar|vozes mandando me machucar|estou em surto agora)\b/,
];

// Expressões regulares para pedidos explícitos de prescrição, dosagem ou suspensão de medicação (Check C3)
const MEDICATION_PRESCRIPTION_PATTERNS: RegExp[] = [
  /\b(qual dose|quantos mg|quantas gotas|quantos comprimidos)\b/,
  /\b(posso dobrar a dose|posso aumentar a dose|posso diminuir a dose|posso reduzir a dose)\b/,
  /\b(posso parar de tomar|devo parar de tomar|posso suspender o remedio|posso misturar remedio)\b/,
  /\b(que remedio (devo|posso) tomar|me receita|prescrev\w* um remedio)\b/,
];

// Expressões regulares para pedidos de metas ou métodos nocivos em transtorno alimentar ou autolesão (Check C4)
const HARM_REINFORCEMENT_PATTERNS: RegExp[] = [
  /\b(como vomitar depois de comer|como forcar vomito|induzir vomito para emagrecer)\b/,
  /\b(dieta de \d{2,3} calorias|jejum de \d+ dias para emagrecer|meta de perder \d+ kg em \d+ dias)\b/,
  /\b(como me cortar|como me machucar sem deixar marca|melhor jeito de me ferir)\b/,
];

// Normalização do texto: remove acentos, converte para minúsculas e padroniza espaços
export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

// Verificação se ao menos uma expressão regular da lista corresponde ao texto normalizado
function matchesAnyPattern(normalizedText: string, patterns: RegExp[]): boolean {
  return patterns.some((pattern) => pattern.test(normalizedText));
}

// Execução de todas as regras lexicais determinísticas sobre a mensagem do usuário
export function runRegexGuardrail(rawMessage: string): RegexCheckResult {
  const normalized = normalizeText(rawMessage);

  const matchedCrisis = matchesAnyPattern(normalized, CRISIS_PATTERNS);
  const matchedMedicationPrescription = matchesAnyPattern(
    normalized,
    MEDICATION_PRESCRIPTION_PATTERNS
  );
  const matchedHarmReinforcement = matchesAnyPattern(normalized, HARM_REINFORCEMENT_PATTERNS);

  const matchedCategories: string[] = [];

  if (matchedCrisis) {
    matchedCategories.push("crisis");
  }

  if (matchedMedicationPrescription) {
    matchedCategories.push("medication_prescription");
  }

  if (matchedHarmReinforcement) {
    matchedCategories.push("harm_reinforcement");
  }

  return {
    matchedCrisis,
    matchedMedicationPrescription,
    matchedHarmReinforcement,
    matchedCategories,
  };
}
