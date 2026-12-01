# Comprehensive Read-Only Repository Audit Report

**Target Workspace:** `/app/applet` (`MarkIt — APS Attendance & Roster Portal`)  
**Audit Mode:** Strictly Read-Only Static Analysis (No code execution, no existing file modifications, no commits/pushes)  
**Audit Date:** 2026-12-01  

---

## 1. Executive Summary

This workspace contains a **multi-platform institutional attendance, leave management, and campus roster system** branded primarily as **MarkIt — Campus Attendance Portal** (`MK-01`), alongside residual institutional branding for **Army Public School & College System (`APS-5421`)** and an **"LMS Attendance"** graphic emblem. The repository spans three client targets backed by a Node.js/Express + WebSocket server and optional Google Firebase (Firestore, Auth, Hosting, FCM) synchronization:

1. **Web Application & Backend (`src/`, `server.ts`, `server/store.ts`, `public/sw.js`):** A Vite-bundled TypeScript single-page application (built without a UI framework runtime via custom DOM string-template rendering) paired with an Express REST API, WebSocket live sync (`ws`), Service Worker notification polling, and a file-backed JSON datastore (`data/markit-store.json`).
2. **Native Android App (`mobile-android-kotlin/`):** A Jetpack Compose / Material 3 Android application (`com.markit.campus`) with REST + WebSocket sync, offline Firestore caching, WorkManager background polling, and Firebase Cloud Messaging scaffolding.
3. **Desktop Wrapper (`desktop-app/`):** An Electron wrapper loading the deployed Cloud Run URL (or `127.0.0.1:3000` local server) with an offline fallback/server-switcher view (`desktop-app/offline.html`).

### Overall Verdict
- **Code Originality:** Appears **originally authored via iterative AI-assisted development** starting from a Google AI Studio React/Vite starter template (`package.json` still retains unused React/Motion template dependencies) and 13 exported HTML UI mockups (`design/*.html`). No confirmed verbatim copy of an external commercial marketplace product was identified, though clear **multi-stage rebranding artifacts** (`APS-5421` → `MarkIt` → `LMS Attendance`) are present.
- **Git & Visibility Status:** **Unverifiable.** The workspace contains **no `.git` directory, no commit history, and no configured remotes**. First/latest commit authors, verified usernames/IDs, commit URLs, dates, and public/private visibility history cannot be verified from the local filesystem.
- **Production & Security Readiness:** **Not Production-Ready.** Critical architectural and security gaps exist—most notably plaintext password storage (`visiblePassword` in `server/store.ts`), unignored runtime snapshot data containing active sessions and user hashes (`data/markit-store.json`), split-brain authentication between Express local credentials and `firestore.rules` Google email verification, unauthenticated source-bundle download endpoints (`/api/android-project.zip`, `/api/desktop-project.zip`), and incomplete build wrappers for Android (`gradlew` missing; CI workflows nested inside subdirectories rather than repository root).

---

## 2. Quantitative File & LOC Metrics

All metrics below were measured directly from the filesystem on 2026-12-01 without executing application code. Every total reconciles exactly (`Raw LOC = Excluded LOC + Eligible LOC`).

### 2.1 High-Level Repository Inventory

| Metric | Count | Notes |
|---|---:|---|
| **Total Files (including `node_modules/`)** | **23,741** | Includes `23,630` third-party dependency files inside `node_modules/` |
| **Total Workspace Files (excluding `node_modules/`)** | **111** | `75` text files + `36` binary image assets |
| **Raw Text LOC (excluding `node_modules/`)** | **140,731** | `138,253` non-empty lines across all `75` workspace text files |
| **Excluded Text Files / Binary Files** | **39 text / 36 binary** | Build output, runtime DB dump, lockfile, Stitch HTML mockups, configs, docs, CI YAML, images |
| **Excluded LOC** | **123,890** | `88.03%` of workspace raw LOC (dominated by `data/markit-store.json` and `dist/`) |
| **Eligible Authored Source Files** | **36** | Production source, security rules, platform manifests, and desktop/Android code |
| **Eligible LOC (All 36 Authored Files)** | **16,841** | `15,850` non-empty SLOC (`11.97%` of workspace raw LOC) |
| **Verified Original Authored Source LOC** | **16,726** | Excludes `115` LOC across `8` minimal platform/scaffold boilerplate files (see §2.3) |

