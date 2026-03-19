import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import type { Config, FlywheelResult } from "./types";
import { BagsAPI } from "./bags-api";
import { logger } from "./logger";
import { sendWebhookNotification } from "./webhook";

export class FlywheelEngine {
  private api: BagsAPI;
  private config: Config;

  constructor(config: Config) {
    this.config = config;
    this.api = new BagsAPI(config);
  }

  /**
   * Execute the full flywheel cycle:
   * 1. Check for claimable rewards
   * 2. Claim all available rewards
   * 3. Calculate buyback amount
   * 4. Execute buyback
   */
  async execute(): Promise<FlywheelResult> {
    const result: FlywheelResult = {
      success: false,
      claimedAmount: 0,
      buybackAmount: 0,
      tokensReceived: "0",
      claimSignatures: [],
      timestamp: new Date(),
    };

    try {
      logger.flywheel("Starting flywheel cycle...");
      logger.divider();

      // Step 1: Check rewards
      logger.info(`Checking rewards for token: ${this.config.tokenMint}`);
      const rewards = await this.api.checkRewards(this.config.tokenMint);

      if (rewards.positions.length === 0) {
        logger.warn("No claimable positions found for this token");
        result.success = true;
        return result;
      }

      logger.info(`Found ${rewards.positions.length} claimable position(s)`);
      logger.info(`Total claimable: ${rewards.totalClaimableSOL.toFixed(6)} SOL`);

      // Check minimum threshold
      if (rewards.totalClaimableSOL < this.config.minClaimThreshold) {
        logger.warn(
          `Claimable amount (${rewards.totalClaimableSOL.toFixed(6)} SOL) is below threshold (${this.config.minClaimThreshold} SOL)`
        );
        result.success = true;
        return result;
      }

      logger.divider();

      // Step 2: Claim rewards
      logger.flywheel("Claiming rewards...");
      const balanceBefore = await this.api.getBalance();
      
      result.claimSignatures = await this.api.claimRewards(rewards.positions);
      
      // Wait a moment for balance to update
      await new Promise((resolve) => setTimeout(resolve, 2000));
      
      const balanceAfter = await this.api.getBalance();
      const actualClaimed = (balanceAfter - balanceBefore) / LAMPORTS_PER_SOL;
      result.claimedAmount = actualClaimed > 0 ? actualClaimed : rewards.totalClaimableSOL;

      logger.success(`Claimed approximately ${result.claimedAmount.toFixed(6)} SOL`);
      logger.divider();

      // Step 3: Calculate buyback amount
      const buybackPercentage = this.config.buybackPercentage / 100;
      result.buybackAmount = result.claimedAmount * buybackPercentage;

      if (result.buybackAmount <= 0) {
        logger.info("No buyback to execute (buyback percentage is 0 or no rewards claimed)");
        result.success = true;
        return result;
      }

      // Keep some SOL for transaction fees
      const reserveForFees = 0.01; // 0.01 SOL for fees
      const currentBalance = (await this.api.getBalance()) / LAMPORTS_PER_SOL;
      const maxBuybackAmount = Math.max(0, currentBalance - reserveForFees);
      
      if (result.buybackAmount > maxBuybackAmount) {
        logger.warn(`Reducing buyback amount to ${maxBuybackAmount.toFixed(6)} SOL to reserve fees`);
        result.buybackAmount = maxBuybackAmount;
      }

      if (result.buybackAmount < 0.001) {
        logger.warn("Buyback amount too small, skipping");
        result.success = true;
        return result;
      }

      // Step 4: Execute buyback
      logger.flywheel("Executing buyback...");
      const buybackLamports = Math.floor(result.buybackAmount * LAMPORTS_PER_SOL);
      
      const buybackResult = await this.api.executeBuyback(
        buybackLamports,
        this.config.tokenMint
      );

      result.buybackSignature = buybackResult.signature;
      result.tokensReceived = buybackResult.tokensReceived;
      result.success = true;

      logger.divider();
      logger.flywheel("Flywheel cycle complete!");
      logger.success(`Claimed: ${result.claimedAmount.toFixed(6)} SOL`);
      logger.success(`Bought back: ${result.buybackAmount.toFixed(6)} SOL worth of tokens`);
      logger.success(`Tokens received: ${result.tokensReceived}`);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error("Flywheel execution failed:", errorMessage);
      result.error = errorMessage;
    }

    // Send webhook notification
    await sendWebhookNotification(this.config, result);

    return result;
  }

  /**
   * Check current rewards without claiming
   */
  async checkRewards() {
    return this.api.checkRewards(this.config.tokenMint);
  }

  /**
   * Get wallet address
   */
  getWalletAddress(): string {
    return this.api.walletAddress;
  }
}
