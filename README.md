# bot-hosting-api

Unofficial Node.js wrapper for the [Bot-Hosting.net REST API](https://bot-hosting.net/api). Node 20.3+, no dependencies.

The API is in public beta, so endpoints may change. **Every call acts on your real deployments.**

## Setup

Create a key at https://bot-hosting.net/dash/developer and give it only the scopes you need.

```bash
npm install bot-hosting-api
export BOTHOSTING_API_KEY=bhk_your_key
```

The `export` line is for macOS and Linux. In PowerShell, use `$env:BOTHOSTING_API_KEY = 'bhk_your_key'`.

## Usage

```js
const BotHosting = require('bot-hosting-api'); // ESM/TS: import BotHosting from 'bot-hosting-api'
const bh = new BotHosting(); // or new BotHosting('bhk_...')

async function main() {
  const { deployments } = await bh.deployments.list({ brief: true });
  console.log(deployments);

  const id = '1a2b3c4d-0000-4000-8000-000000000000';
  await bh.files.write(id, { path: '/index.js', content: 'console.log("hi")' });
  const result = await bh.deployments.power(id, { action: 'restart' });
  console.log(result.state, result.logs); // ok: true alone does not mean the app came up

  await bh.upload(id, [{ name: 'notes.txt', data: 'hello' }], '/');
  const bytes = await bh.download(id, '/index.js');
}

main().catch(console.error);
```

Path IDs are positional arguments. Everything else goes in one object. Each method also takes a last `{ signal, timeoutMs }` argument; for methods whose object is optional, pass `{}` before it.

## With and without the wrapper

The same Discord slash command written both ways, using [discord.js](https://discord.js.org) v14. It shows a deployment's resource usage in an embed. Set `BOTHOSTING_API_KEY` and `OWNER_ID` (your Discord user ID).

Each file exports `data`, `autocomplete` and `execute`: register `data` as a slash command, and call the other two from your `interactionCreate` handler.

| Job | REST API directly | `bot-hosting-api` |
|---|---|---|
| Base URL and auth header | You write it | Built in |
| URL path and ID encoding | You write it | `deployments.resources(id)` |
| Timeout and 429 retry | You write them | Built in |
| Parsing and HTTP errors | You write them | Parsed data, or `APIError` |
| Command, autocomplete and embed | Same | Same |

### With `bot-hosting-api`

```js
const { EmbedBuilder, MessageFlags, SlashCommandBuilder } = require('discord.js');
const BotHosting = require('bot-hosting-api');

const bh = new BotHosting();

// The key controls your deployments, so only you may use the command.
const isOwner = (interaction) => interaction.user.id === process.env.OWNER_ID;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('resources')
    .setDescription('Resource usage of a deployment')
    .addStringOption((o) => o.setName('deployment').setDescription('Which deployment').setRequired(true).setAutocomplete(true)),

  async autocomplete(interaction) {
    if (!isOwner(interaction)) return interaction.respond([]);
    const typed = interaction.options.getFocused().toLowerCase();
    const { deployments } = await bh.deployments.list({ brief: true }, { timeoutMs: 2500 });
    await interaction.respond(deployments
      .filter((d) => d.name.toLowerCase().includes(typed))
      .slice(0, 25)
      .map((d) => ({ name: d.name.slice(0, 100), value: d.id })));
  },

  async execute(interaction) {
    if (!isOwner(interaction)) return interaction.reply({ content: 'Not allowed.', flags: MessageFlags.Ephemeral });
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      const id = interaction.options.getString('deployment', true);
      const data = await bh.deployments.resources(id);
      const embed = new EmbedBuilder()
        .setTitle('bh.deployments.resources(id)')
        .setDescription(`\`\`\`json\n${JSON.stringify(data, null, 2).slice(0, 4000)}\n\`\`\``);
      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      await interaction.editReply(`❌ ${err.message}`);
    }
  },
};
```

### With the REST API directly

```js
const { EmbedBuilder, MessageFlags, SlashCommandBuilder } = require('discord.js');

const BASE = 'https://bot-hosting.net/api/v1';

