import { Aptos, AptosConfig, Network, Ed25519PrivateKey, Account } from '@aptos-labs/ts-sdk';
import dotenv from 'dotenv';

dotenv.config();

async function main() {
  console.log("🔌 Loading credentials from .env...");
  
  const privateKeyStr = process.env.SHELBY_PRIVATE_KEY;
  const addressStr = process.env.SHELBY_ACCOUNT_ADDRESS;

  if (!privateKeyStr || !addressStr) {
    console.error("❌ Missing credentials in .env file!");
    return process.exit(1);
  }

  try {
    // 1. Setup Aptos Client (Connecting directly to Shelbynet)
    const aptosConfig = new AptosConfig({ 
    network: Network.CUSTOM, // <--- Add this line
    fullnode: process.env.APTOS_RPC_NODE 
    });
    const aptos = new Aptos(aptosConfig);
    
    // 2. Parse the private key
    const privateKey = new Ed25519PrivateKey(privateKeyStr);
    const account = Account.fromPrivateKey({ privateKey });

    console.log("✅ Private key parsed successfully!");
    console.log(`🔑 Derived Address:  ${account.accountAddress.toString()}`);
    console.log(`📄 Expected Address: ${addressStr}`);

    if (account.accountAddress.toString() === addressStr) {
        console.log("✅ Addresses match!");
    } else {
        console.log("⚠️ Warning: The derived address doesn't match the one in your .env.");
    }

    // 3. Fetch testnet balance
    console.log("\n📡 Pinging Aptos Testnet for balance...");
    const balance = await aptos.getAccountAPTAmount({ accountAddress: account.accountAddress });
    
    // APT has 8 decimal places
    console.log(`💰 Balance: ${balance / 100_000_000} APT\n`);
    console.log("🚀 We are locked in and ready to build the deployment CLI.");

  } catch (error) {
    console.error("\n❌ Error connecting to Aptos:");
    console.error(error);
  }
}

main();
