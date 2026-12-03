---
name: Email and donor verification
description: Keep email signup status separate from donor identity review and approval.
---

Email confirmation and donor verification are separate states. A testing-only email bypass may allow sign-in, but it must not create or approve a donor verification record. Create a donor review record only when the donor submits their details; donor listings and offers stay gated by an explicitly `VERIFIED` donor record.

**Why:** A blank pending verification row created during registration looked like a review had started and prevented the donor from submitting the information needed for review.

**How to apply:** Keep login checks in the user/email state; keep donor review in `verification_records`. For older blank pending rows created by registration, let the donor complete that same row rather than forcing account deletion or creating a duplicate.