### 2.2 Excluded Files & LOC Breakdown (Excluding `node_modules/`)

| Exclusion Category | Files | Excluded LOC | Key Paths / Rationale |
|---|---:|---:|---|
| **Generated Runtime Snapshot** | 1 | 70,021 | `data/markit-store.json` (persisted state for 1,314 seeded/active users, 29 attendance days, sessions) |
| **Generated Vite Build (`dist/`)** | 4 text (+17 binary) | 48,582 | `dist/assets/index-CnE1gTlq.js` (44,472), `index-uavtEhNa.css` (3,903), `sw.js` (174), `index.html` (33) |
| **UI Mockups / Exported Prototypes (`design/`)** | 14 | 3,715 | 13 Tailwind-CDN HTML prototype screens + `design/prompt.txt` (pre-implementation reference) |
| **Dependency Lockfile** | 1 | 1,006 | `bun.lock` |
| **Generated Specs & Documentation** | 4 | 316 | `firebase-blueprint.json` (254), `desktop-app/README.md` (26), `security_spec.md` (25), `mobile-android-kotlin/README.md` (11) |
| **Project / Tooling Config & Metadata** | 12 | 190 | `package.json` (42), `desktop-app/package.json` (42), `tsconfig.json` (28), `firebase.json` (19), `firebase-applet-config.json` (12), `.env.example` (13), `.gitignore` (8), `eslint.config.mjs` (8), `metadata.json` (6), `.firebaserc` (5), `gradle.properties` (4), `proguard-rules.pro` (3) |
| **CI Workflow YAML** | 2 | 55 | `mobile-android-kotlin/.github/workflows/build-apk.yml` (34), `desktop-app/.github/workflows/build-desktop.yml` (21) |
| **Gradle Wrapper Template** | 1 | 5 | `mobile-android-kotlin/gradle/wrapper/gradle-wrapper.properties` |
| **Binary Assets (Images / Icons)** | (36 binary) | 0 | `public/assets/aistudio/` (10 PNGs), `public/assets/markit-logo.jpg`, `src/assets/images/` (6 JPGs), `desktop-app/assets/markit_logo.jpg`, `mobile-android-kotlin/.../markit_logo.jpg`, plus 17 copies in `dist/` |
| **Total Excluded (excl. `node_modules/`)** | **39 text + 36 binary** | **123,890** | — |

### 2.3 Language-Wise Breakdown (Eligible & Verified Original Authored Source)

