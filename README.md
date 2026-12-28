# bot-hosting-api

Unofficial Node.js wrapper for the [Bot-Hosting.net REST API](https://bot-hosting.net/api). Node 20.3+, no dependencies.

The API is in public beta, so endpoints may change. **Every call acts on your real deployments.**

## Setup

```bash
npm install bot-hosting-api
export BOTHOSTING_API_KEY=bhk_your_key
```

The `export` line is for macOS and Linux. In PowerShell, use `$env:BOTHOSTING_API_KEY = 'bhk_your_key'`.

Create a key at https://bot-hosting.net/dash/developer and give it only the scopes you need.

## Quick start

This only reads data:

```js
const BotHosting = require('bot-hosting-api'); // ESM/TS: import BotHosting from 'bot-hosting-api'
const bh = new BotHosting(); // or new BotHosting('bhk_...')

async function main() {
  const { deployments } = await bh.deployments.list({ brief: true });
  console.log(deployments);
}

main().catch(console.error);
```

## Documentation

See **[DOCS.md](DOCS.md)** for:

- [Examples](DOCS.md#examples): deploying, logs, environment variables, backups and more
- [Method reference](DOCS.md#method-reference) and [return values](DOCS.md#what-calls-return)
- [Client options](DOCS.md#client-options)
- [Errors](DOCS.md#errors), [timeouts and rate limits](DOCS.md#timeouts-retries-and-rate-limits)

## Testing status

Most methods have succeeded against the live API on a free plan. These have only been checked against the published reference and a mock server:

- AI: `enableAi`, `updateAi`, `disableAi`, `rotateAiKey`
- Custom domains: `setCustomDomain`, `removeCustomDomain`, `verifyCustomDomain`
- `deployments.resize`, `deployments.relocate`
- `projects.delete`

The reference's documentation endpoints (`/docs/search`, `/docs/:slug`) are left out, because slugs returned by search could not be fetched. You can still call them with `bh.request()`.

## License

[MIT](LICENSE)

## Acknowledgements

Inspired by [bot-hosting-wrapper](https://github.com/suspectedesp/bot-hosting-wrapper) by @suspectedesp, a Python wrapper for Bot-Hosting.net.
