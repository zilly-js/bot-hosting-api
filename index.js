'use strict';

const ENDPOINTS = require('./endpoints');

class APIError extends Error {
  constructor(message, details) {
    super(message);
    this.name = 'APIError';
    Object.assign(this, details);
  }
}

const sleep = (ms, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) return reject(signal.reason);
  const onAbort = () => { clearTimeout(timer); reject(signal.reason); };
  const timer = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve(); }, ms);
  signal?.addEventListener('abort', onAbort, { once: true });
});

class BotHosting {
  #apiKey;
  #fetch;

  constructor(options = {}) {
    const opts = typeof options === 'string' ? { apiKey: options } : options;
    this.#apiKey = opts.apiKey ?? process.env.BOTHOSTING_API_KEY;
    if (!this.#apiKey) throw new TypeError('Missing API key: pass apiKey or set BOTHOSTING_API_KEY');
    this.#fetch = opts.fetch ?? globalThis.fetch;
    this.baseUrl = (opts.baseUrl ?? 'https://bot-hosting.net/api/v1').replace(/\/+$/, '');
    this.timeoutMs = opts.timeoutMs ?? 120_000;
    this.maxRetries = opts.maxRetries ?? 2;
    this.rateLimitRemaining = null;

    for (const [name, [method, template]] of Object.entries(ENDPOINTS)) {
      const [group, action] = name.split('.');
      const pathParams = template.match(/:\w+/g) ?? [];
      this[group] ??= {};
      this[group][action] = (...args) => {
        let path = template;
        for (const placeholder of pathParams) {
          const value = args.shift();
          // "." and ".." would be resolved by the URL parser and hit a different endpoint.
          if (typeof value !== 'string' || ['', '.', '..'].includes(value)) {
            return Promise.reject(new TypeError(`${name}: invalid ${placeholder.slice(1)}`));
          }
          path = path.replace(placeholder, () => encodeURIComponent(value));
        }
        // A lone object with signal or timeoutMs is treated as request options, not parameters.
        const [params, requestOptions] = args;
        const onlyOptions = args.length === 1 && params && ('signal' in params || ('timeoutMs' in params));
        return onlyOptions
          ? this.request(method, path, undefined, params)
          : this.request(method, path, params, requestOptions);
      };
    }
  }

  async request(method, path, params, { signal, timeoutMs = this.timeoutMs } = {}) {
    const url = new URL(this.baseUrl + path);
    const headers = { Authorization: `Bearer ${this.#apiKey}`, Accept: 'application/json' };
    let body;

    if (method === 'GET' || method === 'DELETE') {
      for (const [key, value] of Object.entries(params ?? {})) {
        if (value === undefined || value === null) continue;
        url.searchParams.set(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
      }
    } else if (params && Object.keys(params).length) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(params);
    }

    for (let attempt = 0; ; attempt++) {
      const timeout = AbortSignal.timeout(timeoutMs);
      const res = await this.#fetch(url, {
        method, headers, body,
        redirect: 'error',
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });

      const remaining = res.headers.get('x-ratelimit-remaining');
      if (remaining !== null) this.rateLimitRemaining = Number(remaining);

      const text = await res.text();
      let data = text || null;
      try { data = JSON.parse(text); } catch { /* not JSON: keep the text */ }

      if (res.ok) return data;

      const header = res.headers.get('retry-after');
      const retryAfter = header === null || Number.isNaN(Number(header)) ? null : Number(header);

      if (res.status === 429 && attempt < this.maxRetries) {
        await sleep((retryAfter ?? 2 ** attempt) * 1000, signal);
        continue;
      }

      const detail = data?.error?.message ?? data?.error ?? data?.message ?? res.statusText;
      throw new APIError(`${method} ${path} failed (${res.status}): ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`, {
        status: res.status, method, path, body: data, retryAfter,
      });
    }
  }

  /** Upload files (including binary) through a one-time signed URL. */
  async upload(id, files, directory = '/', options = {}) {
    const { url, field } = await this.files.uploadUrl(id, { path: directory }, options);
    const form = new FormData();
    for (const { name, data } of files) {
      form.append(field || 'files', data instanceof Blob ? data : new Blob([data]), name);
    }
    // The signed URL is its own credential: the API key is deliberately not sent.
    return this.#signed(url, { method: 'POST', body: form }, options, async (res) => {
      const text = await res.text();
      try { return JSON.parse(text); } catch { return text; }
    });
  }

  /** Download one file as a Buffer. */
  async download(id, path, options = {}) {
    const { url } = await this.files.downloadUrl(id, { path }, options);
    return this.#signed(url, {}, options, async (res) => Buffer.from(await res.arrayBuffer()));
  }

  async #signed(url, init, { signal, timeoutMs = this.timeoutMs }, read) {
    const timeout = AbortSignal.timeout(timeoutMs);
    const res = await this.#fetch(url, { ...init, signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
    if (!res.ok) {
      throw new APIError(`File transfer failed (${res.status})`, {
        status: res.status, method: init.method ?? 'GET', path: new URL(url).pathname,
        body: await res.text(), retryAfter: null,
      });
    }
    return read(res);
  }
}

module.exports = BotHosting;
module.exports.default = BotHosting;
module.exports.BotHosting = BotHosting;
module.exports.APIError = APIError;
/** @deprecated Use APIError. */
module.exports.BotHostingError = APIError;