| Language | Eligible Files | Eligible LOC | Non-Empty SLOC | Scaffold/Boilerplate LOC | Verified Original LOC | File Breakdown |
|---|---:|---:|---:|---:|---:|---|
| **TypeScript** | 9 | 8,967 | 8,417 | 34 (`vite.config.ts`) | **8,933** | `server/store.ts` (2,644), `src/portal/renderViews.ts` (2,559), `src/main.ts` (1,468), `server.ts` (1,226), `src/services/firestoreSync.ts` (427), `src/types/markit.ts` (403), `src/utils/notifications.ts` (107), `src/firebase.ts` (99), `vite.config.ts` (34) |
| **Kotlin** | 13 | 6,628 | 6,297 | 0 | **6,628** | `AdminScreens.kt` (1,362), `MarkItViewModel.kt` (1,111), `MainActivity.kt` (718), `MarkItApiClient.kt` (635), `TeacherScreens.kt` (589), `MarkItChartsAndWidgets.kt` (526), `StudentScreens.kt` (485), `Models.kt` (426), `LoginScreen.kt` (335), `Theme.kt` (131), `FirebaseRepository.kt` (120), `MarkItMessagingService.kt` (109), `MarkItNotificationWorker.kt` (81) |
| **Firebase Security Rules** | 1 | 367 | 333 | 0 | **367** | `firestore.rules` (367) |
| **JavaScript** | 3 | 321 | 291 | 7 (`preload.js`) | **314** | `public/sw.js` (174), `desktop-app/main.js` (140), `desktop-app/preload.js` (7) |
| **CSS** | 1 | 206 | 178 | 0 | **206** | `src/index.css` (206) |
| **HTML** | 2 | 173 | 173 | 32 (`index.html`) | **141** | `desktop-app/offline.html` (141), `index.html` (32) |
| **Gradle Kotlin DSL** | 3 | 121 | 108 | 30 (`build.gradle.kts` root + `settings.gradle.kts`) | **91** | `app/build.gradle.kts` (91), `settings.gradle.kts` (24), `build.gradle.kts` (6) |
| **XML** | 4 | 58 | 53 | 12 (`strings.xml`, `themes.xml`, `file_paths.xml`) | **46** | `AndroidManifest.xml` (46), `strings.xml` (4), `themes.xml` (4), `file_paths.xml` (4) |
| **Total** | **36** | **16,841** | **15,850** | **115** | **16,726** | **100% reconciled (`16,841 - 115 = 16,726`)** |

*Note on `server/store.ts` (2,644 LOC):* Seed generation for ~1,300 students across Nursery–Class 12 uses compact deterministic loops (`GRADE_CATALOG`, `makeInitialUsers()`), not static boilerplate copy-pasting.

---

## 3. Git History, Contributors & Repository Visibility

| Audit Question | Verified Finding | Evidence |
|---|---|---|
| **Git Repository Present?** | **No** | `git rev-parse --is-inside-work-tree`, `git remote -v`, `git branch -a`, and `git log` all return `fatal: not a git repository (or any of the parent directories): .git`; `.git/` directory does not exist in `/app/applet`. |
| **First & Latest Commit Authors (Names, Git Usernames/IDs, Profile URLs, Commit URLs, Commit Dates)** | **Unverifiable** | No `.git` object store or commit log exists in the workspace. |
| **Commit Authenticity & Contributor Breakdown** | **Unverifiable** | No commit graph, timestamps, GPG signatures, or author metadata exist locally. |
| **Current Visibility (Public vs. Private)** | **Unverifiable** | No Git remote URL (GitHub/GitLab/Bitbucket) is configured or present in the workspace. |
| **Visibility Change History (Previously Public → Made Private + Date)** | **Unverifiable** | Cannot be verified without a remote host API/audit trail or remote repository URL. |

**Verified Attribution Clues Inside Workspace Files (Non-Git):**
- `firestore.rules:35` and `security_spec.md:11` hardcode `65912@students.riphah.edu.pk` as the bootstrapped Admin email.
- `.firebaserc:3` and `firebase-applet-config.json` target GCP/Firebase project `gen-lang-client-0260195252`.
- `desktop-app/main.js:5` and `mobile-android-kotlin/app/build.gradle.kts:27` reference Cloud Run service URLs under `ais-pre-25j2bgxog4xvjglfjiacdd-914463891408.asia-southeast1.run.app` (AI Studio preview environment).

---

## 4. Project Purpose, Tech Stack & Feature Verification

### 4.1 Project Purpose
A role-based K–12 campus attendance and administration system supporting **Student**, **Teacher (Faculty)**, and **Admin & Principal** portals across Nursery through Class 12 (`Nursery`, `Class 1`–`Class 12`), including multi-subject sections, leave request workflows, academic year promotion, watchlist monitoring, audit logs, CSV exports, and cross-device live synchronization.

### 4.2 Tech Stack

