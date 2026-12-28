import { BACKUP_KDF } from '@/domain/backup';
import { deriveBackupKey } from '@/features/backup/backup-key';
import { decodeJson, encodeJson, openBackup, writeBackup } from '@/features/backup/backup-format';
import type { BackupCrypto, BackupFiles, BackupSource } from '@/features/backup/ports';
import { bytesToHex } from '@/features/photos/media-cipher';

/**
 * Gate G10 (PHASE_0_REPORT §7, O-007): the device's Argon2id, alone and as backups use it.
 * The passphrase is synthetic.
 */

const fill = (length: number, value: number) => new Uint8Array(length).fill(value);

/** The Argon2id test vector of RFC 9106 §5.3. */
export const RFC_9106_VECTOR = {
  input: {
    password: fill(32, 1),
    salt: fill(16, 2),
    secret: fill(8, 3),
    associatedData: fill(12, 4),
    memoryKiB: 32,
    passes: 3,
    parallelism: 4,
    tagBytes: 32,
  },
  expected: '0d640df58d78766c08c037a34a8b53c9d01ef0452d75b65eb52520e96b01e659',
};

/**
 * A backup key with fixed settings, so that raising `BACKUP_KDF` does not change it. The value
 * was computed with Node (OpenSSL) and with hash-wasm, which agree. The Turkish letters show that
 * the device encodes and normalizes text the same way.
 */
export const BACKUP_KEY_VECTOR = {
  passphrase: 'Gizli geçiş cümlesi 1',
  salt: Uint8Array.from({ length: 16 }, (_, i) => i),
  kdf: { algorithm: 'argon2id', memoryKiB: 64 * 1024, passes: 3, parallelism: 4 },
  expected: '49c6ccf04aa1b41d1592bab3dce8996140ac1b96694600aa23662bc70372e99f',
} as const;

/**
 * A complete format version 1 backup made with Node (OpenSSL), base64. It must stay readable by
 * every later Predella: never regenerate it. (It was made again once, before any release, when
 * the app was renamed: O-081.) Its password is `BACKUP_KEY_VECTOR.passphrase`.
 */
export const BACKUP_FILE_VECTOR = {
  file:
    'UERCSwAAAIh7ImZvcm1hdFZlcnNpb24iOjEsImtkZiI6eyJhbGdvcml0aG0iOiJhcmdvbjJpZCIsIm1lbW9yeUtp' +
    'QiI6MTAyNCwicGFzc2VzIjoxLCJwYXJhbGxlbGlzbSI6MX0sInNhbHQiOiJkZmIwMWZhNWViNjBmZWJlZjM2OTdh' +
    'NDc0M2NlNWE0NiJ9/cpIXIdhdlRBM8S7zkmi7ZHUvX7oYfey6d04/ln7/jW8ziGkADpwaGIJjNmSfXlIETqq6T7z' +
    'L0pU6u7tw4Yc2TMiuEZi+X4v05UL4kDBZ0HaDs5ccHSYeEpCcUZmqS1BPWNAuy3letJ1rgsFNb3MVTkgubUr5qYk' +
    'zgvrrOAb8Y6e/TtU2xeTwepQuE41vL8TCT6Bi3ZLnL9i7WUbF+rkMKZJiCQtrl/1MuwiSqcfF0LCMRMj6nld0jWf' +
    'YNZDhq+UzF0Y94m/KjmQv49NZYJsgzbAtZG3mgBCG3aOJa1Dwc8+ymw8jZS9LHOZ6yvqQzQxaH/d7ryt7Ud1ZhDh' +
    'tv6MqAIDqIVOTyrX7avxm1Q95eu/Wg0mImYGJ2D7UJE2dBKmEtq1a6rdwQxiZvfCK1Dyfu+0xMkY2uU/0S+7ihp9' +
    'jNAnbnTXpJHtjUprHlSUVsPGM/n379gBzYeNGPTsQCsTSTJQkWuPkUkncNjio/h5zMmwLf15kk94AJsOEGN24TcV' +
    'ckhOh+5kho4+VeObG/zbYoUsUAnV3j5L8H4RZlsoXlPdgJewzhtbhSxhqlRSgR7vJCDEuIkYPqH7pnpBR33spLba' +
    'HHKxUbZVS3WNhChbshBTzYVwY2A36ouTa01cf0avbBy5R+Ymj46x0Dy6TbtR7BGZnSkZWakVxzGpCjay6MtXCyBC' +
    'aB6vjAt7jXzgxH3HvBWR2+rWm8pk0E6rgtM/t6RmYOjFtg+8896LZmbgjoqzHtRPFMzCrpAAAAHT',
  photo: { path: 'media/00000000-0000-4000-8000-0000000000b1.bin', content: 'synthetic photo' },
  entries: { path: 'records/entries.json', content: [{ title: 'Şule için lamba' }] },
};

