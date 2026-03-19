<p align="center">
  <img src="assets/logo.png" alt="True Flywheel Logo" width="150" />
</p>

<h1 align="center">True Flywheel</h1>

<p align="center">
  <strong>Automated Buyback Bot using Bags Creator Rewards</strong>
</p>

<p align="center">
  Automatically claim your creator rewards from <a href="https://bags.fm">bags.fm</a> and buy back your token to create a sustainable flywheel effect.
</p>

---

## What is True Flywheel?

True Flywheel is an automated bot that creates a sustainable token flywheel by:

1. **Claiming** creator rewards/fees from your Bags token
2. **Buying back** your token with the claimed SOL
3. **Repeating** on a configurable schedule

This creates continuous buy pressure on your token, funded by trading fees - the ultimate flywheel.

## Features

- **Automated Claiming** - Claims rewards from virtual pools, DAMM V2 pools, and custom fee vaults
- **Automatic Buybacks** - Swaps claimed SOL for your token via Bags API
- **Configurable Schedule** - Run on any cron schedule (default: every 6 hours)
- **Configurable Percentage** - Choose what % of rewards to use for buybacks
- **Minimum Threshold** - Only trigger when rewards exceed a minimum amount
- **Discord/Slack Notifications** - Get notified when buybacks execute
- **Dry Run Mode** - Test without executing transactions
- **Comprehensive Logging** - See exactly what's happening

## Prerequisites