| Layer | Technologies Verified in Code |
|---|---|
| **Frontend Web** | Vanilla TypeScript (`src/main.ts`, `src/portal/renderViews.ts`), Tailwind CSS v4 (`@tailwindcss/vite`, `src/index.css`), Service Worker (`public/sw.js`), Web Audio API (`src/utils/notifications.ts`), Firebase Web SDK v13 (`firebase/app`, `firebase/auth`, `firebase/firestore` with `persistentLocalCache`) |
| **Backend & Real-Time** | Node.js + Express (`express` 4.21.2 in `server.ts`), WebSockets (`ws` 8.23.1), `dotenv`, Node `crypto.scryptSync` password hashing, JSON persistence (`server/store.ts` → `data/markit-store.json`) |
| **Android Client** | Kotlin + Jetpack Compose + Material 3 (`compileSdk = 35`, `minSdk = 26`), OkHttp 4.12.0 (REST + WebSocket), Gson, WorkManager, Firebase BoM 33.7.0 (Firestore, Auth, Messaging) |
| **Desktop Client** | Electron 33.2.0 (`desktop-app/main.js`, `preload.js`) + `electron-builder` 25.1.8 (`nsis`, `portable`, `dmg`, `AppImage`) |
| **Cloud / BaaS Config** | Firebase Firestore (`firestore.rules`, `firebase-blueprint.json`), Firebase Hosting (`firebase.json` pointing to `dist/`) |

### 4.3 Implemented Features vs. Placeholder / Locked Features

| Feature Area | Status | Evidence (File Paths) |
|---|---|---|
| **Role-Based Auth, First-Run Admin Setup & Password Reset Workflow** | **Implemented** | `server.ts:152-375`, `server/store.ts:779-893`, `LoginScreen.kt` |
| **Daily Class & Subject Attendance Marking (`P`/`A`/`L`) + Review Stage** | **Implemented** | `server.ts:419-507`, `src/portal/renderViews.ts`, `TeacherScreens.kt` |
| **Student Leave Application & Teacher/Admin Approval Queue + Annual Quota** | **Implemented** | `server.ts:687-753`, `src/main.ts`, `StudentScreens.kt` |
| **Admin Roster Management, Teacher Allocations, Class Incharges, Student Promotion & Graduation** | **Implemented** | `server.ts:508-686`, `server/store.ts`, `AdminScreens.kt` |
| **Live Cross-Device Sync (WebSocket + Offline Action Queue + Firestore Persistent Cache)** | **Implemented (with architectural caveat in §6)** | `server.ts:117-142,1155-1226`, `src/main.ts:59-88`, `src/firebase.ts:15-30`, `src/services/firestoreSync.ts`, `MarkItApiClient.kt` |
| **CSV Report Export & Device/Service-Worker Notifications** | **Implemented** | `src/main.ts:483-492`, `public/sw.js`, `src/utils/notifications.ts`, `MarkItNotificationWorker.kt` |
| **Bundled Android & Desktop Project ZIP Downloads** | **Implemented** | `server.ts:1049-1129` |
| **Fee Management (`fees`), Exams & Report Cards (`exams`), Daily Diary & Homework (`homework`), Full Campus Timetable (`timetable`)** | **Placeholder / Locked ("Coming Soon")** | `src/types/markit.ts:116-148` (`LOCKED_MODULES`), `src/portal/renderViews.ts:675,707` (intentional "Coming Soon" modal cards) |
| **Gemini AI Integration (`@google/genai`)** | **Unused Dependency / Capability** | Declared in `package.json:16`, `metadata.json:5`, and `.env.example:4`, but **never imported or invoked** anywhere in `src/` or `server.ts` |

---

## 5. Code Originality, Template Origins, Rebranding & AI-Generated Code Indicators

