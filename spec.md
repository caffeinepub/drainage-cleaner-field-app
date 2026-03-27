# DrainClear

## Current State
Admin dashboard requires Internet Identity sign-in, which the user cannot get working. The flow is: tap Admin → Internet Identity popup → sign in → Claim Admin Access → dashboard.

## Requested Changes (Diff)

### Add
- Simple PIN-based admin login screen replacing Internet Identity
- First-time PIN setup: user enters a 4-digit PIN, confirms it, and it is saved to localStorage
- Subsequent logins: user enters their PIN to access the dashboard

### Modify
- AdminDashboardPage: remove all Internet Identity / `useInternetIdentity` logic; replace with local PIN authentication
- Remove `isCallerAdmin` / `claimFirstAdmin` backend calls from admin flow (no longer needed for login)
- Keep all dashboard features: submissions table, invite links, CSV download, notifications

### Remove
- Internet Identity sign-in button and related loading states from admin flow
- `claimFirstAdmin` call from admin flow

## Implementation Plan
1. Rewrite AdminDashboardPage to use PIN auth stored in localStorage
2. First visit: show "Set PIN" form (enter + confirm 4-digit PIN)
3. Subsequent visits: show "Enter PIN" form
4. On correct PIN: show dashboard (skip backend admin check — use anonymous actor for getAllReports or remove that gate)
5. Remove useInternetIdentity import from AdminDashboardPage
