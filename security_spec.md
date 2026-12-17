# REELCONNECT Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: Email addresses, phone numbers, and login activity live exclusively in `/user_private/{userId}` and are readable only by `userId` or a verified Super Admin.
2. **No Self-Assigned Admin Privileges**: `/profiles/{userId}` contains no `isAdmin` field; admin privilege is granted strictly via `/admins/{uid}` or the verified bootstrap admin emails (`email_verified == true`).
3. **Immutable Persona & Ownership**: `userId`, `role` (`editor` | `client`), and `createdAt` cannot be modified after creation.
4. **Server-Authoritative Timestamps**: Every `createdAt`, `updatedAt`, and `lastMessageAt` write must equal `request.time`.
5. **Suspended Account Lockout**: Users whose `accountStatus == 'suspended'` cannot edit their public profile, add portfolio samples, or send messages. Only admins may change `accountStatus`.
6. **Master Gate on Subcollections**: `/profiles/{userId}/samples/{sampleId}` validates parent `/profiles/{userId}` exists and has `role == 'editor'` on create; `/conversations/{conversationId}/messages/{messageId}` verifies `request.auth.uid in parent.participantIds`.
7. **Deterministic Thread Integrity**: `/conversations/{conversationId}` must have ID `participantIds[0] + '_' + participantIds[1]` with two distinct sorted existing profile UIDs.
8. **Strict Key & Size Bounds**: Every write validates `keys().hasAll` + `keys().hasOnly` on create, `affectedKeys().hasOnly` on update, bounded string lengths, and safe `https?://` URLs.

## 2. The Dirty Dozen Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Shadow Admin Injection**: Create `/profiles/u1` with extra field `isAdmin: true`.
2. **Invalid Persona**: Create `/profiles/u1` with `role: "superadmin"`.
3. **Spoofed Owner**: Authenticated as `u1`, create `/profiles/u2` with `userId: "u2"`.
4. **Fake Timestamp**: Create `/profiles/u1` with `createdAt: "2020-01-01T00:00:00Z"`.
5. **Self-Reactivation**: Suspended `u1` updates `/profiles/u1` setting `accountStatus: "active"`.
6. **Role Escalation Update**: `u1` updates `/profiles/u1` changing `role` from `"client"` to `"editor"`.
7. **Cross-User PII Read**: Non-admin `u1` calls `get` on `/user_private/u2` or `list` on `/user_private`.
8. **XSS URL Injection**: `u1` creates `/profiles/u1/samples/s1` with `url: "javascript:alert(1)"`.
9. **Client Posting Portfolio**: User with `role: "client"` creates `/profiles/u1/samples/s1`.
10. **Thread Eavesdropping**: `u3` calls `get` or `list` on `/conversations/u1_u2/messages`.
11. **Sender Spoofing**: `u1` creates message in `/conversations/u1_u2/messages/m1` with `senderId: "u2"`.
12. **Oversized Resource Poisoning**: `u1` sends a 10,000-char `body` or 300-char document ID.
