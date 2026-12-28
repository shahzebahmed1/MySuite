# MySuite | Concerns to Be Addressed Before Launching

**28 December 2026 · Phase B update**

Self-managed properties now have one appointed board member who serves as manager in the local demo. The appointment, handoff and local recovery flows have been tested. Renter accounts remain deferred. The checklist separates current behavior from decisions required before real community use.

## 1. Renters, owners and occupancy changes

- [ ] **Decide who gets an account.** Can an owner who lives elsewhere and a renter occupying the same suite both sign in? Who can invite them, verify their relationship to the unit and end their access?
- [ ] **Separate people from occupancy.** A unit currently has a single occupancy label. Define membership start and end dates for owners, co-owners, renters and household members. Keep the existing one-account-per-person approach. A suite number alone cannot identify a person.
- [ ] **Assign responsibility for charges.** Decide who receives condo assessments, booking fees, deposits, statements and refunds. Specify who may see each charge and who may pay it. Avoid copying a previous occupant’s payment history.
- [ ] **Define record sharing.** Decide which requests, photos, notices, bookings, packages and absence details are personal and which may be shared with another authorized occupant. Decide whether a resident’s entry preference applies to anyone else. Keep historical desk records available under the approved staff policy.
- [ ] **Complete document audiences.** The approved tenant-only audience is deferred. Define eligibility for it, owner-only documents and community notices when both owners and tenants have accounts. Review old notifications, saved downloads and access after a move.
- [ ] **Review existing databases.** Older demo seeds may label a resident as a tenant. Those memberships cannot sign in under the current rules. Verify each person’s status before changing data. Never automatically convert a tenant to an owner or reset a populated database to restore access.

**Acceptance check.** Use fictional accounts for a non-resident owner, a tenant, a replacement tenant and the same suite number at another property. Exercise each person’s pages, notifications, API responses and direct file links. End a tenancy during an active session. Check that the owner keeps their records, the former tenant loses access and the new tenant receives only the intended information.

## 2. Self-managed communities

- [x] **One board member serves as manager.** The person retains their personal account, suite, documents and board vote. Management tools and access to individual balances and private PDFs apply only at the appointing community. Standard board members keep existing board permissions.
- [x] **Transfer and continuity.** Property & People supports appointment and transfer. The previous manager loses the appointment at handoff. A manager cannot simply remove the only board manager without a professional manager in place. The demo records appointment history and notifies the affected members.
- [x] **Local provisioning and recovery.** The local operator tool can assign an initial manager or transfer the appointment if nobody can access the old account. It checks the property, current appointment and successor. It refuses to override an available professional manager. See [the setup guide](README.md).
- [ ] **Confirm production authority.** Decide how to verify the board’s instructions for a first appointment, contested handoff or lost account. The local demo operator command assumes a trusted person with database access. Define a verified recovery process and retain an appropriate audit trail before real use.
- [ ] **Review financial oversight and conflicts.** Confirm controls for viewing or issuing individual charges, spending approvals and decisions involving the acting manager’s own account. The demo only permits personal payment of the signed-in member’s charges. It has no binding approval rules.
- [ ] **Review legacy grants and offboarding.** Limited delegates can still create or deactivate other board accounts, with the appointed manager protected. Decide whether to keep those powers. Appointing a board manager leaves professional accounts in place. Define how to retire outgoing management company access, record handover and confirm removal from active sessions and devices.

**Verified locally.** Cedar Court started without a professional manager. Sam Patel transferred management to Nora Bell. Access checks covered private files, active sessions, owner records, operational tools, staff administration, reports, old and new appointments, and a second membership at another community.

## Related checks before real community use

- [ ] Replace the passwordless demo picker and simulated payments before using real resident or financial data.
- [ ] Agree on how long to keep operational records and who can audit access. Preserve the current ability of managers and concierge to trace historical absences and contacts. Identify the dates of historical contacts clearly so staff can distinguish them from current details.
- [ ] Review secure file storage, previously delivered notification titles and downloaded copies. Verify backup recovery, permission changes and private document access with realistic volumes of fictional data.

See [PROGRESS.md](PROGRESS.md) for the current implementation, technical limitations and verification history.
