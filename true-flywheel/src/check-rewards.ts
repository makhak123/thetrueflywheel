/**
 * Check Rewards Script
 * 
 * Check your claimable creator rewards without claiming them.
 * 
 * Usage: npm run check
 */

import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { loadConfig, validateConfig } from "./config";
import { FlywheelEngine } from "./flywheel-engine";
import { logger } from "./logger";

async function main() {
  logger.banner();
  logger.divider();
  logger.info("Checking rewards...");
  logger.divider();

  try {
    const config = loadConfig();
    validateConfig(config);

    const engine = new FlywheelEngine(config);

    logger.info(`Wallet: ${engine.getWalletAddress()}`);
    logger.info(`Token: ${config.tokenMint}`);
    logger.divider();

    const rewards = await engine.checkRewards();

    if (rewards.positions.length === 0) {
      logger.warn("No claimable positions found for this token.");
      logger.info("\nPossible reasons:");
      logger.info("  - No rewards have accumulated yet");
      logger.info("  - Rewards were already claimed");
      logger.info("  - Wrong token mint address");
      logger.info("  - Wallet is not a creator/fee recipient for this token");
      return;
    }

    logger.success(`Found ${rewards.positions.length} claimable position(s)`);
    logger.divider();

    for (let i = 0; i < rewards.positions.length; i++) {
      const position = rewards.positions[i];
      logger.info(`Position ${i + 1}:`);
      logger.info(`  Token: ${position.baseMint.slice(0, 8)}...${position.baseMint.slice(-8)}`);
      logger.info(`  Migrated: ${position.isMigrated ? "Yes (DAMM V2)" : "No (Virtual Pool)"}`);
      logger.info(`  Custom Fee Vault: ${position.isCustomFeeVault ? "Yes" : "No"}`);

      if (position.virtualPoolClaimableAmount) {
        const amount = position.virtualPoolClaimableAmount / LAMPORTS_PER_SOL;
        logger.info(`  Virtual Pool Claimable: ${amount.toFixed(6)} SOL`);
      }

      if (position.dammPoolClaimableAmount) {
        const amount = position.dammPoolClaimableAmount / LAMPORTS_PER_SOL;
        logger.info(`  DAMM Pool Claimable: ${amount.toFixed(6)} SOL`);
      }

      const totalShare = position.totalClaimableLamportsUserShare / LAMPORTS_PER_SOL;
      logger.info(`  Your Share: ${totalShare.toFixed(6)} SOL`);
      logger.divider();
    }

    logger.success(`Total Claimable: ${rewards.totalClaimableSOL.toFixed(6)} SOL`);

    // Show what would happen if flywheel runs
    const buybackAmount = rewards.totalClaimableSOL * (config.buybackPercentage / 100);
    logger.divider();
    logger.info("If flywheel runs:");
    logger.info(`  Claimed: ${rewards.totalClaimableSOL.toFixed(6)} SOL`);
    logger.info(`  Buyback (${config.buybackPercentage}%): ${buybackAmount.toFixed(6)} SOL`);
    logger.info(`  Min Threshold: ${config.minClaimThreshold} SOL`);
    logger.info(
      `  Above Threshold: ${rewards.totalClaimableSOL >= config.minClaimThreshold ? "Yes" : "No"}`
    );

  } catch (error) {
    logger.error("Failed to check rewards:", error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

main();
