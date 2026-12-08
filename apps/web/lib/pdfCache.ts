/**
 * Bookify Client PDF Cache Adapter
 *
 * Storage priority:
 *   1. Origin Private File System (OPFS) via `navigator.storage.getDirectory()` (no external folder permission required)
 *   2. IndexedDB fallback (`bookify-pdf-cache-v1`)
 *   3. In-memory fallback (Uint8Array / Blob store)
 *
 * Retention & Security:
 *   - Customer-namespaced (`cust_<safeId>`)
 *   - Keyed by bookingId + bookingRevision + templateVersion + assetRevision
 *   - Fixed 10-day TTL (`expiresAt = createdAt + 10 days`), never extended on read/preview/download/print
 *   - Lazy expiration: browsers cannot guarantee physical cleanup while closed; expired entries are
 *     rejected before reuse and pruned on startup, login, shipment access, and cache writes
 *   - Atomic write + metadata publication prevents partial/corrupted files from being treated as valid
 *   - Auth-epoch guard prevents pending async writes from recreating files after logout or account switch
 *   - Never deletes or modifies user-downloaded files outside origin-private cache
 */

export const PDF_CACHE_TTL_MS = 10 * 24 * 60 * 60 * 1000; // 10 days
export const PDF_CACHE_ROOT_DIR = 'bookify-pdf-cache';
export const PDF_CACHE_IDB_NAME = 'bookify-pdf-cache-v1';
export const PDF_CACHE_IDB_STORE = 'pdfs';
const PDF_CACHE_BROADCAST_CHANNEL = 'bookify_pdf_cache_sync';

export type PdfCacheBackendKind = 'opfs' | 'indexeddb' | 'memory';

export interface PdfCacheKeyInput {
  customerId: string;
  bookingId: string;
  bookingRevision?: string | number;
  templateVersion: number;
  assetRevision?: string;
}

export interface PdfCacheMetadata {
  key: string;
  customerId: string;
  bookingId: string;
  bookingRevision: string;
  templateVersion: number;
  assetRevision: string;
  createdAt: number;
  expiresAt: number;
  byteLength: number;
  checksum: string;
}

export interface PdfCacheReadResult {
  bytes: Uint8Array;
  metadata: PdfCacheMetadata;
  backend: PdfCacheBackendKind;
}

export interface PdfCacheWriteResult {
  stored: boolean;
  abortedByAuthChange?: boolean;
  backend: PdfCacheBackendKind;
  metadata?: PdfCacheMetadata;
}

// Minimal structural interfaces so unit tests can inject mock OPFS / IDB cleanly in Node.js
export interface OpfsWritableLike {
  write(data: Uint8Array | string): Promise<void>;
  close(): Promise<void>;
}

export interface OpfsFileHandleLike {
  getFile(): Promise<{ arrayBuffer(): Promise<ArrayBuffer>; text(): Promise<string> }>;
  createWritable(): Promise<OpfsWritableLike>;
}

export interface OpfsDirectoryHandleLike {
  getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<OpfsDirectoryHandleLike>;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<OpfsFileHandleLike>;
  removeEntry(name: string, options?: { recursive?: boolean }): Promise<void>;
  entries(): AsyncIterableIterator<[string, { kind: 'file' | 'directory'; name: string }]>;
}

export interface PdfCacheAdapterOptions {
  now?: () => number;
  ttlMs?: number;
  getOpfsRoot?: () => Promise<OpfsDirectoryHandleLike | null>;
  idbFactory?: IDBFactory | null;
  broadcastChannelFactory?: (name: string) => {
    postMessage(msg: any): void;
    onmessage: ((ev: any) => void) | null;
    close?: () => void;
  };
}

function sanitizeSegment(raw: string, fallback = 'default'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_.-]/g, '_');
  return cleaned || fallback;
}

