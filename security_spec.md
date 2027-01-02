# Security Specification — Grand Sea Cloud Saves

## Data Invariants
1. Each `/playerSaves/{userId}` document can only be read, created, updated, or deleted by the authenticated user whose `request.auth.uid == userId` and `ownerId == request.auth.uid`.
2. Collection `list` queries on `/playerSaves` are strictly forbidden so no player can enumerate other players' saves or display names.
3. No plaintext passwords or email addresses are ever written to Firestore documents (`PlayerSaveDoc` stores only `ownerId`, `displayName`, `usernameKey`, `save`, `createdAt`, `updatedAt`).
4. `ownerId`, `usernameKey`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal server `request.time`.
5. Every string has bounded `.size()`, every ID matches `^[a-zA-Z0-9_\-]+$`, every array is bounded (`<= 40`) with element type guards, and shadow/ghost keys are rejected via `hasAll` + `hasOnly` and `affectedKeys().hasOnly`.

## Dirty Dozen Adversarial Payloads (all must return `PERMISSION_DENIED`)
1. **Unauthenticated read/write** to `/playerSaves/uidA`.
2. **Cross-user read** (`uidB` reading `/playerSaves/uidA`).
3. **Cross-user write** (`uidB` updating `/playerSaves/uidA`).
4. **Collection list scrape** (`getDocs(collection(db, 'playerSaves'))`).
5. **Identity spoofing on create** (`uidA` writing `ownerId: 'uidB'`).
6. **Shadow/ghost field on create** (adding `isAdmin: true` or `role: 'admin'`).
7. **Shadow/ghost field on update** (adding `passwordHash` or `email`).
8. **Immutable field tampering** (changing `ownerId`, `usernameKey`, or `createdAt` on update).
9. **Client timestamp forgery** (`createdAt: new Date(0)` or `updatedAt: new Date(0)`).
10. **Path ID poisoning** (writing to `/playerSaves/` with a 200-char ID or invalid characters).
11. **Value poisoning** (`displayName` > 32 chars, negative `level`, `level` > 1000, or string inside `stats.melee`).
12. **Unbounded array flooding** (`storedFruits` containing > 40 elements or non-string element 0).
