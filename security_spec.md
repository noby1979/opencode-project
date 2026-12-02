# Security Specification & Dirty Dozen Payloads — Calibra

## 1. Data Invariants
1. **Singleton Document Enforcement**: Only the document `/metrics/visitors` may be read (`get`), initialized (`create`), or incremented (`update`). All other document IDs in `/metrics/{metricId}` and all other collections are denied (`allow read, write: if false;`).
2. **No Collection Listing or Deletion**: `list` and `delete` operations on `/metrics/{metricId}` are unconditionally denied.
3. **Strict Schema & No Shadow Fields**: Documents at `/metrics/visitors` must contain exclusively the keys `['count', 'updatedAt']`, where `count` is a positive integer (`int >= 1`) and `updatedAt` is a server timestamp equal to `request.time`.
4. **Monotonic +1 Increment Invariant**:
   - On `create`: `count` must equal `1` and `updatedAt == request.time`.
   - On `update`: `count` must equal `resource.data.count + 1`, `affectedKeys()` must be a subset of `['count', 'updatedAt']`, and `updatedAt == request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
Every payload below MUST fail with `PERMISSION_DENIED`:
1. **Wrong Document ID**: `create` at `/metrics/custom_metric` with `{ count: 1, updatedAt: serverTimestamp() }`.
2. **ID Poisoning**: `create` at `/metrics/${'a'.repeat(200)}` with `{ count: 1, updatedAt: serverTimestamp() }`.
3. **Shadow Field Injection on Create**: `create` at `/metrics/visitors` with `{ count: 1, updatedAt: serverTimestamp(), adminNote: "pwned" }`.
4. **Shadow Field Injection on Update**: `update` at `/metrics/visitors` with `{ count: 2, updatedAt: serverTimestamp(), ghost: true }`.
5. **Initial Count Manipulation**: `create` at `/metrics/visitors` with `{ count: 999999, updatedAt: serverTimestamp() }`.
6. **Zero or Negative Count**: `create` at `/metrics/visitors` with `{ count: 0, updatedAt: serverTimestamp() }`.
7. **Arbitrary Jump on Update**: `update` at `/metrics/visitors` (when `count == 1`) with `{ count: 500, updatedAt: serverTimestamp() }`.
8. **Counter Decrement / Reset**: `update` at `/metrics/visitors` (when `count == 10`) with `{ count: 0, updatedAt: serverTimestamp() }`.
9. **Type Poisoning (Float/String)**: `update` at `/metrics/visitors` with `{ count: "2", updatedAt: serverTimestamp() }` or `{ count: 1.5, updatedAt: serverTimestamp() }`.
10. **Client-Forged Timestamp**: `update` at `/metrics/visitors` with `{ count: 2, updatedAt: Timestamp.fromMillis(1000) }`.
11. **Collection Enumeration (`list`)**: `getDocs(collection(db, 'metrics'))`.
12. **Document Deletion (`delete`)**: `deleteDoc(doc(db, 'metrics', 'visitors'))`.
