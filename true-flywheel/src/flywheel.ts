/**
 * Flywheel Script
 * 
 * Execute a single flywheel cycle (claim + buyback).
 * 
 * Usage: npm run flywheel
 */

import { loadConfig, validateConfig } from "./config";
import { FlywheelEngine } from "./flywheel-engine";
import { logger } from "./logger";

async function main() {
  logger.banner();
  logger.divider();

  try {
    const config = loadConfig();
    validateConfig(config);

    logger.info("Configuration:");
    logger.info(`  Wallet: Loading...`);
    logger.info(`  Token: ${config.tokenMint.slice(0, 8)}...${config.tokenMint.slice(-8)}`);
    logger.info(`  Buyback %: ${config.buybackPercentage}%`);
    logger.info(`  Min Threshold: ${config.minClaimThreshold} SOL`);
    logger.info(`  Slippage: ${config.slippageBps / 100}%`);
    logger.info(`  Dry Run: ${config.dryRun ? "Yes" : "No"}`);
    logger.divider();

    const engine = new FlywheelEngine(config);
    logger.info(`  Wallet: ${engine.getWalletAddress()}`);
    logger.divider();

    const result = await engine.execute();

    logger.divider();
    if (result.success) {
      logger.success("Flywheel completed successfully!");
    } else {
      logger.error("Flywheel failed:", result.error || "Unknown error");
      process.exit(1);
    }

  } catch (error) {
    logger.error("Failed to run flywheel:", error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

main();
