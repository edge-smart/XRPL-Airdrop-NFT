# XDX Airdrop Instructions

## Overview
This project will airdrop **1 XDX token** to each of the **17 unique NFT holders** from the collection issued by `rBKRjtYdxJkFdnbbk2u2JWh4ZUyszGXrTR`.

## Current Status
- ✅ **17 unique holders** identified
- ✅ **102 total NFTs** in the collection
- ✅ **Script modified** to distribute 1 XDX per holder (not per NFT)
- ✅ **Configuration file** updated with correct settings

## Required Information
You need to provide:

1. **Your wallet seed** (the one with 1000 XDX tokens)
2. **XDX token issuer address** (who issued the XDX token)

## Setup Steps

### 1. Update Configuration
Edit `tokenconfig.json` and replace:
- `"YOUR_WALLET_SEED_HERE"` with your actual wallet seed
- `"YOUR_XDX_TOKEN_ISSUER_ADDRESS"` with the XDX token issuer address

### 2. Verify Your Setup
Run the setup checker:
```bash
node setup_xdx_airdrop.js
```

### 3. Execute the Airdrop
```bash
node tokenairdrop.js
```

## What Will Happen
1. Script connects to XRPL network
2. Fetches all 17 NFT holders
3. Checks each holder has a trustline for XDX token
4. Sends exactly 1 XDX to each eligible holder
5. Creates `Tokenpayouts.json` with detailed results

## Expected Results
- **17 transactions** will be sent
- Each holder receives **1 XDX token**
- Total cost: **17 XDX tokens** + XRP for transaction fees
- Remaining in your wallet: **983 XDX tokens**

## Important Notes
- ⚠️ **Test first**: Consider testing on XRPL Testnet before mainnet
- ⚠️ **Trustlines required**: Recipients must have trustlines for XDX token
- ⚠️ **Transaction fees**: Ensure you have enough XRP for fees
- ⚠️ **Security**: Keep your wallet seed secure

## Troubleshooting
- If some transactions fail, check the `Tokenpayouts.json` file for details
- Failed transactions are usually due to missing trustlines
- Ensure your wallet has sufficient XRP for transaction fees

## Support
If you need help, check the original project documentation or contact the developer.
