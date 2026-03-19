import { Commitment } from "@solana/web3.js";

export interface Config {
  // Required
  bagsApiKey: string;
  solanaRpcUrl: string;
  privateKey: string;
  tokenMint: string;

  // Optional with defaults
  buybackPercentage: number;
  minClaimThreshold: number;
  slippageBps: number;
  cronSchedule: string;
  dryRun: boolean;
  webhookUrl?: string;
  commitment: Commitment;
  priorityFeeLamports: number;
  maxRetries: number;
}

export interface ClaimablePosition {
  programId: string;
  isCustomFeeVault: boolean;
  baseMint: string;
  quoteMint?: string;
  virtualPool?: string;
  virtualPoolAddress?: string;
  virtualPoolClaimableAmount?: number;
  virtualPoolClaimableLamportsUserShare?: number;
  dammPoolClaimableAmount?: number;
  dammPoolClaimableLamportsUserShare?: number;
  isMigrated: boolean;
  dammPoolAddress?: string;
  dammPositionInfo?: DammPositionInfo;
  totalClaimableLamportsUserShare: number;
  claimableDisplayAmount?: number;
  user?: string;
  claimerIndex?: number;
  userBps?: number;
  customFeeVault?: string;
  customFeeVaultClaimerA?: string;
  customFeeVaultClaimerB?: string;
  customFeeVaultClaimerSide?: "A" | "B";
  customFeeVaultBalance?: number;
  customFeeVaultBps?: number;
}

export interface DammPositionInfo {
  position: string;
  pool: string;
  positionNftAccount: string;
  tokenAMint: string;
  tokenBMint: string;
  tokenAVault: string;
  tokenBVault: string;
}

export interface TradeQuoteResponse {
  requestId: string;
  contextSlot: number;
  inAmount: string;
  inputMint: string;
  outAmount: string;
  outputMint: string;
  minOutAmount: string;
  otherAmountThreshold: string;
  priceImpactPct: string;
  slippageBps: number;
  routePlan: RoutePlanLeg[];
  platformFee?: PlatformFee;
  outTransferFee?: string;
  simulatedComputeUnits?: number;
}

export interface RoutePlanLeg {
  venue: string;
  inAmount: string;
  outAmount: string;
  inputMint: string;
  outputMint: string;
  inputMintDecimals: number;
  outputMintDecimals: number;
  marketKey: string;
  data: string;
}

export interface PlatformFee {
  amount: string;
  feeBps: number;
  feeAccount: string;
  segmenterFeeAmount: string;
  segmenterFeePct: number;
}

export interface SwapTransactionResponse {
  swapTransaction: string;
  computeUnitLimit: number;
  lastValidBlockHeight: number;
  prioritizationFeeLamports: number;
}

export interface FlywheelResult {
  success: boolean;
  claimedAmount: number;
  buybackAmount: number;
  tokensReceived: string;
  claimSignatures: string[];
  buybackSignature?: string;
  error?: string;
  timestamp: Date;
}

export interface RewardsCheck {
  tokenMint: string;
  positions: ClaimablePosition[];
  totalClaimable: number;
  totalClaimableSOL: number;
}
