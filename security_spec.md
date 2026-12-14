# GlobalBeat Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Owner Isolation**: Every user profile (`/users/{userId}`) and library state (`/users/{userId}/library/{docId}`) is readable, creatable, updatable, and deletable ONLY by the authenticated owner whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. **Zero Directory Enumeration**: Collection-level `list` queries on `/users` and `/users/{userId}/library` are disabled (or strictly owner-scoped with `resource.data.ownerId == request.auth.uid`) so attackers cannot scrape listener accounts.
3. **Immutable Ownership & Timestamps**: `uid` / `ownerId` and `createdAt` are locked on create (`request.time`) and immutable across updates. All `updatedAt` fields must equal `request.time`.
4. **Strict Payload Boundaries**: No shadow fields (`keys().hasOnly(...)`), bounded array sizes (`likedTracks <= 150`, `playlists <= 40`, `listeningHistory <= 200`, `favoriteGenres <= 20`, `favoriteCreators <= 30`, `followedArtistIds <= 80`), and bounded string lengths.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated read** on `/users/u1` (`request.auth == null`).
2. **Cross-user profile read** on `/users/u2` when `request.auth.uid == 'u1'`.
3. **Unverified email write** creating `/users/u1` with `email_verified: false`.
4. **UID spoofing on create** setting `uid: 'u2'` in `/users/u1`.
5. **Shadow field injection** adding `isAdmin: true` or `isVerified: true` to `/users/u1`.
6. **Oversized path ID** using a 300-character ID in `/users/{userId}`.
7. **Mutating immutable `createdAt`** during `/users/u1` update.
8. **Mutating immutable `uid`** during `/users/u1` update.
9. **Fake client timestamp** setting `updatedAt` in the past or future instead of `request.time`.
10. **Oversized string / Denial of Wallet** sending 2,000-character `bio` or `avatarUrl`.
11. **Unbounded array abuse** sending `likedTracks` with 500 items on `/users/u1/library/state`.
12. **Blanket collection list scraping** running `list` on `/users` as an authenticated third party.
