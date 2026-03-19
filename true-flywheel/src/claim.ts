/**
 * Claim Script
 * 
 * Claim creator rewards without executing buyback.
 * 
 * Usage: npm run claim
 */

import { loadConfig, validateConfig } from "./config";
import { BagsAPI } from "./bags-api";
import { logger } from "./logger";

async function main() {
  logger.banner();
  logger.divider();
  logger.info("Claiming rewards only (no buyback)...");
  logger.divider();

  try {
    const config = loadConfig();
    validateConfig(config);

    const api = new BagsAPI(config);

    logger.info(`Wallet: ${api.walletAddress}`);
    logger.info(`Token: ${config.tokenMint}`);
    logger.info(`Dry Run: ${config.dryRun ? "Yes" : "No"}`);
    logger.divider();

    // Get claimable positions
    const rewards = await api.checkRewards(config.tokenMint);

    if (rewards.positions.length === 0) {
      logger.warn("No claimable positions found");
      return;
    }

    logger.info(`Found ${rewards.positions.length} claimable position(s)`);
    logger.info(`Total claimable: ${rewards.totalClaimableSOL.toFixed(6)} SOL`);
    logger.divider();

    // Claim rewards
    logger.info("Claiming rewards...");
    const signatures = await api.claimRewards(rewards.positions);

    logger.divider();
    logger.success(`Claimed ${rewards.totalClaimableSOL.toFixed(6)} SOL`);
    logger.info(`Transactions: ${signatures.length}`);

    signatures.forEach((sig, i) => {
      logger.info(`  ${i + 1}. ${config.dryRun ? sig : `https://solscan.io/tx/${sig}`}`);
    });

  } catch (error) {
    logger.error("Claim failed:", error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

main();
