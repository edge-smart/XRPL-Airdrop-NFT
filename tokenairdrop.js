const { settings, blacklist } = require('./tokenconfig.json');
const xrpl = require('xrpl');
const axios = require('axios');
const fs = require('node:fs');

let client;

const runAirdrop = async () => {
	var data = null;
	// Get the NFTs from the XRPL Services API
	try {
		const response = await axios.get(`https://api.xrpldata.com/api/v1/xls20-nfts/issuer/${settings.nftIssuer}/taxon/${settings.taxon}`)
		data = response.data.data;
	} catch (error) {
		console.log(`There was an error getting that collection information from the XRPL Services API`);
		return;
	}
	if (!data || !data.nfts.length) {
		console.log(`There are no NFTs in that collection`);
		return;
	}
	// Iterate through the NFTs and get the holders and the amount they hold
	const nfts = data.nfts;
	console.log(`There are ${nfts.length} NFTs in the collection`);
	var holders = {};
	var holderCount = 0;
	var splitShare = 0;
	var checked = [];

	// Get wallet from provided Seed and connect to XRPL
	let wallet;
	try {
		// Try to create wallet from seed first
		wallet = xrpl.Wallet.fromSeed(settings.seed);
	} catch (error) {
		// If that fails, try to create from mnemonic
		try {
			wallet = xrpl.Wallet.fromMnemonic(settings.seed);
		} catch (mnemonicError) {
			console.log('❌ Error: Invalid seed or mnemonic format');
			console.log('Please provide either:');
			console.log('1. A valid XRPL seed (starts with "s")');
			console.log('2. A valid mnemonic phrase (12 words)');
			return;
		}
	}
	client = new xrpl.Client(settings.network);
	await client.connect();

	// First pass: collect all unique holders and count their NFTs
	for (const n of nfts) {
		if (blacklist.includes(n.Owner)) {
			continue;
		}
		if (!holders[n.Owner]) {
			holders[n.Owner] = 0; // Initialize holder
		}
		holders[n.Owner]++; // Count NFTs per holder
	}
	
	// Second pass: check trustlines and filter
	var finalHolders = {};
	var checked = [];
	var totalNFTs = 0;
	for (const [address, nftCount] of Object.entries(holders)) {
		if (checked.includes(address)) continue;
		checked.push(address);
		if (await checkTrustline(address) === false) continue;
		finalHolders[address] = nftCount;
		totalNFTs += nftCount;
		holderCount++;
	}
	
	// Each holder gets XDX tokens equal to their NFT count
	console.log(`There are ${holderCount} holders of NFTs in the collection (After Blacklist and no TrustLine removals)`);
	console.log(`Total NFTs to distribute: ${totalNFTs}`);
	console.log(`Each holder will receive XDX tokens equal to their NFT count`);

	

	// Check the balance of the wallet to make sure it has enough to cover the airdrop
	const account = await client.request({
		command: "account_lines",
		account: wallet.address,
		ledger_index: "current"
	});
	var balance = 0;
	for (const line of account.result.lines) {
		if (line.currency === settings.currencyCode) balance = parseFloat(line.balance);
	}
	if (balance < totalNFTs) {
		console.log(`Sorry but you do not have enough to cover the airdrop. You have ${balance} ${settings.currencyCode} and need ${totalNFTs} ${settings.currencyCode} (1 per NFT) with enough XRP to cover transactions too`);
		return;
	}

	var payouts = {};
	// Iterate through the holders and send them their share
	var completed = 0
	var failed = 0;
	for (const [key, value] of Object.entries(finalHolders)) {
		var drops = value; // XDX tokens equal to NFT count
		drops = drops.toFixed(6)
		payouts[key] = { nftsHeld: value, xdxReceived: drops, status: "pending" };
		try {
			const prepared = await client.autofill({
				"TransactionType": "Payment",
				"Account": wallet.address,
				"Destination": key,
				"Amount": {
					currency: settings.currencyCode,
					value: drops,
					issuer: settings.tokenIssuer,
					},
				"Memos": [
					{
						"Memo": {
							"MemoData": Buffer.from(`Airdrop from ${settings.name} using PuppyTools Airdrop Script`).toString('hex')
						}
					}
				]
			})
			const signed = wallet.sign(prepared)
			const tx = await client.submitAndWait(signed.tx_blob)
			payouts[key].status = "success";
			payouts[key].tx = signed.hash;
			completed++;
		} catch (error) {
			payouts[key].status = "failed";
			payouts[key].error = error;
			failed++;
			completed++;
		}
		console.log(`Processed ${completed} / ${Object.entries(finalHolders).length} transactions`);
	}
	// Disconnect from XRPL
	await client.disconnect();
	console.log(`Payouts completed with ${failed} failed payouts, writing output file to Tokenpayouts.json`);
	// Write payout info to file
	fs.writeFile(`./Tokenpayouts.json`, JSON.stringify(payouts, null, 4), finished);
	function finished(err) {
		console.log(`Finished writing file... All complete!`);
	}
	return;

};

const checkTrustline = async (wallet) => {
    const response = await client.request({
        command: "account_lines",
        account: wallet,
		ledger_index: "current"
      });
      if (response.result.lines.length < 1) return false
      for (const line of response.result.lines) {
          if (line.currency === settings.currencyCode) return true
      }
      return false
}

runAirdrop();