### 5.1 Confirmed Template Remnants & Unused Dependencies
1. **React/Vite Starter Template Remnants (`package.json`, `tsconfig.json`):**
   - `package.json:2` is still named `"react-example"` and includes `"react": "^19.0.1"`, `"react-dom": "^19.0.1"`, `"@vitejs/plugin-react": "^6.1.1"`, `"motion": "^12.23.24"`, `@types/react`, and `@types/react-dom`.
   - `tsconfig.json:18` configures `"jsx": "react-jsx"`.
   - Yet **zero `.tsx` or `.jsx` files exist in `src/`**, and `vite.config.ts` does not load `@vitejs/plugin-react`. The actual web frontend uses vanilla TypeScript DOM string rendering (`src/portal/renderViews.ts`, `src/main.ts`).
2. **Design Handoff Artifacts (`design/`):**
   - `design/prompt.txt` states: *"Build me an app with screens that look like this. You can hotlink images from the html"*.
   - The `13` HTML files in `design/` (`Admin__...html`, `Teacher__...html`, `Student__...html`, `Principal__Live_Dashboard__P-1_.html`, `MarkIt__Role-Based_Portal_Login.html`) use CDN Tailwind (`cdn.tailwindcss.com`) and Material Symbols (`material-symbols-outlined`) with Material 3 design tokens (`primary-container`, `surface-container-lowest`), matching **Google Stitch** UI exports.

### 5.2 Multi-Stage Rebranding Indicators (Confirmed)
The codebase shows three overlapping branding identities across different layers:
1. **`APS-5421` (Army Public School & College System • Peshawar):** Present in `metadata.json:2-3`, all `design/*.html` mockups (`APS-5421`), and default Pakistani student/faculty demo names in `server/store.ts` (`Tariq Mahmood`, etc.).
2. **`MarkIt — Campus Attendance Portal` (`MK-01`):** Present in `index.html:6`, `server.ts:65-66`, `src/types/markit.ts:38-39`, `desktop-app/package.json:14`, and `mobile-android-kotlin/` (`com.markit.campus`).
3. **`LMS Attendance` Emblem:** Active logo asset `src/assets/images/markit_lms_logo_1796031893665.jpg` (`src/types/markit.ts:402`) depicts an *"LMS Attendance — Track • Manage • Excel"* crest, coexisting alongside two earlier unused logo generations (`markit_crest_logo_*.jpg`, `markit_executive_logo_*.jpg`, the latter still referenced in `public/sw.js:81-82` and `src/utils/notifications.ts:93-94`). Additionally, `public/assets/aistudio/` contains `10` unreferenced PNG assets (`image_*.png`).

### 5.3 AI-Generated Code Indicators
Strong structural indicators show the codebase was generated and evolved with LLM assistance inside Google AI Studio:
- Presence of `firebase-blueprint.json`, `security_spec.md` (with structured *"Dirty Dozen Attack Payloads"*), `src/firebase.ts` (`FirestoreErrorInfo` + `OperationType` boilerplate pattern), and `@firebase/eslint-plugin-security-rules` in `eslint.config.mjs`.
- Single-file monolithic modules (`server/store.ts` at 2,644 LOC, `src/portal/renderViews.ts` at 2,559 LOC, `AdminScreens.kt` at 1,362 LOC, `MarkItViewModel.kt` at 1,111 LOC) paired with `public/assets/aistudio/` artifacts and hardcoded `ais-pre-*.asia-southeast1.run.app` / `ais-dev-*.asia-southeast1.run.app` endpoints.
- **Originality Assessment:** **Original / Custom-Built Multi-Platform App Derived from AI Studio Starter + Stitch Mockups** (not a stolen/reskinned commercial marketplace repository; possible similarities are limited to standard Google AI Studio Firebase scaffold patterns and Material 3 design tokens).

---

## 6. Security Vulnerabilities & Sensitive-Configuration Findings

*(All raw API keys, application IDs, tokens, and user hashes have been redacted in accordance with read-only audit rules.)*

