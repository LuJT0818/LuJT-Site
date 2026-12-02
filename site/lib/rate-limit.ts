const buckets = new Map<string, { count: number; resetAt: number }>();

/**
 * 极简内存限流。单实例部署够用；重启即清空，这是可接受的取舍。
 * 若要上多实例，换成 Redis。
 */
export function allowAttempt(key: string, limit = 6, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

export function clearAttempts(key: string): void {
  buckets.delete(key);
}
