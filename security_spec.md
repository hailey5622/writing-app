# Security Specification — FIVE ALIVE

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read or written by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`), or read (never written) by the verified Teacher account (`sop6584@gmail.com`).
2. A `DiaryEntry` document at `/diaryEntries/{entryId}` must have `uid == request.auth.uid` on creation, valid IDs (`^[a-zA-Z0-9_\-]+$`, max 128 chars), strict server timestamps (`request.time`), and bounded string/array sizes.
3. Students can only `get` and `list` their own `DiaryEntry` documents (`resource.data.uid == request.auth.uid`).
4. Only the verified Teacher account (`request.auth.token.email == 'sop6584@gmail.com' && request.auth.token.email_verified == true`) can `get` or `list` all students' `DiaryEntry` documents, and Teacher access is strictly **read-only** (no create/update/delete on student entries).
5. `DiaryEntry` documents cannot be deleted by any client (`allow delete: if false;`), and updates are strictly limited to the owner's `studentReflection` and `updatedAt` fields.
6. No unverified accounts (`email_verified == false`) or unauthenticated requests may read or write any document.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /diaryEntries/entry1` with `auth == null`.
2. **Unverified Email Spoof**: `LIST /diaryEntries` with `email: 'sop6584@gmail.com'`, `email_verified: false`.
3. **Cross-User Read**: Student B (`uid: 'studentB'`) tries `GET /diaryEntries/entryA` where `uid == 'studentA'`.
4. **Blanket List Query by Student**: Student A runs `LIST /diaryEntries` without filtering to `uid == 'studentA'`.
5. **Identity Spoofing on Create**: Student A creates `/diaryEntries/entry1` with `uid: 'studentB'`.
6. **Shadow / Ghost Field Injection**: Student A creates `/diaryEntries/entry1` with an extra field `isTeacher: true`.
7. **ID Poisoning**: Student A creates `/diaryEntries/invalid..slash..id` or a 1,500-char ID.
8. **Resource Exhaustion (1MB String)**: Student A creates `/diaryEntries/entry1` with `firstDraft` length `> 4000`.
9. **Timestamp Forgery**: Student A creates `/diaryEntries/entry1` with a backdated client `createdAt` (`!= request.time`).
10. **Immortal Field Mutation**: Student A updates `/diaryEntries/entry1` trying to alter `firstDraft`, `finalText`, or `uid`.
11. **Teacher Write Attempt**: Teacher (`sop6584@gmail.com`) attempts `UPDATE` or `DELETE` on Student A's `/diaryEntries/entry1`.
12. **Out-of-Range Level Escalation**: Student A updates `/users/studentA` setting `currentLevel: 99`.
