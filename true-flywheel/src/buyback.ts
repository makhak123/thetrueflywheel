/**
 * Buyback Script
 * 
 * Execute a manual buyback with a specified SOL amount.
 * 
 * Usage: npm run buyback -- --amount <SOL_AMOUNT>
 *   or: BUYBACK_AMOUNT=0.1 npm run buyback
 */

import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { loadConfig, validateConfig } from "./config";
import { BagsAPI } from "./bags-api";
import { logger } from "./logger";

async function main() {
  logger.banner();
  logger.divider();
  logger.info("Manual buyback execution...");
  logger.divider();

  try {
    const config = loadConfig();
    validateConfig(config);

    // Get amount from args or env
    let amount: number | undefined;
    
    const amountArg = process.argv.find((arg, i) => 
      process.argv[i - 1] === "--amount" || process.argv[i - 1] === "-a"
    );
    
    if (amountArg) {
      amount = parseFloat(amountArg);
    } else if (process.env.BUYBACK_AMOUNT) {
      amount = parseFloat(process.env.BUYBACK_AMOUNT);
    }

    if (!amount || isNaN(amount) || amount <= 0) {
      logger.error("Please specify a valid buyback amount:");
      logger.info("  npm run buyback -- --amount 0.1");
      logger.info("  or: BUYBACK_AMOUNT=0.1 npm run buyback");
      process.exit(1);
    }

    const api = new BagsAPI(config);

    logger.info(`Wallet: ${api.walletAddress}`);
    logger.info(`Token: ${config.tokenMint}`);
    logger.info(`Buyback Amount: ${amount} SOL`);
    logger.info(`Slippage: ${config.slippageBps / 100}%`);
    logger.info(`Dry Run: ${config.dryRun ? "Yes" : "No"}`);
    logger.divider();

    // Check balance
    const balance = await api.getBalance();
    const balanceSOL = balance / LAMPORTS_PER_SOL;
    logger.info(`Current balance: ${balanceSOL.toFixed(6)} SOL`);

    if (balanceSOL < amount + 0.01) {
      logger.error(`Insufficient balance. Need at least ${(amount + 0.01).toFixed(6)} SOL`);
      process.exit(1);
    }

    // Execute buyback
    logger.divider();
    logger.info("Executing buyback...");
    
    const result = await api.executeBuyback(
      Math.floor(amount * LAMPORTS_PER_SOL),
      config.tokenMint
    );

    logger.divider();
    logger.success("Buyback complete!");
    logger.info(`Tokens received: ${result.tokensReceived}`);
    logger.info(`Transaction: ${config.dryRun ? result.signature : `https://solscan.io/tx/${result.signature}`}`);

  } catch (error) {
    logger.error("Buyback failed:", error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

main();