- Node.js 18+
- A Bags API key from [dev.bags.fm](https://dev.bags.fm)
- A Solana wallet with creator rewards to claim
- Your token's mint address

## Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/true-flywheel.git
cd true-flywheel

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your configuration
nano .env
```

## Configuration

Edit your `.env` file with the following values:

```bash
# Required
BAGS_API_KEY=your_bags_api_key_here
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
PRIVATE_KEY=your_base58_encoded_private_key
TOKEN_MINT=your_token_mint_address

# Optional
BUYBACK_PERCENTAGE=100      # Use 100% of claimed rewards for buyback
MIN_CLAIM_THRESHOLD=0.01    # Minimum 0.01 SOL to trigger
SLIPPAGE_BPS=500            # 5% slippage tolerance
CRON_SCHEDULE=0 0 */6 * * * # Every 6 hours
DRY_RUN=false               # Set to true to test without transactions
WEBHOOK_URL=                # Discord/Slack webhook for notifications
```

## Usage

### Check Your Rewards

See how much you can claim without executing any transactions:

```bash
npm run check
```

### Run Single Flywheel Cycle

Execute one claim + buyback cycle:

```bash
npm run flywheel
```

### Start Automated Bot

Run the bot continuously on a schedule:

```bash
npm start
```

### Claim Only (No Buyback)

Just claim rewards without buying back:

```bash
npm run claim
```

### Manual Buyback

Execute a manual buyback with a specific amount:

```bash
npm run buyback -- --amount 0.5
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run check` | Check claimable rewards |
| `npm run claim` | Claim rewards only |
| `npm run buyback -- --amount X` | Manual buyback |
| `npm run flywheel` | Single claim + buyback cycle |
| `npm start` | Start automated bot |
| `npm run build` | Build TypeScript |
| `npm run dev` | Run main bot in dev mode |

## How It Works

### Claiming Rewards

The bot uses the [Bags API](https://docs.bags.fm) to:

1. Fetch all claimable positions for your wallet
2. Filter positions for your specific token
3. Generate claim transactions for each position
4. Sign and submit transactions to claim rewards

### Executing Buybacks

After claiming, the bot:

1. Gets a trade quote from Bags (SOL -> your token)
2. Creates a swap transaction
3. Signs and submits the buyback transaction
4. Reports how many tokens were purchased

### Position Types Supported

- **Virtual Pool Fees** - Pre-graduation trading fees
- **DAMM V2 Pool Fees** - Post-graduation trading fees  
- **Custom Fee Vaults V1** - Custom fee sharing arrangements
- **Custom Fee Vaults V2** - New fee sharing program

## Example Output

```
╔═══════════════════════════════════════════════════════════╗
║   TRUE FLYWHEEL                                           ║
║   Automated Buyback Bot using Bags Creator Rewards        ║
╚═══════════════════════════════════════════════════════════╝

────────────────────────────────────────────────────────────
INFO  [2024-01-15T12:00:00Z] Checking rewards for token: 7xKX...
INFO  [2024-01-15T12:00:01Z] Found 2 claimable position(s)
INFO  [2024-01-15T12:00:01Z] Total claimable: 0.523000 SOL
────────────────────────────────────────────────────────────
FLYWHEEL [2024-01-15T12:00:01Z] Claiming rewards...
INFO  [2024-01-15T12:00:02Z] Generated 2 claim transaction(s)
SUCCESS [2024-01-15T12:00:05Z] Claim transaction confirmed: 5xKX...
SUCCESS [2024-01-15T12:00:08Z] Claim transaction confirmed: 3yMN...
────────────────────────────────────────────────────────────
FLYWHEEL [2024-01-15T12:00:08Z] Executing buyback...
INFO  [2024-01-15T12:00:09Z] Quote received:
INFO  [2024-01-15T12:00:09Z]   Input: 0.523 SOL
INFO  [2024-01-15T12:00:09Z]   Output: 1,234,567 tokens
INFO  [2024-01-15T12:00:09Z]   Price Impact: 0.12%
SUCCESS [2024-01-15T12:00:12Z] Buyback transaction confirmed: 8zAB...
────────────────────────────────────────────────────────────
FLYWHEEL [2024-01-15T12:00:12Z] Flywheel cycle complete!
SUCCESS [2024-01-15T12:00:12Z] Claimed: 0.523000 SOL
SUCCESS [2024-01-15T12:00:12Z] Bought back: 0.523000 SOL worth of tokens
SUCCESS [2024-01-15T12:00:12Z] Tokens received: 1234567
```

## Deployment

### Running with PM2

```bash
npm install -g pm2
npm run build
pm2 start dist/index.js --name true-flywheel
pm2 save
```

### Running with Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
CMD ["npm", "start"]
```

```bash
docker build -t true-flywheel .
docker run -d --env-file .env true-flywheel
```

### Running on a VPS

1. Set up a VPS (DigitalOcean, Hetzner, etc.)
2. Clone and configure the repo
3. Use PM2 or systemd to keep it running

## Security

- **Never commit your `.env` file** - It's in `.gitignore` for a reason
- **Use a dedicated wallet** - Don't use your main wallet
- **Test with dry run first** - Set `DRY_RUN=true` to test
- **Use a private RPC** - Public RPCs can be unreliable

## API Reference

This bot uses the [Bags Public API v2](https://docs.bags.fm):

- `GET /token-launch/claimable-positions` - Get claimable rewards
- `POST /token-launch/claim-txs/v2` - Generate claim transactions
- `GET /trade/quote` - Get swap quotes
- `POST /trade/swap` - Create swap transactions

## Troubleshooting

### "No claimable positions found"

- Verify your token mint address is correct
- Ensure your wallet is a creator/fee recipient
- Check if rewards have already been claimed

### "Transaction failed"

- Check your wallet has enough SOL for fees
- Try increasing slippage (`SLIPPAGE_BPS`)
- Check RPC endpoint is working

### "API key invalid"

- Get a new API key from [dev.bags.fm](https://dev.bags.fm)
- Ensure no extra spaces in your `.env` file

## Contributing

Contributions are welcome! Please open an issue or PR.

## License

MIT License - see [LICENSE](LICENSE)

## Disclaimer

This software is provided as-is. Use at your own risk. Always test with small amounts first and understand the code before running with real funds.

---

<p align="center">
  Built with love for the Bags community
</p>
