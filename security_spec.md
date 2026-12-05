# REGISTRO CERO — Security Specification

## 1. Data Invariants
1. Every document lives strictly under `/users/{userId}/...` where `{userId}` matches `request.auth.uid`.
2. PII (`email`, `displayName`) is stored only in `/users/{userId}/private/profile`, readable and writable exclusively by the owning `userId`.
3. `ownerId` / `uid` is immutable after creation (`incoming().ownerId == existing().ownerId`).
4. `createdAt` is immutable after creation and validated against `request.time`; `updatedAt` must equal `request.time`.
5. All string and list fields have explicit upper size bounds; `tags` is strictly bounded to `<= 5` string items.
6. All document ID path variables (`userId`, `entryId`, `projectId`) are validated with `isValidId()`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated read on `/users/{uid}/private/profile` -> `PERMISSION_DENIED`.
2. Cross-user read on `/users/{otherUid}/entries/{entryId}` -> `PERMISSION_DENIED`.
3. Cross-user list on `/users/{otherUid}/entries` -> `PERMISSION_DENIED`.
4. Shadow field injection (`{ isAdmin: true }`) on profile create -> `PERMISSION_DENIED`.
5. Identity spoofing (`ownerId: otherUid`) on entry create -> `PERMISSION_DENIED`.
6. Client-forged `createdAt` timestamp != `request.time` -> `PERMISSION_DENIED`.
7. Oversized `excerpt` (> 2000 chars) -> `PERMISSION_DENIED`.
8. Unbounded `tags` array (> 5 elements) -> `PERMISSION_DENIED`.
9. Non-string first element in `tags` (`[123]`) -> `PERMISSION_DENIED`.
10. Invalid path variable ID (`../admin` or > 128 chars) -> `PERMISSION_DENIED`.
11. Mutating immutable `ownerId` or `createdAt` during update -> `PERMISSION_DENIED`.
12. Terminal state mutation on a `COMPLETADO` project -> `PERMISSION_DENIED`.