async function apiGet(path, { timeoutMs = 15_000, retries = 2 } = {}) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${BASE}${path}`, {
      headers: { Authorization: `Bearer ${process.env.BOTHOSTING_API_KEY}` },
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (res.status === 429 && attempt < retries) {
      const seconds = Number(res.headers.get('retry-after') ?? 2 ** attempt);
      await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
      continue;
    }

    const body = await res.json().catch(() => null);
    if (!res.ok) {
      const detail = body?.error?.message ?? body?.error ?? body?.message ?? res.statusText;
      throw new Error(`Request failed (${res.status}): ${detail}`);
    }
    return body;
  }
}

// The key controls your deployments, so only you may use the command.
const isOwner = (interaction) => interaction.user.id === process.env.OWNER_ID;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('resources')
    .setDescription('Resource usage of a deployment')
    .addStringOption((o) => o.setName('deployment').setDescription('Which deployment').setRequired(true).setAutocomplete(true)),

  async autocomplete(interaction) {
    if (!isOwner(interaction)) return interaction.respond([]);
    const typed = interaction.options.getFocused().toLowerCase();
    const { deployments } = await apiGet('/deployments?brief=true', { timeoutMs: 2500, retries: 0 });
    await interaction.respond(deployments
      .filter((d) => d.name.toLowerCase().includes(typed))
      .slice(0, 25)
      .map((d) => ({ name: d.name.slice(0, 100), value: d.id })));
  },

  async execute(interaction) {
    if (!isOwner(interaction)) return interaction.reply({ content: 'Not allowed.', flags: MessageFlags.Ephemeral });
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      const id = interaction.options.getString('deployment', true);
      const data = await apiGet(`/deployments/${encodeURIComponent(id)}/resources`);
      const embed = new EmbedBuilder()
        .setTitle('GET /deployments/:id/resources')
        .setDescription(`\`\`\`json\n${JSON.stringify(data, null, 2).slice(0, 4000)}\n\`\`\``);
      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      await interaction.editReply(`❌ ${err.message}`);
    }
  },
};
```

## How it works

The wrapper turns method calls into HTTP requests. It has two source files:

- `endpoints.js` is a table of method names, HTTP methods and paths.
- `index.js` holds the client, which builds the methods from that table.

### 1. Methods are generated from the table

Take this entry:

```js
'env.update': ['PATCH', '/deployments/:id/env/:key'],
```

The constructor reads it and creates `bh.env.update()`. Each `:name` in the path becomes a positional argument, in order. So this call:

```js
await bh.env.update('1a2b3c4d-0000-4000-8000-000000000000', 'TOKEN', { value: 'new' });
```

sends `PATCH /deployments/1a2b3c4d-0000-4000-8000-000000000000/env/TOKEN` with the body `{"value":"new"}`.

IDs are URL-encoded. An ID that is missing, empty, `.` or `..` is rejected with a `TypeError` before anything is sent, so a bad value can't reach a different endpoint.

### 2. One function sends every request

`bh.request(method, path, params, options)`:

1. Adds your key as `Authorization: Bearer ...`.
2. Puts `params` in the query string for `GET` and `DELETE`, or in a JSON body for other methods.
3. Applies the timeout (to each attempt) and your `signal`. Redirects are refused.
4. Records the `x-ratelimit-remaining` header in `bh.rateLimitRemaining`.
5. Returns the parsed JSON, the raw text if it isn't JSON, or `null` if the response is empty.
6. On a 429, waits and retries. On any other error status, throws `APIError`.

You can call it directly for an endpoint the table doesn't have yet:

```js
await bh.request('GET', '/account');
```

### 3. File transfers use signed URLs

`upload()` and `download()` take two steps. They first ask the API for a temporary signed URL, then send or fetch the file at that URL. Your API key is not sent in the second step.

## Options

| Option | Default |
|---|---|
| `apiKey` | `BOTHOSTING_API_KEY` |
| `baseUrl` | `https://bot-hosting.net/api/v1` |
| `timeoutMs` | `120000` |
| `maxRetries` | `2` |
| `fetch` | `globalThis.fetch` |