function shortHash(input: string): string {
  // Deterministic 32-bit FNV-1a hex digest (synchronous, works in all JS runtimes)
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function computeBytesChecksum(bytes: Uint8Array): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193);
  }
  return `${bytes.length}:${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export function isValidPdfBytes(bytes: Uint8Array): boolean {
  if (!bytes || bytes.length < 8) return false;
  // Must start with %PDF-
  return (
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}

export function buildDeterministicPdfCacheKey(input: PdfCacheKeyInput): {
  namespace: string;
  safeKey: string;
  bookingRevision: string;
  assetRevision: string;
} {
  const namespace = `cust_${sanitizeSegment(input.customerId)}`;
  const bookingSeg = sanitizeSegment(input.bookingId, 'booking');
  const bookingRevision = String(input.bookingRevision ?? '1');
  const assetRevision = String(input.assetRevision ?? 'none');
  const revHash = shortHash(bookingRevision);
  const assetHash = shortHash(assetRevision);
  const safeKey = `${bookingSeg}__r${revHash}__t${input.templateVersion}__a${assetHash}`;
  return { namespace, safeKey, bookingRevision, assetRevision };
}

interface StoredIdbRecord {
  id: string; // `${namespace}/${safeKey}`
  namespace: string;
  bytes: Uint8Array;
  metadata: PdfCacheMetadata;
}

export class PdfCacheAdapter {
  private readonly now: () => number;
  private readonly ttlMs: number;
  private readonly customGetOpfsRoot?: () => Promise<OpfsDirectoryHandleLike | null>;
  private readonly customIdbFactory?: IDBFactory | null;
  private readonly memoryStore = new Map<string, StoredIdbRecord>();
  private activeCustomerNamespace: string | null = null;
  private hasAuthContext = false;
  private authEpoch = 0;
  private channel: {
    postMessage(msg: any): void;
    onmessage: ((ev: any) => void) | null;
    close?: () => void;
  } | null = null;

  constructor(options: PdfCacheAdapterOptions = {}) {
    this.now = options.now ?? (() => Date.now());
    this.ttlMs = options.ttlMs ?? PDF_CACHE_TTL_MS;
    this.customGetOpfsRoot = options.getOpfsRoot;
    this.customIdbFactory = options.idbFactory;

    const bcFactory =
      options.broadcastChannelFactory ??
      (typeof BroadcastChannel !== 'undefined' ? (name: string) => new BroadcastChannel(name) : undefined);

    if (bcFactory) {
      try {
        const ch = bcFactory(PDF_CACHE_BROADCAST_CHANNEL);
        ch.onmessage = (ev: any) => {
          const msg = ev?.data;
          if (!msg || typeof msg !== 'object') return;
          if (msg.type === 'INVALIDATE_ALL' || msg.type === 'ACCOUNT_SWITCH') {
            this.hasAuthContext = true;
            this.authEpoch++;
            if (msg.type === 'INVALIDATE_ALL') {
              this.activeCustomerNamespace = null;
            }
            this.memoryStore.clear();
          } else if (msg.type === 'INVALIDATE_CUSTOMER' && typeof msg.namespace === 'string') {
            this.authEpoch++;
            for (const [k, rec] of this.memoryStore.entries()) {
              if (rec.namespace === msg.namespace) this.memoryStore.delete(k);
            }
          }
        };
        this.channel = ch;
      } catch {
        this.channel = null;
      }
    }
  }

  getAuthEpoch(): number {
    return this.authEpoch;
  }

  getActiveNamespace(): string | null {
    return this.activeCustomerNamespace;
  }

  private isNamespaceAuthorized(namespace: string): boolean {
    if (!this.hasAuthContext) return true;
    return this.activeCustomerNamespace === namespace;
  }

  /**
   * Sets the active authenticated customer namespace.
   * On account switch, invalidates the previous customer's in-memory cache and increments authEpoch
   * so in-flight writes from the previous customer are aborted cleanly.
   */
  async setActiveCustomer(customerId: string | null | undefined): Promise<void> {
    this.hasAuthContext = true;
    const nextNs = customerId ? `cust_${sanitizeSegment(customerId)}` : null;
    if (nextNs !== this.activeCustomerNamespace) {
      const prevNs = this.activeCustomerNamespace;
      this.authEpoch++;
      this.activeCustomerNamespace = nextNs;
      if (prevNs) {
        for (const [k, rec] of this.memoryStore.entries()) {
          if (rec.namespace === prevNs) this.memoryStore.delete(k);
        }
        try {
          this.channel?.postMessage({ type: 'ACCOUNT_SWITCH', prevNs, nextNs });
        } catch {
          // Ignore BroadcastChannel errors
        }
      }
    }
    if (nextNs) {
      await this.cleanupExpired(nextNs);
    }
  }

  /**
   * Invalidates caches on logout and aborts any pending async writes.
   * Never touches user-downloaded files outside origin-private cache.
   */
  async invalidateOnLogout(customerId?: string | null): Promise<void> {
    this.hasAuthContext = true;
    const targetNs = customerId ? `cust_${sanitizeSegment(customerId)}` : this.activeCustomerNamespace;
    this.authEpoch++;
    this.activeCustomerNamespace = null;
    this.memoryStore.clear();

    try {
      this.channel?.postMessage({ type: 'INVALIDATE_ALL' });
    } catch {
      // Ignore
    }

    if (targetNs) {
      await this.clearNamespaceStorage(targetNs);
    }
  }

  private async getOpfsCacheRoot(): Promise<OpfsDirectoryHandleLike | null> {
    try {
      let root: OpfsDirectoryHandleLike | null = null;
      if (this.customGetOpfsRoot) {
        root = await this.customGetOpfsRoot();
      } else if (typeof navigator !== 'undefined' && navigator.storage?.getDirectory) {
        root = (await navigator.storage.getDirectory()) as unknown as OpfsDirectoryHandleLike;
      }
      if (!root) return null;
      return await root.getDirectoryHandle(PDF_CACHE_ROOT_DIR, { create: true });
    } catch {
      return null;
    }
  }

  private getIdbFactory(): IDBFactory | null {
    if (this.customIdbFactory !== undefined) return this.customIdbFactory;
    if (typeof indexedDB !== 'undefined') return indexedDB;
    return null;
  }

  private async openIdb(): Promise<IDBDatabase | null> {
    const factory = this.getIdbFactory();
    if (!factory) return null;

    return new Promise((resolve) => {
      try {
        const req = factory.open(PDF_CACHE_IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(PDF_CACHE_IDB_STORE)) {
            db.createObjectStore(PDF_CACHE_IDB_STORE, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  private isMetadataValid(meta: PdfCacheMetadata, input: PdfCacheKeyInput, bytes: Uint8Array): boolean {
    const expected = buildDeterministicPdfCacheKey(input);
    if (meta.key !== expected.safeKey) return false;
    if (meta.customerId !== input.customerId) return false;
    if (meta.bookingId !== input.bookingId) return false;
    if (meta.bookingRevision !== expected.bookingRevision) return false;
    if (meta.templateVersion !== input.templateVersion) return false;
    if (meta.assetRevision !== expected.assetRevision) return false;
    if (this.now() >= meta.expiresAt) return false;
    if (!isValidPdfBytes(bytes)) return false;
    if (bytes.length !== meta.byteLength) return false;
    if (computeBytesChecksum(bytes) !== meta.checksum) return false;
    return true;
  }

  /**
   * Reads a cached PDF if valid and unexpired.
   * Never extends `expiresAt` on read/preview/download/print.
   */
  async get(input: PdfCacheKeyInput): Promise<PdfCacheReadResult | null> {
    const { namespace, safeKey } = buildDeterministicPdfCacheKey(input);
    if (!this.isNamespaceAuthorized(namespace)) {
      return null;
    }
    const fullId = `${namespace}/${safeKey}`;

    // 1. Try OPFS
    const opfsRoot = await this.getOpfsCacheRoot();
    if (opfsRoot) {
      try {
        const nsDir = await opfsRoot.getDirectoryHandle(namespace, { create: false });
        const pdfHandle = await nsDir.getFileHandle(`${safeKey}.pdf`, { create: false });
        const metaHandle = await nsDir.getFileHandle(`${safeKey}.meta.json`, { create: false });

        const metaText = await (await metaHandle.getFile()).text();
        const metadata = JSON.parse(metaText) as PdfCacheMetadata;
        const pdfBuf = await (await pdfHandle.getFile()).arrayBuffer();
        const bytes = new Uint8Array(pdfBuf);

        if (this.isMetadataValid(metadata, input, bytes)) {
          return { bytes, metadata, backend: 'opfs' };
        }

        // Expired or corrupted: purge entry lazily
        await this.deleteOpfsEntry(nsDir, safeKey);
        return null;
      } catch {
        // Missing or unreadable in OPFS -> check fallbacks below
      }
    }

    // 2. Try IndexedDB
    const db = await this.openIdb();
    if (db) {
      try {
        const rec = await new Promise<StoredIdbRecord | null>((resolve) => {
          const tx = db.transaction(PDF_CACHE_IDB_STORE, 'readonly');
          const req = tx.objectStore(PDF_CACHE_IDB_STORE).get(fullId);
          req.onsuccess = () => resolve((req.result as StoredIdbRecord) || null);
          req.onerror = () => resolve(null);
        });
        if (rec) {
          const bytes = rec.bytes instanceof Uint8Array ? rec.bytes : new Uint8Array(rec.bytes);
          if (this.isMetadataValid(rec.metadata, input, bytes)) {
            db.close();
            return { bytes, metadata: rec.metadata, backend: 'indexeddb' };
          }
          await this.deleteIdbEntry(db, fullId);
        }
        db.close();
      } catch {
        try {
          db.close();
        } catch {}
      }
    }

    // 3. Try In-Memory fallback
    const mem = this.memoryStore.get(fullId);
    if (mem) {
      if (this.isMetadataValid(mem.metadata, input, mem.bytes)) {
        return { bytes: mem.bytes, metadata: mem.metadata, backend: 'memory' };
      }
      this.memoryStore.delete(fullId);
    }

    return null;
  }

  /**
   * Atomically writes a complete, validated PDF and publishes its metadata.
   * Aborts if authEpoch or active customer changes mid-write.
   */
  async set(input: PdfCacheKeyInput, bytes: Uint8Array): Promise<PdfCacheWriteResult> {
    if (!isValidPdfBytes(bytes)) {
      throw new Error('Refusing to cache invalid or incomplete PDF bytes');
    }

    const { namespace, safeKey, bookingRevision, assetRevision } = buildDeterministicPdfCacheKey(input);
    const fullId = `${namespace}/${safeKey}`;
    const writeEpoch = this.authEpoch;

    if (!this.isNamespaceAuthorized(namespace)) {
      return { stored: false, abortedByAuthChange: true, backend: 'memory' };
    }

    const createdAt = this.now();
    const metadata: PdfCacheMetadata = {
      key: safeKey,
      customerId: input.customerId,
      bookingId: input.bookingId,
      bookingRevision,
      templateVersion: input.templateVersion,
      assetRevision,
      createdAt,
      expiresAt: createdAt + this.ttlMs,
      byteLength: bytes.length,
      checksum: computeBytesChecksum(bytes),
    };

    const isWriteStillAuthorized = () =>
      this.authEpoch === writeEpoch && this.isNamespaceAuthorized(namespace);

    // 1. Primary: OPFS with temp file + metadata publication
    const opfsRoot = await this.getOpfsCacheRoot();
    if (opfsRoot) {
      const tmpName = `${safeKey}.tmp.${Math.random().toString(36).slice(2, 10)}`;
      let nsDir: OpfsDirectoryHandleLike | null = null;
      try {
        nsDir = await opfsRoot.getDirectoryHandle(namespace, { create: true });

        // Stage into temp file
        const tmpHandle = await nsDir.getFileHandle(tmpName, { create: true });
        const tmpWritable = await tmpHandle.createWritable();
        await tmpWritable.write(bytes);
        await tmpWritable.close();

        if (!isWriteStillAuthorized()) {
          await nsDir.removeEntry(tmpName).catch(() => {});
          return { stored: false, abortedByAuthChange: true, backend: 'opfs' };
        }

        // Write verified PDF and then publish metadata last
        const pdfHandle = await nsDir.getFileHandle(`${safeKey}.pdf`, { create: true });
        const pdfWritable = await pdfHandle.createWritable();
        await pdfWritable.write(bytes);
        await pdfWritable.close();

        await nsDir.removeEntry(tmpName).catch(() => {});

        if (!isWriteStillAuthorized()) {
          await this.deleteOpfsEntry(nsDir, safeKey);
          return { stored: false, abortedByAuthChange: true, backend: 'opfs' };
        }

        const metaHandle = await nsDir.getFileHandle(`${safeKey}.meta.json`, { create: true });
        const metaWritable = await metaHandle.createWritable();
        await metaWritable.write(JSON.stringify(metadata));
        await metaWritable.close();

        return { stored: true, backend: 'opfs', metadata };
      } catch {
        if (nsDir) {
          await nsDir.removeEntry(tmpName).catch(() => {});
        }
        // Fall through to IndexedDB / Memory on OPFS error or quota failure
      }
    }

    if (!isWriteStillAuthorized()) {
      return { stored: false, abortedByAuthChange: true, backend: 'indexeddb' };
    }

    // 2. Fallback 1: IndexedDB
    const db = await this.openIdb();
    if (db) {
      try {
        const record: StoredIdbRecord = { id: fullId, namespace, bytes, metadata };
        const ok = await new Promise<boolean>((resolve) => {
          try {
            const tx = db.transaction(PDF_CACHE_IDB_STORE, 'readwrite');
            tx.objectStore(PDF_CACHE_IDB_STORE).put(record);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
            tx.onabort = () => resolve(false);
          } catch {
            resolve(false);
          }
        });
        db.close();
        if (ok) {
          if (!isWriteStillAuthorized()) {
            const db2 = await this.openIdb();
            if (db2) {
              await this.deleteIdbEntry(db2, fullId);
              db2.close();
            }
            return { stored: false, abortedByAuthChange: true, backend: 'indexeddb' };
          }
          return { stored: true, backend: 'indexeddb', metadata };
        }
      } catch {
        try {
          db.close();
        } catch {}
      }
    }

    if (!isWriteStillAuthorized()) {
      return { stored: false, abortedByAuthChange: true, backend: 'memory' };
    }

    // 3. Fallback 2: In-Memory
    this.memoryStore.set(fullId, { id: fullId, namespace, bytes, metadata });
    return { stored: true, backend: 'memory', metadata };
  }

  async delete(input: PdfCacheKeyInput): Promise<void> {
    const { namespace, safeKey } = buildDeterministicPdfCacheKey(input);
    const fullId = `${namespace}/${safeKey}`;
    this.memoryStore.delete(fullId);

    const opfsRoot = await this.getOpfsCacheRoot();
    if (opfsRoot) {
      try {
        const nsDir = await opfsRoot.getDirectoryHandle(namespace, { create: false });
        await this.deleteOpfsEntry(nsDir, safeKey);
      } catch {
        // Ignore missing dir
      }
    }

    const db = await this.openIdb();
    if (db) {
      await this.deleteIdbEntry(db, fullId);
      db.close();
    }
  }

  /**
   * Prunes expired entries, orphaned .tmp files, and corrupted metadata across active storage backends.
   */
  async cleanupExpired(targetNamespace?: string): Promise<number> {
    let removed = 0;
    const nowMs = this.now();

    // 1. Memory
    for (const [k, rec] of this.memoryStore.entries()) {
      if (targetNamespace && rec.namespace !== targetNamespace) continue;
      if (nowMs >= rec.metadata.expiresAt || !isValidPdfBytes(rec.bytes)) {
        this.memoryStore.delete(k);
        removed++;
      }
    }

    // 2. OPFS
    const opfsRoot = await this.getOpfsCacheRoot();
    if (opfsRoot) {
      try {
        const namespaces: string[] = [];
        if (targetNamespace) {
          namespaces.push(targetNamespace);
        } else {
          for await (const [name, handle] of opfsRoot.entries()) {
            if (handle.kind === 'directory') namespaces.push(name);
          }
        }

        for (const ns of namespaces) {
          try {
            const nsDir = await opfsRoot.getDirectoryHandle(ns, { create: false });
            const fileNames: string[] = [];
            for await (const [name, handle] of nsDir.entries()) {
              if (handle.kind === 'file') fileNames.push(name);
            }

            const metaSet = new Set(fileNames.filter((n) => n.endsWith('.meta.json')));

            for (const fname of fileNames) {
              if (fname.includes('.tmp.')) {
                await nsDir.removeEntry(fname).catch(() => {});
                removed++;
                continue;
              }
              if (fname.endsWith('.pdf')) {
                const base = fname.slice(0, -4);
                if (!metaSet.has(`${base}.meta.json`)) {
                  await nsDir.removeEntry(fname).catch(() => {});
                  removed++;
                }
                continue;
              }
              if (fname.endsWith('.meta.json')) {
                const base = fname.slice(0, -10);
                try {
                  const mh = await nsDir.getFileHandle(fname, { create: false });
                  const meta = JSON.parse(await (await mh.getFile()).text()) as PdfCacheMetadata;
                  if (typeof meta.expiresAt !== 'number' || nowMs >= meta.expiresAt) {
                    await this.deleteOpfsEntry(nsDir, base);
                    removed++;
                  }
                } catch {
                  await this.deleteOpfsEntry(nsDir, base);
                  removed++;
                }
              }
            }
          } catch {
            // Missing namespace dir
          }
        }
      } catch {
        // Ignore OPFS iteration errors
      }
    }

    // 3. IndexedDB
    const db = await this.openIdb();
    if (db) {
      try {
        const all = await new Promise<StoredIdbRecord[]>((resolve) => {
          const tx = db.transaction(PDF_CACHE_IDB_STORE, 'readonly');
          const req = tx.objectStore(PDF_CACHE_IDB_STORE).getAll();
          req.onsuccess = () => resolve((req.result as StoredIdbRecord[]) || []);
          req.onerror = () => resolve([]);
        });
        for (const rec of all) {
          if (targetNamespace && rec.namespace !== targetNamespace) continue;
          if (!rec.metadata || nowMs >= rec.metadata.expiresAt) {
            await this.deleteIdbEntry(db, rec.id);
            removed++;
          }
        }
      } catch {
        // Ignore
      } finally {
        try {
          db.close();
        } catch {}
      }
    }

    return removed;
  }

  private async clearNamespaceStorage(namespace: string): Promise<void> {
    const opfsRoot = await this.getOpfsCacheRoot();
    if (opfsRoot) {
      await opfsRoot.removeEntry(namespace, { recursive: true }).catch(() => {});
    }

    const db = await this.openIdb();
    if (db) {
      try {
        const all = await new Promise<StoredIdbRecord[]>((resolve) => {
          const tx = db.transaction(PDF_CACHE_IDB_STORE, 'readonly');
          const req = tx.objectStore(PDF_CACHE_IDB_STORE).getAll();
          req.onsuccess = () => resolve((req.result as StoredIdbRecord[]) || []);
          req.onerror = () => resolve([]);
        });
        for (const rec of all) {
          if (rec.namespace === namespace) {
            await this.deleteIdbEntry(db, rec.id);
          }
        }
      } catch {
        // Ignore
      } finally {
        try {
          db.close();
        } catch {}
      }
    }
  }

  private async deleteOpfsEntry(nsDir: OpfsDirectoryHandleLike, safeKey: string): Promise<void> {
    await nsDir.removeEntry(`${safeKey}.pdf`).catch(() => {});
    await nsDir.removeEntry(`${safeKey}.meta.json`).catch(() => {});
  }

  private async deleteIdbEntry(db: IDBDatabase, id: string): Promise<void> {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(PDF_CACHE_IDB_STORE, 'readwrite');
        tx.objectStore(PDF_CACHE_IDB_STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
}

export const pdfCache = new PdfCacheAdapter();
