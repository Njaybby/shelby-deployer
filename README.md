
```markdown
# Shelby Deployer

A custom Node.js deployment pipeline and local gateway for the Shelby decentralized testnet.

This tool provides a reliable way to deploy entire static build directories (like React, Next.js, or Vite `dist` folders) directly to decentralized storage. It bypasses current SDK limitations around custom network indexing and includes a built-in local web server to retrieve and render decentralized blobs natively in the browser.

---

## Features

- Recursively uploads entire build directories
- Works around current SDK custom network limitations
- Built-in local gateway for previewing decentralized sites
- Simple CLI interface

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create a `.env` file in the root (don't commit it)

```env
SHELBY_ACCOUNT_ADDRESS=0xYourAddress
SHELBY_PRIVATE_KEY=ed25519-priv-YourPrivateKey
SHELBY_API_KEY=aptoslabs_YourTestnetApiKey
```

### 3. Ensure module support

Make sure your `package.json` includes:

```json
{
  "type": "module"
}
```

---

## Usage

### 1. Deploy a Build Folder

Point the CLI at your build directory. It will recursively map all files and upload them to the testnet under the specified namespace prefix.

```bash
npx tsx src/index.ts ./dist --prefix my-dapp
```

### 2. Run the Local Gateway

Standard web browsers cannot natively resolve decentralized storage chunks. The built-in gateway intercepts local HTTP requests, uses the Shelby SDK to retrieve and reassemble the blobs from the testnet, and serves them with the correct MIME types.

```bash
npx tsx src/serve.ts my-dapp
```

Then visit **http://localhost:3000** to view your decentralized deployment.
```