| Severity | Finding | File Path & Lines | Impact & Details |
|---|---|---|---|
| **Critical** | **Plaintext Password Persistence & Admin Exposure** | `server/store.ts:46, 312, 664, 803, 812, 888, 1657, 1687, 1715, 2479, 2611` | Despite hashing passwords with `crypto.scryptSync` (`server/store.ts:250-265`), the store simultaneously writes plaintext passwords into `visiblePassword` (including the Admin password on `setupInitialAdmin` at lines `803`/`812`) and returns `assignedPassword` via `toPublicUser(..., true)`. |
| **Critical** | **Runtime Store Not Gitignored (`sessions` + `passwordHash` + PII)** | `.gitignore:1-9`, `data/markit-store.json` | `data/markit-store.json` (`70,021` LOC) is **not listed in `.gitignore`**. It contains `1,314` user records (`passwordHash`, guardian PII), `2` active bearer `sessions`, and `2` `deviceBindings`. Committing this directory would leak live session tokens and credential hashes. |
| **High** | **Split-Brain Auth Between Express & `firestore.rules`** | `firestore.rules:22-45`, `src/services/firestoreSync.ts:37-65`, `server.ts:192-226` | Express authenticates IDs (`admin`, `teacher001`, `Std0001`) against `data/markit-store.json` with `academy123`/custom passwords, whereas `firestore.rules` strictly requires Firebase Auth with `email_verified == true` and hardcodes `65912@students.riphah.edu.pk` as Admin. Standard Express-logged-in teachers/students cannot pass Firestore security rules (`PERMISSION_DENIED`) unless signed into Firebase Auth via Google Sign-In. |
| **High** | **Unauthenticated Source Code Export & Device Endpoints** | `server.ts:1030-1129`, `server.ts:345-369` | `GET /api/android-files`, `GET /api/android-project.zip`, `GET /api/desktop-project.zip`, `POST /api/device/unregister`, and `GET /api/device/notifications` lack `requireAuth`. Unauthenticated callers can download the entire Android/Desktop source bundles (which include hardcoded Firebase options and Cloud Run URLs) or unregister arbitrary `deviceId` bindings. `GET /api/auth/forgot-status` also reveals reset status and the default password hint (`academy123`) without authentication. |
| **High** | **Hardcoded Default Password Across Demo/Issued Accounts** | `src/types/markit.ts:150`, `server.ts:364`, `server/store.ts:277` | `DEFAULT_RELATIVE_PASSWORD` (`'academy123'`) is embedded client-side, disclosed in API hints (`server.ts:364`), and assigned to provisioned accounts. |
| **Medium** | **DOM XSS Vector via Unescaped `innerHTML` Toast & Partial Escaper** | `src/main.ts:511-515`, `src/portal/renderViews.ts:111-116` | `root.innerHTML` injects `${state.toast}` directly without passing through `esc()`. Any server error message or user-derived value placed into `showToast(...)` renders as raw HTML. Additionally, `esc()` escapes `&`, `<`, `>`, `"` but does not escape single quotes (`'`). |
| **Medium** | **Long-Lived Bearer Tokens in `localStorage` & WebSocket Query String** | `src/main.ts:138`, `server.ts:1161` | Auth tokens are stored in `localStorage` (exposed to any XSS) without `HttpOnly` cookies, and WebSocket auth passes `?token=...` in the URL query string (`server.ts:1161`), risking exposure in proxy/server access logs. |
| **Medium** | **Android Cleartext HTTP Enabled & Hardcoded Firebase Options** | `mobile-android-kotlin/app/src/main/AndroidManifest.xml:16`, `FirebaseRepository.kt:32-34`, `firebase-applet-config.json` | `android:usesCleartextTraffic="true"` permits unencrypted HTTP traffic on Android (intended for local LAN testing, risky in release builds). Firebase `projectId`, `applicationId`, and `apiKey` are committed in `firebase-applet-config.json` and duplicated in `FirebaseRepository.kt` (note: Firebase client keys are semi-public identifiers, though security relies entirely on Firestore rules). |
| **Medium** | **Dynamic Python Script Execution via `execFile` & Lack of Rate Limiting** | `server.ts:1079-1128`, `server.ts:144-226` | Express invokes `python3 -c` on request to zip directories into fixed `/tmp/*.zip` paths (no concurrency lock or rate limiting, creating `/tmp` overwrite/DoS risk). No `express-rate-limit` or `helmet` middleware is configured on login (`POST /api/auth/login`) or reset endpoints. |
| **Low** | **Weak PRNG (`Math.random()`) for IDs** | `server/store.ts:1472, 1892, 2164, 2521`, `src/main.ts:54, 245` | Audit, notification, leave, and reset IDs use `Math.random()` instead of `crypto.randomUUID()`/`crypto.randomBytes()`. |

