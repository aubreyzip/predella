# Rename checklist: Memento → Predella

**Status:** done on 25 December 2026 (O-080, O-081), except the trademark check, a run on Android, and the GitHub repository and local folder, which the product owner renames. The tables below list where the old name was; line numbers match commit `ced5740`, before the rename.

**Chosen by the product owner:** the app is named **Predella**; the Google Play title is **"Predella: Life Organizer"** (24 of the 30 characters Google Play allows).

**Size:** 309 mentions on 277 lines in 70 files. No file or folder inside the repository has "memento" in its name.

## 1. Decisions

| # | Question | Decided |
|---|---|---|
| 1 | New app ID? It cannot change after the first Google Play upload. | `com.aubreyzip.predella` |
| 2 | New backup file extension? Users see it. | `.predella` |
| 3 | Rename the hidden encryption labels (section 6)? | Yes. Nothing is released, so no backup has to stay readable |
| 4 | Rename the GitHub repository and the local folder (section 11)? | The product owner does this |

**Still to do:** the trademark check for "Predella" (TÜRKPATENT, EUIPO, USPTO). The register could not be searched. Do it before the first upload.

## 2. What the new app ID does

Android treats `com.aubreyzip.predella` as a different app. It installs beside Memento, starts empty, and cannot see Memento's data. Because the encryption labels changed too, Predella cannot open backups made by Memento.

## 3. Names people see

| File | Lines | What to change |
|---|---|---|
| `app.json` | 3 | `name`, the name under the icon → `Predella` |
| `src/features/home/home-screen.tsx` | 70 | Home title |
| `src/features/settings/settings-screen.tsx` | 98 | Name in Settings |
| `src/features/startup/startup-screens.tsx` | 77 | Startup and recovery title |
| `src/features/introduction/introduction-screen.tsx` | 33 | First-run title |
| `src/localization/resources/en.ts` | 3, 342, 345, 349, 360, 377, 380, 382, 387, 390, 393, 397, 399, 400, 402, 403, 432, 434, 444, 460, 462, 468, 476, 478, 495, 501, 506, 515, 519, 534, 536, 540, 547, 557, 558, 584, 602 | English text, 40 mentions; line 3 is a comment |
| `src/localization/resources/tr.ts` | 350, 353, 357, 368, 385, 388, 390, 395, 398, 401, 405, 407, 408, 410, 411, 440, 442, 452, 468, 470, 476, 483, 485, 502, 508, 513, 522, 526, 541, 543, 547, 554, 564, 565, 591, 609 | Turkish text, 39 mentions; **suffixes change, see 3.1** |
| `src/domain/backup.ts` | 72, 81, 88 | Backup file name `Memento-…` and extension `.memento` → `Predella-…`, `.predella`; line 81 is the comment on it |
| `src/services/backup/expo-backup-files.ts` | 12, 19, 102 | Same extension, written out again in the picked-file name, the name check, and a comment |

### 3.1 Turkish suffixes

"Predella" ends in a different vowel, so a plain search and replace gives wrong Turkish.

| Now | Count | Becomes |
|---|---|---|
| Memento'nun | 6 | Predella'nın |
| Memento'yu | 7 | Predella'yı |
| Memento'ya | 1 | Predella'ya |
| Memento'da | 3 | Predella'da |
| Memento'daki | 1 | Predella'daki |
| Memento (no suffix) | 21 | Predella |

## 4. App identity

| File | Lines | What to change |
|---|---|---|
| `app.json` | 4, 8, 11 | `slug` → `predella`; link `scheme` → `predella`; Android `package` → `com.aubreyzip.predella` |
| `package.json` | 2 | Package name (internal) |
| `package-lock.json` | 2, 8 | Same name; regenerate with npm, do not hand-edit |
| `plugins/with-no-os-backup.js` | 9, 10 | Names of the generated Android rule files |

## 5. Names of stored data

Safe to rename **only together with the app ID**. With the old ID, the app would no longer find its own database and keys.

| File | Lines | What it is |
|---|---|---|
| `src/database/connection/expo-sql-database.ts` | 5 | Database file `memento.db` |
| `src/services/security/secure-store-key-store.ts` | 5 | Database key entry `memento.database-key.v1` |
| `src/services/security/media-key.ts` | 6 | Photo key entry `memento.media-key.v1` |

## 6. Encryption labels

