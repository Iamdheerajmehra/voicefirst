import { promises as fs } from "fs";
import path from "path";
import { DEMO_SEED_FEEDBACK } from "./seedData";
import { SavedFeedback } from "./types";

function getDataFilePath(): string {
  const dataDir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.join(process.cwd(), "data");
  return path.join(dataDir, "feedback.json");
}

let writeQueue: Promise<void> = Promise.resolve();

async function ensureStoreInitialized(): Promise<string> {
  const filePath = getDataFilePath();
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });

  try {
    await fs.access(filePath);
  } catch {
    await atomicWriteJson(filePath, DEMO_SEED_FEEDBACK);
  }

  return filePath;
}

async function atomicWriteJson(filePath: string, data: SavedFeedback[]): Promise<void> {
  const tempPath = `${filePath}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tempPath, filePath);
}

async function readStore(): Promise<SavedFeedback[]> {
  const filePath = await ensureStoreInitialized();
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as SavedFeedback[];
    }
    return [];
  } catch {
    return [];
  }
}

export async function getAllFeedback(): Promise<SavedFeedback[]> {
  const items = await readStore();
  return items.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function saveFeedback(entry: SavedFeedback): Promise<SavedFeedback> {
  let saved = entry;
  writeQueue = writeQueue.then(async () => {
    const filePath = await ensureStoreInitialized();
    const existing = await readStore();
    const updated = [entry, ...existing];
    await atomicWriteJson(filePath, updated);
    saved = entry;
  });
  await writeQueue;
  return saved;
}

export async function clearDemoSeedFeedback(): Promise<SavedFeedback[]> {
  let remaining: SavedFeedback[] = [];
  writeQueue = writeQueue.then(async () => {
    const filePath = await ensureStoreInitialized();
    const existing = await readStore();
    remaining = existing.filter((item) => !item.isDemoSeed);
    await atomicWriteJson(filePath, remaining);
  });
  await writeQueue;
  return remaining;
}

export async function restoreDemoSeedFeedback(): Promise<SavedFeedback[]> {
  let result: SavedFeedback[] = [];
  writeQueue = writeQueue.then(async () => {
    const filePath = await ensureStoreInitialized();
    const existing = await readStore();
    const liveOnly = existing.filter((item) => !item.isDemoSeed);
    result = [...liveOnly, ...DEMO_SEED_FEEDBACK].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    await atomicWriteJson(filePath, result);
  });
  await writeQueue;
  return result;
}
