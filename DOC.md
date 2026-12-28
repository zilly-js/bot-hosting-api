# bot-hosting-api documentation

Unofficial Node.js wrapper for the Bot-Hosting.net REST API. Requires Node 20.3 or later and has no dependencies.

**Every call acts on your real deployments.** Test on a throwaway deployment first.

## Contents

- [Getting started](#getting-started)
- [Calling methods](#calling-methods)
- [Client options](#client-options)
- [Examples](#examples)
- [Method reference](#method-reference)
- [What calls return](#what-calls-return)
- [Behaviour worth knowing](#behaviour-worth-knowing)
- [File transfers](#file-transfers)
- [Errors](#errors)
- [Timeouts, retries and rate limits](#timeouts-retries-and-rate-limits)
- [Where to find IDs](#where-to-find-ids)

## Getting started

```bash
npm install bot-hosting-api
```

Create a key at https://bot-hosting.net/dash/developer with only the scopes you need, and keep it out of your source code. Set it as `BOTHOSTING_API_KEY`:

```bash
export BOTHOSTING_API_KEY=bhk_your_key      # macOS and Linux
$env:BOTHOSTING_API_KEY = 'bhk_your_key'    # PowerShell
```

This first script only reads data:

```js
const BotHosting = require('bot-hosting-api'); // ESM/TS: import BotHosting from 'bot-hosting-api'

const bh = new BotHosting(); // or new BotHosting('bhk_...')

async function main() {
  const { deployments } = await bh.deployments.list({ brief: true });
  console.log(deployments);
}

main().catch(console.error);
```

## Calling methods

Methods are grouped, for example `bh.files.read()`. IDs come first as separate arguments, then one object of parameters, then request options:

```js
await bh.files.read(id, { path: '/index.js' }, { timeoutMs: 10_000 });
```

If the parameters are optional and you want to pass request options, pass `{}` first:

```js
await bh.deployments.logs(id, {}, { timeoutMs: 10_000 });
```

Request options are `timeoutMs` and `signal` (an `AbortSignal`).

For an endpoint the wrapper doesn't cover, use `bh.request(method, path, params, options)`.

## Client options

| Option | Default | Notes |
|---|---|---|
| `apiKey` | `BOTHOSTING_API_KEY` | A `TypeError` is thrown if neither is set |
| `baseUrl` | `https://bot-hosting.net/api/v1` | Receives your API key, so use only a server you trust |
| `timeoutMs` | `120000` | Applies to each attempt |
| `maxRetries` | `2` | Retries after a 429 only |
| `fetch` | `globalThis.fetch` | A custom one should respect `signal` and `redirect` |

## Examples

Each example assumes `bh` is a client, the code runs inside an `async` function, and `id` is a deployment ID.

### Deploy a file and check that the app started

```js
await bh.files.write(id, { path: '/index.js', content: 'console.log("Bot is online!")' });
const result = await bh.deployments.apply(id, { restart: true });
console.log(result.state, result.logs, result.hint);
```

`apply` restarts, waits for the process to settle and returns the state and logs. A successful request doesn't mean the app works, so read them.

### Create a deployment from GitHub

```js
const { deployment } = await bh.deployments.create({
  name: 'my-bot',
  source: 'github',
  githubRepo: 'you/my-bot',
  runtime: 'nodejs',
});
console.log(deployment.id);
```

This needs a free slot on your plan.

### Start, stop and restart

```js
const res = await bh.deployments.power(id, { action: 'restart' });
console.log(res.state, res.logs); // ok: true only means the signal was accepted
```

### Read and search logs

```js
const { lines, settled } = await bh.deployments.logs(id, { size: 50, waitSeconds: 25 });
console.log(lines.join('\n'), settled); // settled: false means it is still working

const { matches } = await bh.deployments.searchLogs(id, { pattern: 'error', context: 3 });
for (const m of matches) console.log(m.line, m.text);
```

### Set an environment variable

```js
await bh.env.set(id, { key: 'DISCORD_TOKEN', value: process.env.BOT_TOKEN, secret: true });
await bh.deployments.power(id, { action: 'restart' }); // applies on restart

const { missing } = await bh.env.audit(id);
console.log('Read by your code but not set:', missing);
```

### Edit a file, then undo

```js
await bh.files.edit(id, { path: '/index.js', oldString: 'online', newString: 'ready' });

const { versions } = await bh.files.history(id, { path: '/index.js' });
await bh.files.restore(id, { path: '/index.js', versionId: versions[0].id });
```

`oldString` must appear exactly once unless you pass `replaceAll: true`. History only covers changes made through the API, not SFTP or your running app.

### Restore a backup

```js
const { backups } = await bh.backups.list(id); // newest first
if (backups.length) {
  // 'subfolder' copies into /restored-<date>/ without touching current files
  await bh.backups.restore(id, backups[0].id, { mode: 'subfolder' });
}
```

Restores run in the background, so check `operation` in `backups.list`. `mode: 'replace'` stops the deployment and puts every file back.

### Run a shell command

```js
const { exitCode, output } = await bh.deployments.shell(id, { command: 'node -v', timeout: 30 });
console.log(exitCode, output);
```

`timeout` is in seconds (default 90, and requests are cut at about 100). Never build `command` from untrusted input.

### Move to another location

Paid plans and owner only, once per hour. The deployment is briefly offline, and its IP address and SFTP host change.

```js
const { locations } = await bh.deployments.locations(id);
const target = locations.find((l) => l.available && !l.current);
if (target) {
  await bh.deployments.relocate(id, { location: target.key });
  const { move } = await bh.deployments.locations(id, { waitSeconds: 60 });
  console.log(move?.state);
}
```

## Method reference

`?` marks an optional parameter. **Destructive** methods delete, overwrite or replace something.

### Account, projects, runtimes and templates

| Method | Parameters | Notes |
|---|---|---|
| `account.get()` | | |
| `projects.list()` | | |
| `projects.create(params)` | `name` | |
| `projects.delete(id)` | | **Destructive** |
| `runtimes.list()` | | |
| `templates.list(params?)` | `sort?`, `category?`, `q?`, `official?`, `page?`, `perPage?` | `sort`: `trending`, `deployed`, `rated`, `newest` |
| `templates.get(slug)` | | |

### Deployments

| Method | Parameters | Notes |
|---|---|---|
| `deployments.list(params?)` | `name?`, `brief?` | |
| `deployments.get(id)` | | |
| `deployments.create(params)` | `name`, `source`, `ramMB?`, `cpuPct?`, `storageMB?`, `projectId?`, `githubRepo?`, `branch?`, `templateId?`, `env?`, `runtime?`, `runtimeVersion?` | `source`: `blank`, `github`, `template` |
| `deployments.update(id, params?)` | `name?` | |
| `deployments.delete(id)` | | **Destructive** |
| `deployments.apply(id, params?)` | `restart?`, `waitSeconds?` | |
| `deployments.check(id, params?)` | `path?`, `method?`, `body?`, `headers?` | |
| `deployments.command(id, params)` | `command` | |
| `deployments.diagnose(id, params?)` | `waitSeconds?` | |
| `deployments.power(id, params)` | `action`, `waitSeconds?` | `action`: `start`, `stop`, `restart`, `kill` |
| `deployments.resize(id, params)` | `ramMB`, `cpuPct`, `storageMB` | |
| `deployments.resources(id)` | | |
| `deployments.move(id, params)` | `toProjectId` | Moves between projects |
| `deployments.locations(id, params?)` | `waitSeconds?` | |
| `deployments.relocate(id, params)` | `location` | **Destructive**. Use a `key` from `locations` |
| `deployments.logs(id, params?)` | `size?`, `waitSeconds?` | |
| `deployments.searchLogs(id, params)` | `pattern`, `lines?`, `context?` | |
| `deployments.shell(id, params)` | `command`, `cwd?`, `timeout?`, `maxChars?` | **Destructive**. The API cuts requests at about 100 s |
| `deployments.sftp(id)` | | |

### Startup, Git and domains

| Method | Parameters | Notes |
|---|---|---|
| `deployments.getStartup(id)` | | |
| `deployments.updateStartup(id, params?)` | `runtime?`, `runtimeVersion?`, `entryFile?`, `startCommand?`, `kind?`, `engine?`, `wipeFiles?` | **`wipeFiles: true` is destructive** |
| `deployments.getGit(id)` | | |
| `deployments.setAutoPull(id, params)` | `autoPull` | |
| `deployments.sync(id, params?)` | `repo?`, `branch?` | |
| `deployments.enableDomains(id)` | | |
| `deployments.setSlug(id, params)` | `slug` | |
| `deployments.removeSlug(id)` | | |
| `deployments.setCustomDomain(id, params)` | `domain` | |
| `deployments.removeCustomDomain(id)` | | |
| `deployments.verifyCustomDomain(id)` | | |

`runtime` is one of `nodejs`, `python`, `java`, `php`, `go`, `rust`, `cpp`, `lua`, `nodemon`, `bun`, `redis`, `postgresql`, `mongodb`, `mysql`, `static`, `phpweb`, `lavalink`, `uptimekuma`, `openclaw`, `hermes`.

### AI and databases

| Method | Parameters | Notes |
|---|---|---|
| `deployments.getAi(id, params?)` | `days?` | |
| `deployments.enableAi(id, params)` | `acceptTerms`, `model?`, `capTokens?` | Read the terms first |
| `deployments.updateAi(id, params?)` | `model?`, `capTokens?` | |
| `deployments.disableAi(id)` | | **Destructive** |
| `deployments.rotateAiKey(id)` | | **Destructive**. Needs AI enabled |
| `databases.rotatePassword(id)` | | **Destructive** |

### Backups and environment variables

| Method | Parameters | Notes |
|---|---|---|
| `backups.list(id)` | | |
| `backups.get(id, backupId)` | | |
| `backups.restore(id, backupId, params?)` | `mode?`, `paths?` | **Destructive**. `mode`: `replace`, `subfolder` |
| `env.list(id)` | | |
| `env.set(id, params)` | `key`, `value`, `secret?` | |
| `env.update(id, key, params?)` | `newKey?`, `value?`, `secret?` | |
| `env.delete(id, key)` | | **Destructive** |
| `env.audit(id)` | | |

### Files

| Method | Parameters | Notes |
|---|---|---|
| `files.list(id, params?)` | `path?` | |
| `files.read(id, params)` | `path`, `offset?`, `limit?` | |
| `files.write(id, params)` | `path`, `content`, `mode?` | `mode`: `overwrite`, `append`. `path` must be a file, not a folder |
| `files.writeMany(id, params)` | `files` | Array of `{ path, content, mode? }` |
| `files.readMany(id, params)` | `paths`, `maxBytes?` | |
| `files.edit(id, params)` | `path`, `oldString`, `newString`, `replaceAll?` | |
| `files.editMany(id, params)` | `path`, `edits` | Array of `{ oldString, newString, replaceAll? }` |
| `files.delete(id, params)` | `files`, `root?` | **Destructive** |
| `files.chmod(id, params)` | `file`, `mode`, `root?` | |
| `files.compress(id, params)` | `files`, `root?` | |
| `files.decompress(id, params)` | `file`, `root?`, `removeArchive?` | |
| `files.copy(id, params)` | `location` | |
| `files.mkdir(id, params)` | `name`, `root?` | |
| `files.move(id, params)` | `files`, `to` | |
| `files.rename(id, params)` | `from`, `to`, `root?` | |
| `files.history(id, params)` | `path` | |
| `files.restore(id, params)` | `path`, `versionId` | **Destructive** |
| `files.index(id, params?)` | `path?`, `ignore?`, `hashMaxBytes?`, `digest?` | |
| `files.outline(id, params?)` | `path?` | |
| `files.search(id, params)` | `query`, `regex?`, `caseSensitive?`, `path?`, `glob?`, `maxResults?` | |
| `files.tree(id, params?)` | `path?`, `depth?`, `includeVendor?`, `maxEntries?` | |
| `files.downloadUrl(id, params)` | `path` | |
| `files.uploadUrl(id, params?)` | `path?` | |

### Packages

`manager` is `npm` or `pip`.

| Method | Parameters | Notes |
|---|---|---|
| `packages.list(id, params)` | `manager` | |
| `packages.add(id, params)` | `manager`, `name`, `spec?`, `dev?` | |
| `packages.remove(id, params)` | `manager`, `name` | |

## What calls return

Field names come from the [official API reference](https://bot-hosting.net/api), which is in public beta, so responses may change. `ok` means `{ ok: true }`.

A **deployment object** includes `id`, `name`, `state`, `status`, `createdAt`, `projectId`, `owned`, `owner`, `shared`, `resources`, `runtime`, `entryFile`, `domains`, `node`, `port` and `ports`. `state` is `running`, `starting`, `stopping`, `offline`, `installing` or `unknown`.

| Method | Returns |
|---|---|
| `account.get` | `id`, `username`, `email`, `avatar`, `createdAt`, `creditsCents`, `plan`, `quota` (`pool`, `used`) |
| `projects.list` | `projects[]`: `id`, `name`, `isOwner`, `createdAt` |
| `projects.create` | `id`, `name`, `isOwner`, `createdAt` |
| `projects.delete` | `ok` |
| `runtimes.list` | `runtimes[]`, `services[]`, `databases[]`: `id`, `label`, `versions` |
| `templates.list` | `total`, `page`, `perPage`, `items[]` |
| `templates.get` | Template details, `stats`, `envSchema[]` |
| `deployments.list` | `deployments[]`. With `brief`: `id`, `name`, `state`, `url`, runtime and entry file |
| `deployments.get`, `update`, `move`, `resize` | Deployment object |
| `deployments.create` | `deployment`, `next` |
| `deployments.delete` | `ok` |
| `deployments.apply` | Same as `diagnose`, plus `restarted`, `skippedRestart` |
| `deployments.diagnose` | `state`, `installing`, `resources`, `logs`, `startup`, `http`, `direct`, `hint` |
| `deployments.check` | `url`, `status`, `ok`, `contentType`, `title`, `body`, `error`, `hint`, `links`, `note` |
| `deployments.command` | `ok`, `note`. No command output |
| `deployments.power` | `ok`, `action`, `reason`, `state`, `logs`, `hint` |
| `deployments.resources` | `state`, `cpu`, `memory`, `disk`, `network`, `uptimeMs` |
| `deployments.locations` | `paid`, `active`, `current`, `latestBackup`, `locations[]`, `move`, `nextMoveAt` |
| `deployments.relocate` | `move` |
| `deployments.logs` | `lines`, `state`, `settled`, `hint` |
| `deployments.searchLogs` | `matches[]` (`line`, `text`, `around`), `scanned`, `truncated` |
| `deployments.shell` | `exitCode`, `output`, `truncated`, `cwd`, `durationMs`, `timedOut` |
| `deployments.sftp` | `host`, `port`, `username`, `password` (**shown in full**) |
| `deployments.getStartup`, `updateStartup` | `kind`, `runtime`, `runtimeVersion`, `entryFile`, `startCommand`, `engine` |
| `deployments.getGit`, `setAutoPull` | `linked`, `repo`, `branch`, `autoPull` |
| `deployments.sync` | `ok`, `commit`, `repo`, `branch` |
| `deployments.enableDomains` | `subdomain`, `url`, `note` |
| `deployments.setSlug` | `ok`, `url` |
| `deployments.removeSlug`, `removeCustomDomain` | `ok` |
| `deployments.setCustomDomain` | `token` (for DNS verification) |
| `deployments.verifyCustomDomain` | `verified`, `reason` |
| `deployments.getAi` | `enabled`, `model`, token budget and balance, `models[]`, `usage[]` |
| `deployments.enableAi` | `baseUrl`, `apiKey` (shown once), `keyHint`, `model`, `capTokens`, `env` |
| `deployments.updateAi` | `model`, `capTokens` |
| `deployments.disableAi` | `enabled` |
| `deployments.rotateAiKey` | `apiKey` (shown once), `keyHint` |
| `databases.rotatePassword` | `password`, `restarting` |
| `backups.list` | `available`, `backups[]`, `operation` |
| `backups.get` | `id`, `time`, `kind`, `files`, `sizeBytes` |
| `backups.restore` | `ok`, `operation` |
| `env.list` | `variables[]`: `key`, `value`, `secret`, `system` |
| `env.set`, `env.update` | `ok`, `key` |
| `env.delete` | `ok` |
| `env.audit` | `used`, `missing`, `unused`, `placeholders`, `note` |
| `files.list` | `path`, `entries[]`: `name`, `type`, `sizeBytes`, `modifiedAt`, `mode` |
| `files.read` | `path`, `content`, `offset`, `lines`, `totalLines`, `hasMore` |
| `files.readMany` | `files[]`, `truncated`, `note` |
| `files.write` | `ok`, `path`, `bytes`, `lines` |
| `files.writeMany` | `ok`, `written[]`, `failed[]` |
| `files.edit`, `editMany` | `ok`, `path`, `replacements`, `bytes`, `lines`, `context` |
| `files.delete` | `ok`, `deleted` |
| `files.chmod`, `copy`, `mkdir`, `rename` | `ok` |
| `files.compress` | `ok`, `archive` |
| `files.decompress` | `ok`, `archiveRemoved` |
| `files.move` | `ok`, `moved[]`, `failed[]` |
| `files.history` | `path`, `versions[]`: `id`, `savedAt`, `bytes` |
| `files.restore` | `ok`, `path`, `bytes`, `lines`, `context` |
| `files.index` | `unchanged`, `digest`, `truncated`, `entries[]` |
| `files.outline` | `files[]`, `truncated`, `note` |
| `files.search` | `matches[]` (`path`, `line`, `text`), `filesScanned`, `truncated` |
| `files.tree` | `root`, `tree`, `files`, `directories`, `truncated` |
| `files.downloadUrl` | `url`, `expiresAt` |
| `files.uploadUrl` | `url`, `field`, `expiresAt` (single use, 15 minutes) |
| `packages.list`, `add`, `remove` | `manager`, `file`, `exists`, `packages[]` |

## Behaviour worth knowing

- `files.delete`: deleted files can be restored through history, but deleted **folders** are gone for good.
- `files.copy`: `location` is the file to duplicate. The copy gets a " copy" suffix.
- `files.move` never overwrites. Check `failed`.
- `files.writeMany` is limited to 5 MB of content per call.
- `files.read` returns 400 lines by default. `offset` starts at 0.
- `deployments.command` writes to the app's standard input. It is not a shell.
- `deployments.enableAi` with `acceptTerms: true` accepts the terms at https://kilo.ai/terms and uses the owner's purchased AI Tokens.
- `projects.delete` also deletes every deployment in the project.

## File transfers

These helpers request a signed URL and use it for you. Your API key is not sent to that URL.

```js
await bh.upload(id, [{ name: 'notes.txt', data: 'hello' }], '/');
const bytes = await bh.download(id, '/notes.txt'); // Buffer
```

`data` can be a string, `Uint8Array` or `Blob`. `download` holds the whole file in memory.

## Errors

An error response from the API, or from a signed file transfer, throws `APIError`:

| Property | Meaning |
|---|---|
| `status` | HTTP status |
| `method`, `path` | The request that failed |
| `body` | The response body |
| `retryAfter` | Seconds from the `Retry-After` header, or `null` |

```js
const { APIError } = require('bot-hosting-api');

try {
  await bh.deployments.create({ name: 'test', source: 'blank' });
} catch (err) {
  if (!(err instanceof APIError)) throw err;
  if (err.body?.error?.code === 'SLOTS_EXHAUSTED') console.error('No free slots.');
  else console.error(err.status, err.message);
}
```

Network failures, timeouts and aborts are not wrapped. A missing API key or an invalid ID gives a `TypeError`.

`BotHostingError` is a deprecated alias of `APIError`. Note that `err.name` is now `'APIError'`.

## Timeouts, retries and rate limits

- Only 429 responses are retried, waiting for `Retry-After`. There is currently no upper limit on that wait.
- After a timeout or server error, check what happened before repeating a call that changes something.
- The limits are 120 requests a minute per key and 300 per user. `bh.rateLimitRemaining` holds the last reported budget.

## Where to find IDs

| Value | Where to look |
|---|---|
| `id` (deployment) | `deployments.list()` |
| `id`, `projectId`, `toProjectId` (project) | `projects.list()` |
| `slug`, `templateId` (template) | `templates.list()` |
| `backupId` | `backups.list(id)` |
| `versionId` | `files.history(id, { path })` |
| `location` (for `relocate`) | The `key` from `deployments.locations(id)`, such as `chicago\|US` |
