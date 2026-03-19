import dotenv from "dotenv";
import { Commitment } from "@solana/web3.js";
import type { Config } from "./types";

dotenv.config();

function getEnvVar(key: string, required: boolean = true): string {
  const value = process.env[key];
  if (required && !value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value || "";
}

function getEnvNumber(key: string, defaultValue: number): number {
  const value = process.env[key];
  if (!value) return defaultValue;
  const parsed = parseFloat(value);
  if (isNaN(parsed)) {
    throw new Error(`Invalid number for environment variable: ${key}`);
  }
  return parsed;
}

function getEnvBoolean(key: string, defaultValue: boolean): boolean {
  const value = process.env[key];
  if (!value) return defaultValue;
  return value.toLowerCase() === "true";
}

export function loadConfig(): Config {
  return {
    // Required
    bagsApiKey: getEnvVar("BAGS_API_KEY"),
    solanaRpcUrl: getEnvVar("SOLANA_RPC_URL"),
    privateKey: getEnvVar("PRIVATE_KEY"),
    tokenMint: getEnvVar("TOKEN_MINT"),

    // Optional with defaults
    buybackPercentage: getEnvNumber("BUYBACK_PERCENTAGE", 100),
    minClaimThreshold: getEnvNumber("MIN_CLAIM_THRESHOLD", 0.01),
    slippageBps: getEnvNumber("SLIPPAGE_BPS", 500),
    cronSchedule: getEnvVar("CRON_SCHEDULE", false) || "0 0 */6 * * *",
    dryRun: getEnvBoolean("DRY_RUN", false),
    webhookUrl: getEnvVar("WEBHOOK_URL", false) || undefined,
    commitment: (getEnvVar("COMMITMENT", false) || "confirmed") as Commitment,
    priorityFeeLamports: getEnvNumber("PRIORITY_FEE_LAMPORTS", 10000),
    maxRetries: getEnvNumber("MAX_RETRIES", 3),
  };
}

export function validateConfig(config: Config): void {
  // Validate buyback percentage
  if (config.buybackPercentage < 0 || config.buybackPercentage > 100) {
    throw new Error("BUYBACK_PERCENTAGE must be between 0 and 100");
  }

  // Validate slippage
  if (config.slippageBps < 1 || config.slippageBps > 10000) {
    throw new Error("SLIPPAGE_BPS must be between 1 and 10000");
  }

  // Validate min claim threshold
  if (config.minClaimThreshold < 0) {
    throw new Error("MIN_CLAIM_THRESHOLD must be non-negative");
  }

  // Validate token mint format (basic check)
  if (config.tokenMint.length < 32 || config.tokenMint.length > 44) {
    throw new Error("TOKEN_MINT appears to be invalid");
  }

  // Validate private key format (basic check)
  if (config.privateKey.length < 64) {
    throw new Error("PRIVATE_KEY appears to be invalid");
  }
}
