// src/index.ts
import "dotenv/config";
import { Command } from "commander";
import { readFileSync, statSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { Account, Ed25519PrivateKey, Network, AptosConfig, Aptos } from "@aptos-labs/ts-sdk";
import { ShelbyNodeClient } from "@shelby-protocol/sdk/node";
import chalk from "chalk";
import ora from "ora";

// --- 1. Environment & Setup ---
const SHELBY_ACCOUNT_ADDRESS = process.env.SHELBY_ACCOUNT_ADDRESS;
const SHELBY_PRIVATE_KEY = process.env.SHELBY_PRIVATE_KEY;
const SHELBY_API_KEY = process.env.SHELBY_API_KEY;

if (!SHELBY_ACCOUNT_ADDRESS || !SHELBY_PRIVATE_KEY || !SHELBY_API_KEY) {
  console.error(chalk.red("Error: Missing credentials or API key in .env file."));
  process.exit(1);
}

const rawKey = SHELBY_PRIVATE_KEY.startsWith("ed25519-priv-") 
    ? SHELBY_PRIVATE_KEY 
    : `ed25519-priv-${SHELBY_PRIVATE_KEY}`;

const signer = Account.fromPrivateKey({
  privateKey: new Ed25519PrivateKey(rawKey),
});

// Setup Aptos Client pointing to Geomi-backed Testnet
const aptosConfig = new AptosConfig({
  network: Network.TESTNET,
  clientConfig: {
    API_KEY: SHELBY_API_KEY
  }
});
const aptosClient = new Aptos(aptosConfig);

// Setup Shelby Client pointing to Testnet
const client = new ShelbyNodeClient({
  network: Network.TESTNET, 
  apiKey: SHELBY_API_KEY,
});

// --- 2. Helper: Recursive File Search ---
function getFilesRecursively(dir: string, fileList: string[] = []): string[] {
  const files = readdirSync(dir, { withFileTypes: true });
  for (const file of files) {
    const filePath = join(dir, file.name);
    if (file.isDirectory()) {
      getFilesRecursively(filePath, fileList);
    } else {
      fileList.push(filePath);
    }
  }
  return fileList;
}

// --- 3. CLI Logic ---
const program = new Command();

program
  .name("shelby-deploy")
  .description("Deploy static build directories to Shelby decentralized storage")
  .argument("<dir>", "The build directory to deploy (e.g., ./dist)")
  .option("-p, --prefix <prefix>", "The namespace/prefix for your site", "my-dapp")
  .action(async (dir, options) => {
    const targetPath = resolve(process.cwd(), dir);
    console.log(chalk.bold.whiteBright(`\n🚀 Initializing deployment from ${chalk.cyan(targetPath)}...`));

    try {
      if (!statSync(targetPath).isDirectory()) throw new Error("Not a directory");
    } catch {
      console.error(chalk.red(`Error: Directory ${targetPath} does not exist.`));
      process.exit(1);
    }

    const filesToUpload = getFilesRecursively(targetPath);
    console.log(chalk.bold.whiteBright(`📦 Found ${chalk.yellow(filesToUpload.length)} files. Starting upload...\n`));

    const expirationMicros = Date.now() * 1000 + (30 * 24 * 60 * 60 * 1_000_000);

    for (const file of filesToUpload) {
      const relativePath = relative(targetPath, file);
      const blobName = `${options.prefix}/${relativePath.replace(/\\/g, "/")}`;
      const fileSizeMB = (statSync(file).size / (1024 * 1024)).toFixed(4);

      const spinner = ora(`Uploading ${chalk.cyan(blobName)} (${fileSizeMB} MB)...`).start();

      try {
        await client.upload({
          blobData: readFileSync(file),
          signer,
          blobName,
          expirationMicros,
        });
        spinner.succeed(chalk.green(`Uploaded ${chalk.cyan(blobName)} successfully!`));
      } catch (error: any) {
        spinner.fail(chalk.red(`Failed to upload ${blobName}`));
        console.error(chalk.red(`   Error details: ${error instanceof Error ? error.message : String(error)}`));
      }
    }

    console.log(chalk.bold.green("\n🎉 Deployment Complete!"));
    console.log(chalk.bold.whiteBright(`🌐 Start your gateway with: ${chalk.cyan(`npm run serve ${options.prefix}`)}\n`));
  });

program.parse(process.argv);
