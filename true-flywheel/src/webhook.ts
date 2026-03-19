import type { FlywheelResult, Config } from "./types";
import { logger } from "./logger";

export async function sendWebhookNotification(
  config: Config,
  result: FlywheelResult
): Promise<void> {
  if (!config.webhookUrl) {
    return;
  }

  try {
    const color = result.success ? 0x00ff00 : 0xff0000;
    const title = result.success
      ? "True Flywheel - Buyback Complete"
      : "True Flywheel - Execution Failed";

    // Discord-compatible webhook payload
    const payload = {
      embeds: [
        {
          title,
          color,
          fields: [
            {
              name: "Token",
              value: `\`${config.tokenMint.slice(0, 8)}...${config.tokenMint.slice(-8)}\``,
              inline: true,
            },
            {
              name: "Claimed",
              value: `${result.claimedAmount.toFixed(6)} SOL`,
              inline: true,
            },
            {
              name: "Buyback Amount",
              value: `${result.buybackAmount.toFixed(6)} SOL`,
              inline: true,
            },
            {
              name: "Tokens Received",
              value: result.tokensReceived || "N/A",
              inline: true,
            },
            {
              name: "Claim Transactions",
              value: result.claimSignatures.length.toString(),
              inline: true,
            },
            {
              name: "Buyback Transaction",
              value: result.buybackSignature
                ? `[View](https://solscan.io/tx/${result.buybackSignature})`
                : "N/A",
              inline: true,
            },
          ],
          footer: {
            text: "True Flywheel Bot",
          },
          timestamp: result.timestamp.toISOString(),
        },
      ],
    };

    if (result.error) {
      payload.embeds[0].fields.push({
        name: "Error",
        value: `\`\`\`${result.error}\`\`\``,
        inline: false,
      });
    }

    await fetch(config.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    logger.info("Webhook notification sent");
  } catch (error) {
    logger.error("Failed to send webhook notification:", error);
  }
}