const CHECK_BACKUP_NAME = 'device-check.predella';
/** Larger than a stored photo, so the file is written and read in more than one step. */
const CHECK_MEMBER_BYTES = 3 * 1024 * 1024;

/** Longer than this for one key would make a backup feel broken. */
export const G10_MAX_MS = 5_000;

type Check = (id: string, gate: string, task: () => Promise<string | void>) => Promise<boolean>;

function expectThat(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function rejects(task: () => Promise<unknown>): Promise<boolean> {
  try {
    await task();
    return false;
  } catch {
    return true;
  }
}

const bytesSource = (bytes: Uint8Array): BackupSource => ({
  size: bytes.length,
  read: async (offset, length) => bytes.slice(offset, offset + length),
});

export async function runBackupChecks(
  check: Check,
  crypto: BackupCrypto,
  files: BackupFiles,
): Promise<void> {
  const { argon2id } = crypto;
  await check('backup-argon2id-rfc9106', 'G10', async () => {
    const tag = bytesToHex(await argon2id(RFC_9106_VECTOR.input));
    expectThat(tag === RFC_9106_VECTOR.expected, `differs from RFC 9106: ${tag}`);
    return 'matches the RFC 9106 §5.3 vector';
  });

  await check('backup-key-vector', 'G10', async () => {
    const { passphrase, salt, kdf, expected } = BACKUP_KEY_VECTOR;
    for (const form of ['NFC', 'NFD'] as const) {
      const key = await deriveBackupKey(argon2id, passphrase.normalize(form), salt, kdf);
      expectThat(bytesToHex(key) === expected, `differs from Node for the ${form} passphrase`);
    }
    return 'matches Node and hash-wasm; both Unicode forms give the same key';
  });

  await check('backup-key-timing', 'G10', async () => {
    const started = Date.now();
    await deriveBackupKey(argon2id, 'synthetic timing passphrase', fill(16, 7), BACKUP_KDF);
    const ms = Date.now() - started;
    const text = `${BACKUP_KDF.memoryKiB / 1024} MiB, ${BACKUP_KDF.passes} passes: ${ms} ms`;
    expectThat(ms <= G10_MAX_MS, `too slow: ${text}`);
    return text;
  });

  await check('backup-file-vector', 'G10', async () => {
    const { file, photo, entries } = BACKUP_FILE_VECTOR;
    const bytes = Uint8Array.from(atob(file), (ch) => ch.charCodeAt(0));
    const backup = await openBackup(crypto, bytesSource(bytes), BACKUP_KEY_VECTOR.passphrase);
    const content = String.fromCharCode(...(await backup.read(photo.path)));
    expectThat(content === photo.content, 'photo content differs');
    const rows = JSON.stringify(decodeJson(await backup.read(entries.path)));
    expectThat(rows === JSON.stringify(entries.content), 'records differ');
    return 'a backup made with Node opens here';
  });

  await check('backup-file-round-trip', 'G10', async () => {
    const passphrase = 'synthetic check passphrase';
    const path = 'records/check.json';
    const text = 'ş'.repeat(CHECK_MEMBER_BYTES / 2);
    const started = Date.now();
    try {
      const sink = files.create(CHECK_BACKUP_NAME);
      try {
        const writer = await writeBackup(crypto, sink, passphrase);
        await writer.add(path, encodeJson(text));
        await writer.finish({
          scope: 'full',
          appVersion: 'check',
          schemaVersion: 0,
          createdAt: new Date(started).toISOString(),
          counts: {},
        });
      } finally {
        sink.close();
      }
      const source = files.open(CHECK_BACKUP_NAME);
      try {
        const backup = await openBackup(crypto, source, passphrase);
        expectThat(decodeJson(await backup.read(path)) === text, 'content differs');
        expectThat(
          await rejects(() => openBackup(crypto, source, `${passphrase}!`)),
          'wrong password accepted',
        );
        return `${source.size} bytes written, read back, and refused to a wrong password in ${Date.now() - started} ms`;
      } finally {
        source.close();
      }
    } finally {
      await files.purge();
    }
  });
}
