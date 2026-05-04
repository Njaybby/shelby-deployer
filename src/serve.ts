// src/serve.ts
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0"; 

import "dotenv/config";
import http from "node:http";
import { extname } from "node:path";
import { Readable } from "node:stream";
import { AccountAddress, Network } from "@aptos-labs/ts-sdk";
import { ShelbyNodeClient } from "@shelby-protocol/sdk/node";
import chalk from "chalk";

const SHELBY_ACCOUNT_ADDRESS = process.env.SHELBY_ACCOUNT_ADDRESS;
const SHELBY_API_KEY = process.env.SHELBY_API_KEY;
const PORT = process.env.PORT || 3000;
const PREFIX = process.argv[2] || "test-deploy"; 

if (!SHELBY_ACCOUNT_ADDRESS || !SHELBY_API_KEY) {
  console.error(chalk.red("Error: Missing credentials in .env file."));
  process.exit(1);
}

// Point to Geomi-backed Testnet
const client = new ShelbyNodeClient({
  network: Network.TESTNET,
  apiKey: SHELBY_API_KEY,
});

const account = AccountAddress.fromString(SHELBY_ACCOUNT_ADDRESS);

const mimeTypes: Record<string, string> = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

const server = http.createServer(async (req, res) => {
  try {
    if (req.url === "/favicon.ico") {
      res.writeHead(204);
      res.end();
      return;
    }

    let urlPath = req.url === "/" ? "/index.html" : req.url;
    urlPath = urlPath?.split("?")[0] || "/index.html";

    const blobName = `${PREFIX}/${urlPath.replace(/^\//, "")}`;
    console.log(chalk.gray(`Fetching: ${blobName}`));

    const blob = await client.download({ account, blobName });

    const ext = extname(urlPath).toLowerCase();
    const contentType = mimeTypes[ext] || "application/octet-stream";

    res.writeHead(200, { "Content-Type": contentType });

    const webStream = blob.readable as ReadableStream<Uint8Array>;
    Readable.fromWeb(webStream as any).pipe(res);

  } catch (error: any) {
    const msg = error instanceof Error ? error.message : String(error);
    
    if (/not found|404/i.test(msg)) {
      console.error(chalk.yellow(`404 Not Found: ${req.url}`));
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("404 - File not found on Shelbynet");
    } else {
      const cause = error.cause ? ` (Cause: ${error.cause.message || error.cause})` : "";
      console.error(chalk.red(`500 Server Error: ${msg}${cause}`));
      res.writeHead(500, { "Content-Type": "text/plain" });
      res.end("500 - Internal Server Error");
    }
  }
});

server.listen(PORT, () => {
  console.log(chalk.bold.green(`\n🚀 Local Shelby Gateway running!`));
  console.log(chalk.bold.whiteBright(`🌐 Visit: ${chalk.cyan(`http://localhost:${PORT}`)}`));
  console.log(chalk.gray(`Serving blobs from namespace: ${PREFIX}\n`));
});
