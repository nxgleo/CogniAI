// Carregamento das variáveis de ambiente do arquivo .env
import "dotenv/config";

// Definição do tipo das configurações da aplicação
interface EnvConfig {
  port: number;
  nodeEnv: string;
}

// Conversão e validação da porta do servidor
function parsePort(rawPort: string | undefined): number {
  const port = Number(rawPort ?? 3000);

  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`Variável PORT inválida: "${rawPort}". Informe um número inteiro positivo.`);
  }

  return port;
}

// Exportação das configurações centralizadas da aplicação
export const env: EnvConfig = {
  port: parsePort(process.env.PORT),
  nodeEnv: process.env.NODE_ENV ?? "development",
};
