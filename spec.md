# Malda Store

## Current State
Admin page exists and works, but the Admin nav link only shows when `isAdmin` returns true. The `isAdmin` check calls `isCallerAdmin()` on the backend, which uses role-based access control. On first deployment, no Internet Identity user has been granted admin role, so `isAdmin` returns false and the Admin link never appears.

## Requested Changes (Diff)

### Add
- `claimAdminIfFirst` backend function: allows the caller to claim admin role only if there are currently no admins (first-time setup)
- `hasAnyAdmin` backend query: returns true if any admin exists
- "Claim Admin" UI in AdminPage for logged-in users who are not yet admin and no admin exists

### Modify
- Header: show Admin nav link for all logged-in users (not just when isAdmin is true), since the page itself handles access control
- AdminPage: when user is logged in but not admin, show either "Claim Admin" button (if no admin) or "Access Denied" (if admin exists)

### Remove
Nothing removed

## Implementation Plan
1. Add `claimAdminIfFirst` and `hasAnyAdmin` to backend main.mo
2. Regenerate backend bindings (handled automatically)
3. Update Header to always show Admin link when logged in
4. Update AdminPage to show Claim Admin flow for non-admin logged-in users
