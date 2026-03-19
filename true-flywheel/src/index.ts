/**
 * True Flywheel - Main Entry Point
 * 
 * Automated buyback bot that runs on a schedule.
 * 
 * Usage: npm start
 */

import { CronJob } from "cron";
import { loadConfig, validateConfig } from "./config";
import { FlywheelEngine } from "./flywheel-engine";
import { logger } from "./logger";

async function runFlywheel(engine: FlywheelEngine): Promise<void> {
  try {
    await engine.execute();
  } catch (error) {
    logger.error("Flywheel execution error:", error instanceof Error ? error.message : String(error));
  }
}

async function main() {
  logger.banner();
  logger.divider();

  try {
    const config = loadConfig();
    validateConfig(config);

    const engine = new FlywheelEngine(config);

    logger.info("True Flywheel Bot Started");
    logger.divider();
    logger.info("Configuration:");
    logger.info(`  Wallet: ${engine.getWalletAddress()}`);
    logger.info(`  Token: ${config.tokenMint.slice(0, 8)}...${config.tokenMint.slice(-8)}`);
    logger.info(`  Buyback %: ${config.buybackPercentage}%`);
    logger.info(`  Min Threshold: ${config.minClaimThreshold} SOL`);
    logger.info(`  Slippage: ${config.slippageBps / 100}%`);
    logger.info(`  Schedule: ${config.cronSchedule}`);
    logger.info(`  Dry Run: ${config.dryRun ? "Yes" : "No"}`);
    logger.info(`  Webhook: ${config.webhookUrl ? "Enabled" : "Disabled"}`);
    logger.divider();

    // Run immediately on startup
    logger.flywheel("Running initial flywheel cycle...");
    await runFlywheel(engine);

    // Set up cron job for scheduled execution
    const job = new CronJob(
      config.cronSchedule,
      () => {
        logger.flywheel(`Scheduled flywheel cycle triggered at ${new Date().toISOString()}`);
        runFlywheel(engine);
      },
      null, // onComplete
      true, // start
      "UTC" // timezone
    );

    logger.divider();
    logger.success("Cron job scheduled");
    logger.info(`Next run: ${job.nextDate().toISO()}`);
    logger.divider();
    logger.info("Bot is running. Press Ctrl+C to stop.");

    // Handle graceful shutdown
    process.on("SIGINT", () => {
      logger.info("\nShutting down...");
      job.stop();
      process.exit(0);
    });

    process.on("SIGTERM", () => {
      logger.info("\nShutting down...");
      job.stop();
      process.exit(0);
    });

  } catch (error) {
    logger.error("Failed to start bot:", error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

main();