| File | Lines | What it is |
|---|---|---|
| `src/features/backup/backup-format.ts` | 81 | `memento-backup-v1`, bound into every encrypted part of a backup |
| `src/features/photos/media-cipher.ts` | 64 | `memento-media-v1`, bound into every encrypted photo |
| `src/features/device-checks/media-checks.ts` | 18 | Text inside the fixed G8 test vector |

These carry the old name without spelling it out, so a search for "memento" misses them:

- `MMBK`, the first four bytes of a backup: `src/features/backup/backup-format.ts` 26 and 39, `docs/SDD.md` 328.
- `MMD1`, the first four bytes of a photo: `src/features/photos/media-cipher.ts` 8 and 37, `src/domain/attachments.ts` 38 (saved in the database), `docs/SDD.md` 307, and two tests.
- `BACKUP_FILE_VECTOR` in `src/features/device-checks/backup-checks.ts` 45: a real sample backup, marked "never regenerate it".

They are now `predella-backup-v1`, `predella-media-v1`, `PDBK`, and `PDM1`. Both fixed test samples were made again.

## 7. Device checks (developers only)

| File | Lines | What to change |
|---|---|---|
| `src/features/device-checks/device-check-env.ts` | 19, 20, 21, 46 | Check-only database and key names, and comments |
| `src/features/device-checks/run-device-checks.ts` | 28, 63 | Text marker searched for in the file, and a comment |
| `src/features/device-checks/device-checks-screen.tsx` | 15 | Log prefix `MEMENTO_DEVICE_CHECK`; also quoted in `docs/TEST_PLAN.md` |
| `src/features/device-checks/notification-checks.ts` | 35 | Test notification title |
| `src/features/device-checks/backup-checks.ts` | 43, 62 | Line 43 comment; line 62 test file name |

## 8. Comments and internal text

| File | Lines | What to change |
|---|---|---|
| `src/app/_layout.tsx` | 204 | Comment |
| `src/database/bootstrap/data-deletion.ts` | 4 | Comment |
| `src/design-system/tokens.ts` | 2 | Comment |
| `src/domain/backup.ts` | 52 | Comment |
| `src/domain/settings.ts` | 29 | Comment quoting the notification text |
| `src/features/backup/backup-format.ts` | 24, 61, 63 | Comments |
| `src/features/backup/ports.ts` | 24 | Comment |
| `src/features/introduction/introduction-screen.tsx` | 20 | Comment |
| `src/features/photos/media-cipher.ts` | 43 | Internal error text, never shown |
| `src/repositories/restore-repository.ts` | 11 | Comment |
| `src/services/data/device-data.ts` | 18 | Comment |
| `plugins/with-no-os-backup.js` | 1 | Comment |

## 9. Tests

| File | Lines | What it checks |
|---|---|---|
| `src/database/testing/fake-encrypted-storage.ts` | 53 | Database file name |
| `src/features/backup/testing/fake-backup.ts` | 69, 70 | Backup file names |
| `src/database/bootstrap/__tests__/open-encrypted-database.test.ts` | 75 | Database file name |
| `src/domain/__tests__/backup.test.ts` | 27, 29 | Backup file names |
| `src/features/backup/__tests__/backup-service.test.ts` | 20, 173 | Backup file names |
| `src/features/backup/__tests__/collection-transfer.test.ts` | 77 | Backup file name pattern |
| `src/features/backup/__tests__/restore-flow.test.tsx` | 77, 97, 109, 129, 139 | File names and screen text (Turkish suffix on 97 and 139) |
| `src/features/data-deletion/__tests__/delete-data-flow.test.tsx` | 61, 101 | Screen text (Turkish suffix on 101) |
| `src/features/device-checks/__tests__/notification-checks.test.ts` | 122 | Notification title |
| `src/features/device-checks/__tests__/run-device-checks.test.ts` | 35, 57, 142 | Check-only names |
| `src/features/home/__tests__/redesign-flow.test.tsx` | 61 | Home title |
| `src/features/reminders/__tests__/reminder-scheduler.test.ts` | 84, 304 | Notification title |
| `src/features/reminders/__tests__/reminders-flow.test.tsx` | 198, 212, 247 | Screen and notification text |
| `src/features/startup/__tests__/database-gate.test.tsx` | 35, 74 | File name and screen text |
| `src/repositories/__tests__/sqlite-settings-repository.test.ts` | 29 | Temporary folder name |
| `src/services/data/__tests__/device-data.test.ts` | 69, 70, 71, 72, 73, 78, 81, 97, 106, 112, 115, 119, 121 | Database, key, and backup file names |