**Positive Security Controls Observed:**
- `server/store.ts` uses `crypto.scryptSync` with per-user 16-byte random salt and `crypto.timingSafeEqual` for password verification.
- `desktop-app/main.js:53-57` properly enforces `contextIsolation: true`, `nodeIntegration: false`, and `sandbox: true`, and constrains popups (`setWindowOpenHandler`).
- `firestore.rules` (367 LOC) enforces default-deny (`allow read, write: if false`), strict schema `keys().hasAll/hasOnly` validation, regex ID checks, server timestamp checks (`request.time`), and PII isolation under `/directory/{userId}/private/{docId}`.

---

## 7. Licensing Risks & Third-Party Dependency Audit

### 7.1 Dependency Licenses (`package.json` + `node_modules/`)
All 22 declared runtime and development packages in `package.json` use permissive open-source licenses:
- **MIT (16):** `@tailwindcss/vite`, `@types/express`, `@types/node`, `@types/react`, `@types/react-dom`, `@types/ws`, `@vitejs/plugin-react`, `autoprefixer`, `esbuild`, `eslint`, `express`, `motion`, `react`, `react-dom`, `tailwindcss`, `tsx`, `vite`, `ws` (18 total MIT including `@types/*`).
- **Apache-2.0 (4):** `@firebase/eslint-plugin-security-rules`, `@google/genai`, `firebase`, `typescript`.
- **ISC (1):** `lucide-react`.
- **BSD-2-Clause (1):** `dotenv`.

### 7.2 Licensing & Supply-Chain Risks
1. **No Root `LICENSE` File:** The repository has no `LICENSE` file; intellectual property ownership and reuse terms for the project itself are unspecified.
2. **Unused Dependency Bloat:** `react`, `react-dom`, `@types/react`, `@types/react-dom`, `@vitejs/plugin-react`, `motion`, and `@google/genai` are declared in `package.json` (and bundled/installed in `node_modules/`) despite zero usage in application source code.
3. **Desktop & Android Dependencies:** `desktop-app/package.json` declares `electron` (MIT) and `electron-builder` (MIT), while `mobile-android-kotlin/app/build.gradle.kts` consumes Google/JetBrains AndroidX, Compose, OkHttp, Gson, and Firebase artifacts (Apache-2.0). No GPL/AGPL copyleft dependencies were detected.
4. **CDN Font & Mockup Assets:** `index.html` loads Google Fonts (`DM Sans`, `JetBrains Mono`, `Plus Jakarta Sans`). `design/*.html` loads `cdn.tailwindcss.com` (excluded from production build).

---

## 8. Code Quality & Build Readiness

### 8.1 Code Quality Observations
- **Architecture & Maintainability:** Backend and frontend logic are concentrated into oversized multi-thousand-line files (`server/store.ts` 2,644 LOC, `src/portal/renderViews.ts` 2,559 LOC, `src/main.ts` 1,468 LOC, `AdminScreens.kt` 1,362 LOC, `MarkItViewModel.kt` 1,111 LOC). Splitting `server/store.ts` into domain repositories and migrating `renderViews.ts` from raw HTML template strings to a component framework (or structured templates) would substantially improve maintainability.
- **No Automated Tests:** There are **zero unit, integration, or end-to-end test files** (`*.test.ts`, `*.spec.ts`, Android `src/test/` or `src/androidTest/`). `security_spec.md` documents 12 test payloads, but no test runner (`vitest`, `jest`, or `@firebase/rules-unit-testing`) is installed or configured.
- **Dead / Orphaned Assets:** `public/assets/aistudio/*.png` (10 files) and older logos in `src/assets/images/` are unreferenced or partially orphaned between `markit_lms_logo_*.jpg` (`src/types/markit.ts`) and `markit_executive_logo_*.jpg` (`public/sw.js`, `src/utils/notifications.ts`).

