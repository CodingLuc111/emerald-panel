import Redis from "ioredis";

const url = process.env.REDIS_URL;

const globalForRedis = globalThis as unknown as {
  redis?: Redis;
  redisSub?: Redis;
};

export function redis() {
  if (!url) return null;
  if (!globalForRedis.redis) {
    globalForRedis.redis = new Redis(url, {
      maxRetriesPerRequest: 2,
      lazyConnect: false,
      enableOfflineQueue: false,
    });
    globalForRedis.redis.on("error", () => {});
  }
  return globalForRedis.redis;
}

export async function publishJson(channel: string, payload: unknown) {
  try {
    await redis()?.publish(channel, JSON.stringify(payload));
  } catch {
    // Redis is optional in local dev.
  }
}

export function redisStatus() {
  return Boolean(url);
}