## Errors and limits

Non-2xx responses throw `APIError` with `status`, `body` and `retryAfter`. A 429 is retried up to `maxRetries` times (default 2), waiting for `Retry-After`. Nothing else is retried, so a destructive call is never repeated after a timeout or server error. `bh.rateLimitRemaining` holds the last reported budget (limit: 120/min per key, 300/min per user).

Network failures and timeouts are not wrapped: you get the error from `fetch` itself, so don't assume every error is an `APIError`.

```js
const { APIError } = require('bot-hosting-api');

try {
  await bh.deployments.get('1a2b3c4d-0000-4000-8000-000000000000');
} catch (err) {
  if (err instanceof APIError) console.error(err.status, err.body);
  else throw err;
}
```

The default timeout is 120 s. The API cuts `shell` requests at about 100 s.

## Testing status

Most methods have succeeded against the live API on a free plan. These have only been checked against the published reference and a mock server:

- AI: `enableAi`, `updateAi`, `disableAi`, `rotateAiKey`
- Custom domains: `setCustomDomain`, `removeCustomDomain`, `verifyCustomDomain`
- `deployments.resize`, `deployments.relocate`
- `projects.delete`

The reference's documentation endpoints (`/docs/search`, `/docs/:slug`) are left out, because slugs returned by search could not be fetched. You can still call them with `bh.request()`.

## All methods

