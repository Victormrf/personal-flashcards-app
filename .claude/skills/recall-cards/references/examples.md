# Example output

Topic: **Caching with Redis (cache-aside)**. Assessment: **Hot**, since almost every
backend or system-design interview asks about caching. The user answered
**2. Some multiple-choice cards**.

This is a shortened sample (8 cards) to show the shape of each card type. A real hot
topic gets 15–20 cards.

```text
# Caching with Redis (cache-aside) — 8 cards — mid
# 1. Concept
What is the cache-aside pattern?;The application reads from the cache first. On a miss it loads from the database, writes the result to the cache and returns it. Writes go to the database and invalidate (or update) the cache entry.<br>Trade-off: simple and resilient, but the first read after a miss or invalidation is slow, and data can be briefly stale.
Why set a TTL on cached entries even when you invalidate on writes?;It caps how long stale data can live if an invalidation is missed (a crash between the DB write and the cache delete, a bug, a write from another service). It also lets cold keys expire, so memory isn't wasted.
Which strategy writes to the cache and the database in the same request path? | A) Cache-aside | B) Write-through | C) Write-behind | D) Read-through;B) Write-through<br>Why: every write updates the cache and the DB synchronously, so the cache is always warm for that key.<br>Not A: cache-aside only fills on reads. Not C: write-behind writes the DB asynchronously, later. Not D: read-through is about how reads load data.
# 2. Real-world scenarios
A product page gets 50k reads/s but the price changes a few times a day. Where would you cache and how would you keep it fresh?;Cache the product in Redis with cache-aside and a TTL of minutes. Invalidate the key when the price is updated.<br>Why: the read/write ratio is huge, so almost every read is a hit.<br>Caveat: under load, invalidating a hot key can send thousands of requests to the DB at once (cache stampede). Protect it with a lock or request coalescing.
After a deploy, Redis is flushed and the database CPU hits 100%. What happened and what is the fix? | A) Cache stampede on cold keys | B) Redis memory fragmentation | C) Too many TTLs expiring at once only | D) Database connection leak;A) Cache stampede on cold keys<br>Why: with an empty cache, every request misses and goes to the DB at the same time.<br>Fix: warm the cache before routing traffic, coalesce requests per key, and add jitter to TTLs.<br>Not C: synchronized expiry causes the same symptom, but a flush is the trigger here.
# 3. Challenges
Challenge: a user's dashboard lists their cards due for review (cached per user for 5 min). After reviewing a card, it still shows as due. Design the fix.;1. On review, delete the key due_cards:{userID} in the service layer (not in the handler), after the DB write succeeds.<br>2. Optional: update the cached list in place (remove the reviewed card) to avoid the next miss.<br>3. Keep the TTL as a safety net.<br>Trade-off: delete is simpler and always correct, while update-in-place saves a query but risks bugs.<br>Common mistake: invalidating before the DB write, so a concurrent read re-caches the old data.
Challenge: your API caches GET /users/{id} responses. Product now wants per-user privacy settings that change what other users can see. How do you adapt the cache?;1. Don't cache the final response per viewer, because the number of keys explodes.<br>2. Cache the raw user data (user:{id}) and apply the privacy rules after reading from the cache.<br>3. Invalidate user:{id} when the profile or the privacy settings change.<br>Trade-off: a bit more CPU per request in exchange for a small, shared cache.<br>Common mistake: keying on the target user only and serving one viewer's view to another, which leaks private data.
Challenge: Redis goes down. Requests now take 3 s because every call waits for the Redis timeout before falling back to the DB. How do you make the system degrade gracefully?;1. Short Redis timeouts (e.g. 50–100 ms) and treat errors as a cache miss.<br>2. A circuit breaker: after N failures, skip Redis for a cooldown period.<br>3. Protect the DB from the extra load with rate limiting or a connection-pool cap.<br>4. Alert on the cache hit ratio and Redis errors.<br>Trade-off: when the cache is down you serve slower but correct data, instead of failing.<br>Common mistake: letting a cache outage become a full outage.
```

## Why these cards follow the rules

- No front contains `;`. Option separators are ` | ` followed by `A)` to `D)`.
- Multi-line backs use `<br>`. Each card is one physical line.
- Multiple choice is used for 1 of 3 concept cards and 1 of 2 scenario cards. The
  challenges stay open-ended (option 2).
- The correct letters vary (B, A).
- Challenge backs give steps, one trade-off and one common mistake.