### 8.2 Build & Deployment Readiness Matrix

| Target | Readiness Status | Verified Findings |
|---|---|---|
| **Web Frontend & Express Backend** | **Ready for Local/Cloud Run; Hosting Needs Backend Split** | `dist/` is pre-built (`48,582` LOC bundled JS/CSS + assets). `firebase.json` is configured for Firebase Hosting (`public: "dist"`), **but** static Firebase Hosting alone cannot run `server.ts` Express `/api/*` or WebSocket `/ws` endpoints without Cloud Run / Node hosting rewrites. |
| **Android Kotlin App (`mobile-android-kotlin/`)** | **Not Locally Buildable; CI Misplaced** | Locally, `java`, `gradle`, `adb`, `mobile-android-kotlin/gradlew`, and `app/google-services.json` are all **absent**. `build-apk.yml` is placed inside `mobile-android-kotlin/.github/workflows/` rather than root `.github/workflows/`, so GitHub Actions will **not** trigger it automatically from a monorepo push. Additionally, `app/build.gradle.kts` hardcodes Cloud Run preview URLs (`ais-pre-...`) and `minSdk = 26`. |
| **Desktop Electron App (`desktop-app/`)** | **Not Built Locally; CI Misplaced** | `desktop-app/node_modules/` is not installed locally, `desktop-app/dist/` does not exist, and `build-desktop.yml` is nested at `desktop-app/.github/workflows/` instead of repository root `.github/workflows/`. Packaging config uses `.jpg` icons (`assets/markit_logo.jpg`), whereas `electron-builder` on Windows/macOS typically requires `.ico`/`.icns` (or `.png` >= 256px) for reliable installer icon generation. |

---

## 9. Final Recommendation & Remediation Roadmap

1. **Initialize Version Control & Scrub Secrets Immediately:**
   - Add `data/markit-store.json`, `/tmp/*.zip`, and `dist/` (if not needed in VCS) to `.gitignore` **before** running `git init`.
   - Remove `visiblePassword` storage and API exposure from `server/store.ts`, rotate all session tokens and default `academy123` passwords, and enforce forced password change on first login.
2. **Unify Authentication Architecture:**
   - Either issue Firebase Custom Auth tokens from `server.ts` (or migrate login fully to Firebase Auth) so Express users and `firestore.rules` share one verified identity model instead of hardcoding `65912@students.riphah.edu.pk`.
3. **Harden API & Frontend Surfaces:**
   - Require `requireAuth` (or remove/gate behind `admin` role) on `/api/android-files`, `/api/android-project.zip`, `/api/desktop-project.zip`, `/api/device/unregister`, and `/api/auth/forgot-status`.
   - Escape `state.toast` via `esc()` before `innerHTML` insertion (`src/main.ts:514`) and extend `esc()` to escape single quotes (`'`).
   - Add `helmet` and `express-rate-limit` on `/api/auth/*`, and disable `android:usesCleartextTraffic="true"` for Android release builds.
4. **Clean Up Template Debt & Fix Build Pipelines:**
   - Remove unused dependencies (`react`, `react-dom`, `motion`, `@google/genai`, `@vitejs/plugin-react`) from `package.json`, and remove orphaned files in `public/assets/aistudio/`.
   - Move CI workflows to root `.github/workflows/` (scoped with `working-directory`), generate the Android Gradle Wrapper (`gradlew`), add a root `LICENSE` file, and add automated unit + Firestore security-rules tests.