| Method | Request | Destructive |
|---|---|---|
| `account.get()` | `GET /account` | |
| `projects.list()` | `GET /projects` | |
| `projects.create({ name })` | `POST /projects` | |
| `projects.delete(id)` | `DELETE /projects/:id` | yes |
| `runtimes.list()` | `GET /runtimes` | |
| `templates.list()` | `GET /templates` | |
| `templates.get(slug)` | `GET /templates/:slug` | |
| `deployments.list()` | `GET /deployments` | |
| `deployments.get(id)` | `GET /deployments/:id` | |
| `deployments.create({ name, source })` | `POST /deployments` | |
| `deployments.update(id)` | `PATCH /deployments/:id` | |
| `deployments.delete(id)` | `DELETE /deployments/:id` | yes |
| `deployments.apply(id)` | `POST /deployments/:id/apply` | |
| `deployments.check(id)` | `GET /deployments/:id/check` | |
| `deployments.command(id, { command })` | `POST /deployments/:id/command` | |
| `deployments.diagnose(id)` | `GET /deployments/:id/diagnose` | |
| `deployments.power(id, { action })` | `POST /deployments/:id/power` | |
| `deployments.resize(id, { ramMB, cpuPct, storageMB })` | `PATCH /deployments/:id/resize` | |
| `deployments.resources(id)` | `GET /deployments/:id/resources` | |
| `deployments.move(id, { toProjectId })` | `POST /deployments/:id/move` | |
| `deployments.locations(id)` | `GET /deployments/:id/locations` | |
| `deployments.relocate(id, { location })` | `POST /deployments/:id/relocate` | yes |
| `deployments.logs(id)` | `GET /deployments/:id/logs` | |
| `deployments.searchLogs(id, { pattern })` | `GET /deployments/:id/logs/search` | |
| `deployments.shell(id, { command })` | `POST /deployments/:id/shell` | yes |
| `deployments.sftp(id)` | `GET /deployments/:id/sftp` | |
| `deployments.getStartup(id)` | `GET /deployments/:id/startup` | |
| `deployments.updateStartup(id)` | `PATCH /deployments/:id/startup` | |
| `deployments.getGit(id)` | `GET /deployments/:id/git` | |
| `deployments.setAutoPull(id, { autoPull })` | `PATCH /deployments/:id/git` | |
| `deployments.sync(id)` | `POST /deployments/:id/sync` | |
| `deployments.enableDomains(id)` | `POST /deployments/:id/domains` | |
| `deployments.setSlug(id, { slug })` | `PATCH /deployments/:id/domains/slug` | |
| `deployments.removeSlug(id)` | `DELETE /deployments/:id/domains/slug` | |
| `deployments.setCustomDomain(id, { domain })` | `PATCH /deployments/:id/domains/custom` | |
| `deployments.removeCustomDomain(id)` | `DELETE /deployments/:id/domains/custom` | |
| `deployments.verifyCustomDomain(id)` | `POST /deployments/:id/domains/custom/verify` | |
| `deployments.getAi(id)` | `GET /deployments/:id/ai` | |
| `deployments.enableAi(id, { acceptTerms })` | `POST /deployments/:id/ai` | |
| `deployments.updateAi(id)` | `PATCH /deployments/:id/ai` | |
| `deployments.disableAi(id)` | `DELETE /deployments/:id/ai` | yes |
| `deployments.rotateAiKey(id)` | `POST /deployments/:id/ai/key` | yes |
| `databases.rotatePassword(id)` | `POST /deployments/:id/database/password` | yes |
| `backups.list(id)` | `GET /deployments/:id/backups` | |
| `backups.get(id, backupId)` | `GET /deployments/:id/backups/:backupId` | |
| `backups.restore(id, backupId)` | `POST /deployments/:id/backups/:backupId/restore` | yes |
| `env.list(id)` | `GET /deployments/:id/env` | |
| `env.set(id, { key, value })` | `POST /deployments/:id/env` | |
| `env.update(id, key)` | `PATCH /deployments/:id/env/:key` | |
| `env.delete(id, key)` | `DELETE /deployments/:id/env/:key` | yes |
| `env.audit(id)` | `GET /deployments/:id/env/audit` | |
| `files.list(id)` | `GET /deployments/:id/files` | |
| `files.read(id, { path })` | `GET /deployments/:id/files/content` | |
| `files.write(id, { path, content })` | `POST /deployments/:id/files/content` | |
| `files.writeMany(id, { files })` | `POST /deployments/:id/files/writeMany` | |
| `files.readMany(id, { paths })` | `POST /deployments/:id/files/read-many` | |
| `files.edit(id, { path, oldString, newString })` | `POST /deployments/:id/files/edit` | |
| `files.editMany(id, { path, edits })` | `POST /deployments/:id/files/editMany` | |
| `files.delete(id, { files })` | `POST /deployments/:id/files/delete` | yes |
| `files.chmod(id, { file, mode })` | `POST /deployments/:id/files/chmod` | |
| `files.compress(id, { files })` | `POST /deployments/:id/files/compress` | |
| `files.decompress(id, { file })` | `POST /deployments/:id/files/decompress` | |
| `files.copy(id, { location })` | `POST /deployments/:id/files/copy` | |
| `files.mkdir(id, { name })` | `POST /deployments/:id/files/folder` | |
| `files.move(id, { files, to })` | `POST /deployments/:id/files/move` | |
| `files.rename(id, { from, to })` | `POST /deployments/:id/files/rename` | |
| `files.history(id, { path })` | `GET /deployments/:id/files/history` | |
| `files.restore(id, { path, versionId })` | `POST /deployments/:id/files/restore` | yes |
| `files.index(id)` | `POST /deployments/:id/files/index` | |
| `files.outline(id)` | `GET /deployments/:id/files/outline` | |
| `files.search(id, { query })` | `GET /deployments/:id/files/search` | |
| `files.tree(id)` | `GET /deployments/:id/files/tree` | |
| `files.downloadUrl(id, { path })` | `GET /deployments/:id/files/download-url` | |
| `files.uploadUrl(id)` | `POST /deployments/:id/files/upload-url` | |
| `packages.list(id, { manager })` | `GET /deployments/:id/packages` | |
| `packages.add(id, { manager, name })` | `POST /deployments/:id/packages` | |
| `packages.remove(id, { manager, name })` | `POST /deployments/:id/packages/remove` | |

`deployments.updateStartup` accepts `wipeFiles: true`, so treat that call as destructive too.

## License

MIT See [MIT License](LICENSE)

## Acknowledgements

Inspired by [bot-hosting-wrapper](https://github.com/suspectedesp/bot-hosting-wrapper) by @suspectedesp, a Python wrapper for Bot-Hosting.net.