## 10. Documents

| File | Lines | What to change |
|---|---|---|
| `CLAUDE.md` | 1, 51, 52, 75, 93, 97 | Title, product name (51), app ID rule (75), and other mentions |
| `README.md` | 1, 5, 11 | Title, description, app ID |
| `docs/DECISIONS.md` | 1, 9, 26, 27, 108, 109, 116, 125, 126, 146, 155, 156, 158, 176, 178, 179, 181, 183, 184 | **Not a search and replace.** Add new decisions; mark D-001, O-001, and O-002 Superseded (lines 26, 108, 109). Title and introduction change; other rows are history |
| `docs/ROADMAP.md` | 1, 46, 55, 108 | Title and the app ID |
| `docs/PRD.md` | 1, 7, 12, 16, 22, 30, 135, 218, 245, 253, 254 | Title, product name, and text |
| `docs/SRS.md` | 1, 9, 19, 27, 40, 162, 205, 206 | Title and text |
| `docs/SDD.md` | 1, 9, 113, 256, 307, 325, 333, 442, 446 | Title and text; 113 is the folder name; **307 and 333 describe the encryption labels**, 325 the file extension |
| `docs/DATABASE_DESIGN.md` | 1 | Title |
| `docs/USE_CASES.md` | 1, 10, 49, 67, 244, 281 | Title and text |
| `docs/TEST_PLAN.md` | 1, 9, 132, 134 | Title and text; 132 has the log prefix |
| `docs/RELEASE_CHECKLIST.md` | 1, 18, 39, 41, 66 | Title, app ID (18), and text |
| `docs/diagrams/README.md` | 1 | Title |
| `docs/diagrams/startup-key-recovery.mmd` | 14 | Label |
| `docs/diagrams/system-context.mmd` | 3 | Label |
| `docs/diagrams/use-case-overview.mmd` | 9 | Label |

### Leave as they are

| File | Lines | Why it stays |
|---|---|---|
| `docs/DOCUMENTATION_REVIEW.md` | 1, 38, 267, 388, 392, 407 | Frozen record (CLAUDE.md) |
| `docs/PHASE_0_REPORT.md` | 141, 186, 190, 194, 221, 240, 255 | Frozen record of what was tested under the old ID |
| `experiments/phase-0/README.md` | 3, 12 | Finished Phase 0 experiment |
| `experiments/phase-0/native-probe/App.tsx` | 1, 214, 216, 218 | Finished Phase 0 experiment |
| `experiments/phase-0/native-probe/app.json` | 3, 4, 11, 21, 41 | Finished Phase 0 experiment |
| `experiments/phase-0/native-probe/plugins/withNoOsBackup.js` | 30, 31, 37, 38 | Finished Phase 0 experiment |
| `experiments/phase-0/node-harness/package-lock.json` | 2, 8 | Finished Phase 0 experiment |
| `experiments/phase-0/node-harness/package.json` | 2 | Finished Phase 0 experiment |
| `experiments/phase-0/node-harness/verify-device-vectors.mjs` | 17, 19 | Finished Phase 0 experiment |

## 11. Outside the files

- GitHub repository `aubreyzip/memento`. GitHub redirects the old address after a rename; update the local remote anyway.
- Local folder `pj/memento`. Renaming it also disconnects Claude's saved project memory, which is tied to the folder path.
- Google Play: `RELEASE_CHECKLIST.md` shows no developer account and no upload yet, so there is nothing to rename there.
- Images: the icon is the tulip painting. Look over the splash and notification images once during the rename; a text search cannot read them.
- The tagline "Remember the little things." does not contain the name and stays.

## 12. Order of work

1. Record the decisions in `DECISIONS.md`, then update `CLAUDE.md` and `ROADMAP.md`.
2. Change sections 3, 4, and 5 together with their tests (section 9), then sections 7 and 8.
3. Run typecheck, lint, format check, and all tests.
4. Search for "memento" again. Only the "leave as they are" files, decision history, and this checklist may remain.
5. Update the other documents at the Phase 5 exit (G-004).
6. Build once on Android: check the name under the icon, a new backup, and restoring it.
