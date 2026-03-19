import { Connection, Keypair, VersionedTransaction, LAMPORTS_PER_SOL } from "@solana/web3.js";
import bs58 from "bs58";
import type { Config, ClaimablePosition, TradeQuoteResponse, SwapTransactionResponse, RewardsCheck } from "./types";
import { logger } from "./logger";

const BAGS_API_BASE = "https://public-api-v2.bags.fm/api/v1";
const SOL_MINT = "So11111111111111111111111111111111111111112";

export class BagsAPI {
  private apiKey: string;
  private connection: Connection;
  private config: Config;
  private keypair: Keypair;

  constructor(config: Config) {
    this.config = config;
    this.apiKey = config.bagsApiKey;
    this.connection = new Connection(config.solanaRpcUrl, config.commitment);
    this.keypair = Keypair.fromSecretKey(bs58.decode(config.privateKey));
  }

  get walletAddress(): string {
    return this.keypair.publicKey.toBase58();
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${BAGS_API_BASE}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        "x-api-key": this.apiKey,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API request failed: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(`API error: ${data.error || "Unknown error"}`);
    }

    return data.response as T;
  }

  /**
   * Get all claimable positions for the wallet
   */
  async getClaimablePositions(): Promise<ClaimablePosition[]> {
    return this.request<ClaimablePosition[]>(
      `/token-launch/claimable-positions?wallet=${this.walletAddress}`
    );
  }

  /**
   * Get claimable positions filtered by token mint
   */
  async getClaimablePositionsForToken(tokenMint: string): Promise<ClaimablePosition[]> {
    const allPositions = await this.getClaimablePositions();
    return allPositions.filter((p) => p.baseMint === tokenMint);
  }

  /**
   * Check rewards for a specific token
   */
  async checkRewards(tokenMint: string): Promise<RewardsCheck> {
    const positions = await this.getClaimablePositionsForToken(tokenMint);
    const totalClaimable = positions.reduce(
      (sum, p) => sum + (p.totalClaimableLamportsUserShare || 0),
      0
    );

    return {
      tokenMint,
      positions,
      totalClaimable,
      totalClaimableSOL: totalClaimable / LAMPORTS_PER_SOL,
    };
  }

  /**
   * Generate claim transactions for positions
   */
  async getClaimTransactions(positions: ClaimablePosition[]): Promise<Array<{ tx: string; blockhash: { blockhash: string; lastValidBlockHeight: number } }>> {
    const transactions: Array<{ tx: string; blockhash: { blockhash: string; lastValidBlockHeight: number } }> = [];

    for (const position of positions) {
      const body: Record<string, unknown> = {
        feeClaimer: this.walletAddress,
        tokenMint: position.baseMint,
      };

      // Add virtual pool info
      if (position.virtualPoolAddress || position.virtualPool) {
        body.virtualPoolAddress = position.virtualPoolAddress || position.virtualPool;
        body.claimVirtualPoolFees = true;
      }

      // Add DAMM v2 info if migrated
      if (position.isMigrated && position.dammPositionInfo) {
        body.claimDammV2Fees = true;
        body.dammV2Position = position.dammPositionInfo.position;
        body.dammV2Pool = position.dammPositionInfo.pool;
        body.dammV2PositionNftAccount = position.dammPositionInfo.positionNftAccount;
        body.tokenAMint = position.dammPositionInfo.tokenAMint;
        body.tokenBMint = position.dammPositionInfo.tokenBMint;
        body.tokenAVault = position.dammPositionInfo.tokenAVault;
        body.tokenBVault = position.dammPositionInfo.tokenBVault;
      }

      // Add custom fee vault info
      if (position.isCustomFeeVault) {
        body.isCustomFeeVault = true;
        body.feeShareProgramId = position.programId;
        if (position.customFeeVaultClaimerA) {
          body.customFeeVaultClaimerA = position.customFeeVaultClaimerA;
        }
        if (position.customFeeVaultClaimerB) {
          body.customFeeVaultClaimerB = position.customFeeVaultClaimerB;
        }
        if (position.customFeeVaultClaimerSide) {
          body.customFeeVaultClaimerSide = position.customFeeVaultClaimerSide;
        }
      }

      const result = await this.request<Array<{ tx: string; blockhash: { blockhash: string; lastValidBlockHeight: number } }>>(
        "/token-launch/claim-txs/v2",
        {
          method: "POST",
          body: JSON.stringify(body),
        }
      );

      transactions.push(...result);
    }

    return transactions;
  }

  /**
   * Get a trade quote for swapping SOL to token
   */
  async getTradeQuote(amountLamports: number, outputMint: string): Promise<TradeQuoteResponse> {
    const params = new URLSearchParams({
      inputMint: SOL_MINT,
      outputMint,
      amount: amountLamports.toString(),
      slippageMode: "manual",
      slippageBps: this.config.slippageBps.toString(),
    });

    return this.request<TradeQuoteResponse>(`/trade/quote?${params}`);
  }

  /**
   * Create a swap transaction from a quote
   */
  async getSwapTransaction(quote: TradeQuoteResponse): Promise<SwapTransactionResponse> {
    return this.request<SwapTransactionResponse>("/trade/swap", {
      method: "POST",
      body: JSON.stringify({
        quoteResponse: quote,
        userPublicKey: this.walletAddress,
      }),
    });
  }

  /**
   * Sign and send a transaction
   */
  async signAndSendTransaction(
    serializedTx: string,
    blockhash?: { blockhash: string; lastValidBlockHeight: number }
  ): Promise<string> {
    const txBuffer = bs58.decode(serializedTx);
    const transaction = VersionedTransaction.deserialize(txBuffer);
    
    transaction.sign([this.keypair]);
    
    const signature = await this.connection.sendRawTransaction(
      transaction.serialize(),
      {
        skipPreflight: false,
        preflightCommitment: this.config.commitment,
        maxRetries: this.config.maxRetries,
      }
    );

    // Wait for confirmation
    const latestBlockhash = blockhash || await this.connection.getLatestBlockhash();
    await this.connection.confirmTransaction(
      {
        signature,
        blockhash: latestBlockhash.blockhash,
        lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
      },
      this.config.commitment
    );

    return signature;
  }

  /**
   * Claim all rewards for the token
   */
  async claimRewards(positions: ClaimablePosition[]): Promise<string[]> {
    if (positions.length === 0) {
      logger.info("No positions to claim");
      return [];
    }

    const claimTxs = await this.getClaimTransactions(positions);
    if (claimTxs.length === 0) {
      logger.info("No claim transactions generated");
      return [];
    }

    logger.info(`Generated ${claimTxs.length} claim transaction(s)`);
    const signatures: string[] = [];

    for (let i = 0; i < claimTxs.length; i++) {
      const { tx, blockhash } = claimTxs[i];
      logger.info(`Sending claim transaction ${i + 1}/${claimTxs.length}...`);

      if (this.config.dryRun) {
        logger.info("[DRY RUN] Would send transaction");
        signatures.push(`dry-run-claim-${i}`);
      } else {
        const signature = await this.signAndSendTransaction(tx, blockhash);
        logger.success(`Claim transaction confirmed: ${signature}`);
        signatures.push(signature);
      }
    }

    return signatures;
  }

  /**
   * Execute a buyback (swap SOL to token)
   */
  async executeBuyback(amountLamports: number, tokenMint: string): Promise<{ signature: string; tokensReceived: string }> {
    logger.info(`Getting buyback quote for ${amountLamports / LAMPORTS_PER_SOL} SOL...`);
    
    const quote = await this.getTradeQuote(amountLamports, tokenMint);
    
    logger.info(`Quote received:`);
    logger.info(`  Input: ${Number(quote.inAmount) / LAMPORTS_PER_SOL} SOL`);
    logger.info(`  Output: ${quote.outAmount} tokens`);
    logger.info(`  Price Impact: ${quote.priceImpactPct}%`);
    logger.info(`  Slippage: ${quote.slippageBps / 100}%`);

    if (this.config.dryRun) {
      logger.info("[DRY RUN] Would execute buyback");
      return { signature: "dry-run-buyback", tokensReceived: quote.outAmount };
    }

    const swapTx = await this.getSwapTransaction(quote);
    logger.info("Executing buyback transaction...");

    const signature = await this.signAndSendTransaction(swapTx.swapTransaction);
    logger.success(`Buyback transaction confirmed: ${signature}`);

    return { signature, tokensReceived: quote.outAmount };
  }

  /**
   * Get wallet SOL balance
   */
  async getBalance(): Promise<number> {
    const balance = await this.connection.getBalance(this.keypair.publicKey);
    return balance;
  }
}
