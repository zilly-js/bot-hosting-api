/// <reference types="node" />

declare class BotHosting {
  constructor(options?: BotHosting.ClientOptions | string);
  rateLimitRemaining: number | null;
  request<T = any>(method: string, path: string, params?: object, options?: BotHosting.RequestOptions): Promise<T>;
  upload(id: string, files: { name: string; data: string | Uint8Array | Blob }[], directory?: string, options?: BotHosting.RequestOptions): Promise<unknown>;
  download(id: string, path: string, options?: BotHosting.RequestOptions): Promise<Buffer>;
  account: {
    get<T = any>(options?: BotHosting.RequestOptions): Promise<T>;
  };
  projects: {
    list<T = any>(options?: BotHosting.RequestOptions): Promise<T>;
    create<T = any>(params: { name: string }, options?: BotHosting.RequestOptions): Promise<T>;
    /** Destructive. */
    delete<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
  };
  runtimes: {
    list<T = any>(options?: BotHosting.RequestOptions): Promise<T>;
  };
  templates: {
    list<T = any>(params?: { sort?: 'trending'|'deployed'|'rated'|'newest'; category?: string; q?: string; official?: boolean; page?: number; perPage?: number }, options?: BotHosting.RequestOptions): Promise<T>;
    get<T = any>(slug: string, options?: BotHosting.RequestOptions): Promise<T>;
  };
  deployments: {
    list<T = any>(params?: { name?: string; brief?: boolean }, options?: BotHosting.RequestOptions): Promise<T>;
    get<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
    create<T = any>(params: { name: string; source: 'blank'|'github'|'template'; ramMB?: number; cpuPct?: number; storageMB?: number; projectId?: string; githubRepo?: string; branch?: string; templateId?: string; env?: Record<string, string> | string; runtime?: 'nodejs'|'python'|'java'|'php'|'go'|'rust'|'cpp'|'lua'|'nodemon'|'bun'|'redis'|'postgresql'|'mongodb'|'mysql'|'static'|'phpweb'|'lavalink'|'uptimekuma'|'openclaw'|'hermes'; runtimeVersion?: string }, options?: BotHosting.RequestOptions): Promise<T>;
    update<T = any>(id: string, params?: { name?: string }, options?: BotHosting.RequestOptions): Promise<T>;
    /** Destructive. */
    delete<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
    apply<T = any>(id: string, params?: { restart?: boolean; waitSeconds?: number }, options?: BotHosting.RequestOptions): Promise<T>;
    check<T = any>(id: string, params?: { path?: string; method?: 'GET'|'POST'|'PUT'|'PATCH'|'DELETE'; body?: string | object; headers?: Record<string, string> }, options?: BotHosting.RequestOptions): Promise<T>;
    command<T = any>(id: string, params: { command: string }, options?: BotHosting.RequestOptions): Promise<T>;
    diagnose<T = any>(id: string, params?: { waitSeconds?: number }, options?: BotHosting.RequestOptions): Promise<T>;
    power<T = any>(id: string, params: { action: 'start'|'stop'|'restart'|'kill'; waitSeconds?: number }, options?: BotHosting.RequestOptions): Promise<T>;
    resize<T = any>(id: string, params: { ramMB: number; cpuPct: number; storageMB: number }, options?: BotHosting.RequestOptions): Promise<T>;
    resources<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
    move<T = any>(id: string, params: { toProjectId: string }, options?: BotHosting.RequestOptions): Promise<T>;
    locations<T = any>(id: string, params?: { waitSeconds?: number }, options?: BotHosting.RequestOptions): Promise<T>;
    /** Destructive. */
    relocate<T = any>(id: string, params: { location: string }, options?: BotHosting.RequestOptions): Promise<T>;
    logs<T = any>(id: string, params?: { size?: number; waitSeconds?: number }, options?: BotHosting.RequestOptions): Promise<T>;
    searchLogs<T = any>(id: string, params: { pattern: string; lines?: number; context?: number }, options?: BotHosting.RequestOptions): Promise<T>;
    /** Destructive. */
    shell<T = any>(id: string, params: { command: string; cwd?: string; timeout?: number; maxChars?: number }, options?: BotHosting.RequestOptions): Promise<T>;
    sftp<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
    getStartup<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
    updateStartup<T = any>(id: string, params?: { runtime?: 'nodejs'|'python'|'java'|'php'|'go'|'rust'|'cpp'|'lua'|'nodemon'|'bun'|'redis'|'postgresql'|'mongodb'|'mysql'|'static'|'phpweb'|'lavalink'|'uptimekuma'|'openclaw'|'hermes'; runtimeVersion?: string; entryFile?: string; startCommand?: string | null; kind?: 'runtime'|'database'|'service'; engine?: string; wipeFiles?: boolean }, options?: BotHosting.RequestOptions): Promise<T>;
    getGit<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
    setAutoPull<T = any>(id: string, params: { autoPull: boolean }, options?: BotHosting.RequestOptions): Promise<T>;
    sync<T = any>(id: string, params?: { repo?: string; branch?: string }, options?: BotHosting.RequestOptions): Promise<T>;
    enableDomains<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
    setSlug<T = any>(id: string, params: { slug: string }, options?: BotHosting.RequestOptions): Promise<T>;
    removeSlug<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
    setCustomDomain<T = any>(id: string, params: { domain: string }, options?: BotHosting.RequestOptions): Promise<T>;
    removeCustomDomain<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
    verifyCustomDomain<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
    getAi<T = any>(id: string, params?: { days?: number }, options?: BotHosting.RequestOptions): Promise<T>;
    enableAi<T = any>(id: string, params: { acceptTerms: boolean; model?: string; capTokens?: number }, options?: BotHosting.RequestOptions): Promise<T>;
    updateAi<T = any>(id: string, params?: { model?: string; capTokens?: number }, options?: BotHosting.RequestOptions): Promise<T>;
    /** Destructive. */
    disableAi<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
    /** Destructive. */
    rotateAiKey<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
  };
  databases: {
    /** Destructive. */
    rotatePassword<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
  };
  backups: {
    list<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
    get<T = any>(id: string, backupId: string, options?: BotHosting.RequestOptions): Promise<T>;
    /** Destructive. */
    restore<T = any>(id: string, backupId: string, params?: { mode?: 'replace'|'subfolder'; paths?: string[] }, options?: BotHosting.RequestOptions): Promise<T>;
  };
  env: {
    list<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
    set<T = any>(id: string, params: { key: string; value: string; secret?: boolean }, options?: BotHosting.RequestOptions): Promise<T>;
    update<T = any>(id: string, key: string, params?: { newKey?: string; value?: string; secret?: boolean }, options?: BotHosting.RequestOptions): Promise<T>;
    /** Destructive. */
    delete<T = any>(id: string, key: string, options?: BotHosting.RequestOptions): Promise<T>;
    audit<T = any>(id: string, options?: BotHosting.RequestOptions): Promise<T>;
  };
  files: {
    list<T = any>(id: string, params?: { path?: string }, options?: BotHosting.RequestOptions): Promise<T>;
    read<T = any>(id: string, params: { path: string; offset?: number; limit?: number }, options?: BotHosting.RequestOptions): Promise<T>;
    write<T = any>(id: string, params: { path: string; content: string | object; mode?: 'overwrite'|'append' }, options?: BotHosting.RequestOptions): Promise<T>;
    writeMany<T = any>(id: string, params: { files: { path: string; content: string; mode?: 'overwrite'|'append' }[] }, options?: BotHosting.RequestOptions): Promise<T>;
    readMany<T = any>(id: string, params: { paths: string[]; maxBytes?: number }, options?: BotHosting.RequestOptions): Promise<T>;
    edit<T = any>(id: string, params: { path: string; oldString: string; newString: string; replaceAll?: boolean }, options?: BotHosting.RequestOptions): Promise<T>;
    editMany<T = any>(id: string, params: { path: string; edits: { oldString: string; newString: string; replaceAll?: boolean }[] }, options?: BotHosting.RequestOptions): Promise<T>;
    /** Destructive. */
    delete<T = any>(id: string, params: { files: string[]; root?: string }, options?: BotHosting.RequestOptions): Promise<T>;
    chmod<T = any>(id: string, params: { file: string; mode: string; root?: string }, options?: BotHosting.RequestOptions): Promise<T>;
    compress<T = any>(id: string, params: { files: string[]; root?: string }, options?: BotHosting.RequestOptions): Promise<T>;
    decompress<T = any>(id: string, params: { file: string; root?: string; removeArchive?: boolean }, options?: BotHosting.RequestOptions): Promise<T>;
    copy<T = any>(id: string, params: { location: string }, options?: BotHosting.RequestOptions): Promise<T>;
    mkdir<T = any>(id: string, params: { name: string; root?: string }, options?: BotHosting.RequestOptions): Promise<T>;
    move<T = any>(id: string, params: { files: string[]; to: string }, options?: BotHosting.RequestOptions): Promise<T>;
    rename<T = any>(id: string, params: { from: string; to: string; root?: string }, options?: BotHosting.RequestOptions): Promise<T>;
    history<T = any>(id: string, params: { path: string }, options?: BotHosting.RequestOptions): Promise<T>;
    /** Destructive. */
    restore<T = any>(id: string, params: { path: string; versionId: string }, options?: BotHosting.RequestOptions): Promise<T>;
    index<T = any>(id: string, params?: { path?: string; ignore?: string[]; hashMaxBytes?: number; digest?: string }, options?: BotHosting.RequestOptions): Promise<T>;
    outline<T = any>(id: string, params?: { path?: string }, options?: BotHosting.RequestOptions): Promise<T>;
    search<T = any>(id: string, params: { query: string; regex?: boolean; caseSensitive?: boolean; path?: string; glob?: string; maxResults?: number }, options?: BotHosting.RequestOptions): Promise<T>;
    tree<T = any>(id: string, params?: { path?: string; depth?: number; includeVendor?: boolean; maxEntries?: number }, options?: BotHosting.RequestOptions): Promise<T>;
    downloadUrl<T = any>(id: string, params: { path: string }, options?: BotHosting.RequestOptions): Promise<T>;
    uploadUrl<T = any>(id: string, params?: { path?: string }, options?: BotHosting.RequestOptions): Promise<T>;
  };
  packages: {
    list<T = any>(id: string, params: { manager: 'npm'|'pip' }, options?: BotHosting.RequestOptions): Promise<T>;
    add<T = any>(id: string, params: { manager: 'npm'|'pip'; name: string; spec?: string; dev?: boolean }, options?: BotHosting.RequestOptions): Promise<T>;
    remove<T = any>(id: string, params: { manager: 'npm'|'pip'; name: string }, options?: BotHosting.RequestOptions): Promise<T>;
  };
}

declare namespace BotHosting {
  export interface ClientOptions {
    apiKey?: string;
    baseUrl?: string;
    timeoutMs?: number;
    maxRetries?: number;
    fetch?: typeof fetch;
  }

  export interface RequestOptions {
    signal?: AbortSignal;
    timeoutMs?: number;
  }

  export class APIError extends Error {
    status: number;
    method: string;
    path: string;
    body: unknown;
    retryAfter: number | null;
  }

  /** @deprecated Use APIError. */
  export const BotHostingError: typeof APIError;
  /** @deprecated Use APIError. */
  export type BotHostingError = APIError;

  export { BotHosting, BotHosting as default };
}

export = BotHosting;