# EDS Surface — Configuration Guide

This folder is the **Edge Delivery Services (EDS)** surface for the Hybrid project.
It is **not** a Maven module and is **not** deployed via `mvn install`. EDS is a
separate delivery pipeline: code lives in a GitHub repo, content lives in AEM, and
the AEM **Code Sync** GitHub App ties them together at runtime.

End state when configured correctly:

```
 ┌─────────────────────────┐   authors via UE      ┌──────────────────────┐
 │  Universal Editor       ├──────────────────────►│  AEM Author          │
 │  (experience.adobe.com) │  edits /content/...   │  (Cloud / SDK)       │
 └─────────────────────────┘                       └──────────┬───────────┘
                                                              │ franklin.delivery
                                                              ▼
 ┌─────────────────────────┐   pushes code         ┌──────────────────────┐
 │  Your laptop / CI       ├──────────────────────►│  GitHub EDS repo     │
 │  (this eds/ folder)     │                       │  (Code Sync app on)  │
 └─────────────────────────┘                       └──────────┬───────────┘
                                                              │ rendered + edged
                                                              ▼
                                                  ┌──────────────────────┐
                                                  │  *.aem.page (preview)│
                                                  │  *.aem.live (prod)   │
                                                  └──────────────────────┘
```

Work through the sections below in order. The whole setup is ~15 minutes once you
have the prerequisites in hand.

---

## 0. Prerequisites

You will need:

| Thing | Why | Where to get it |
|---|---|---|
| An AEM as a Cloud Service program + author env | EDS pulls content from AEM | Cloud Manager → Programs |
| A GitHub account (or org) | EDS code lives in a GitHub repo | github.com |
| A new GitHub repo | EDS expects boilerplate at the repo root | Create one in step 1 |
| The **AEM Code Sync** GitHub App | Pushes from GitHub trigger an EDS sync | https://github.com/apps/aem-code-sync |
| `@adobe/aem-cli` (`npm i -g @adobe/aem-cli`) | Optional: local preview without committing | npm |
| Author write access to `/content/hybrid/...` in AEM | UE authors the same content EDS serves | Your AEM admin |

Identifiers used throughout this doc (replace placeholders with your values):

| Placeholder | What it means | Example |
|---|---|---|
| `<owner>` | GitHub user or org that owns the EDS repo | `cooper57138` |
| `<repo>` | EDS repo name | `hybrid-eds` |
| `<PROGRAM>` | Cloud Manager program ID | `12345` |
| `<ENV>` | Cloud Manager env ID for the author | `67890` |

You can find the program/env IDs in the Cloud Manager URL after selecting your env.

---

## 1. Create the GitHub repo that EDS will sync

EDS expects the boilerplate files (`blocks/`, `scripts/`, `styles/`, `head.html`,
`fstab.yaml`, `paths.json`, `component-*.json`) at the **root** of a GitHub repo.
This folder cannot share its repo with the Maven project (Code Sync would not find
the files), so you create a second, EDS-only repo and push the contents of this
folder to its root.

```bash
# From the hybrid/ directory of this project:
cd eds

# Initialize a new git repo whose root is this folder
git init -b main
git add -A
git commit -m "Initial EDS boilerplate"

# Point at the new GitHub repo you just created at github.com/<owner>/<repo>
git remote add origin https://github.com/<owner>/<repo>.git
git push -u origin main
```

The EDS repo now contains:

```
<repo>/
├── blocks/feature-banner/
│   ├── feature-banner.js
│   └── feature-banner.css
├── scripts/
│   ├── aem.js
│   └── scripts.js
├── styles/
│   ├── styles.css
│   └── fonts.css
├── head.html
├── fstab.yaml             ◄── needs editing in step 3
├── paths.json
├── component-definition.json
├── component-models.json
└── component-filters.json
```

---

## 2. Install the AEM Code Sync GitHub App

Code Sync is what makes a `git push` to the EDS repo result in a code refresh on
`*.aem.page` and `*.aem.live`.

1. Open https://github.com/apps/aem-code-sync.
2. Click **Configure** (or **Install**).
3. Select the GitHub account `<owner>`.
4. Restrict the install to the single repo you created in step 1 — do **not**
   grant org-wide access unless your security policy explicitly allows it.
5. Confirm the install. GitHub redirects you back to the app page; the new repo
   should be listed under "Repositories with access".

After this is done, future pushes to the repo's `main` branch trigger a sync to
the EDS edge automatically (no Maven, no Cloud Manager pipeline).

---

## 3. Point `fstab.yaml` at your AEM author

`fstab.yaml` tells EDS where to fetch content from. Out of the box this folder
contains a placeholder:

```yaml
mountpoints:
  /: "https://author-p<PROGRAM>-e<ENV>.adobeaemcloud.com/bin/franklin.delivery/<owner>/<repo>/main"
```

Edit it in place and replace all four placeholders:

| Placeholder | Replace with |
|---|---|
| `<PROGRAM>` | Your Cloud Manager program ID, digits only (e.g. `12345`) |
| `<ENV>` | The author env ID for that program (e.g. `67890`) |
| `<owner>` | The GitHub owner of the EDS repo |
| `<repo>` | The EDS repo name |

Concrete example:

```yaml
mountpoints:
  /: "https://author-p12345-e67890.adobeaemcloud.com/bin/franklin.delivery/cooper57138/hybrid-eds/main"
```

Commit and push. The change is picked up on the next sync.

> **Note** — `fstab.yaml` is not where you put credentials. Authentication happens
> via the Code Sync app's installation token. Keep this file public-safe.

---

## 4. Set the content path mapping in `paths.json`

`paths.json` maps the AEM repository paths to the URLs EDS serves. The shipped
default maps the Hybrid demo content root:

```json
{
  "mappings": [
    "/content/hybrid/:/"
  ],
  "includes": [
    "/content/hybrid/"
  ]
}
```

That means `https://main--<repo>--<owner>.aem.page/us/en/home` is backed by
`/content/hybrid/us/en/home` in AEM. If your authored content lives somewhere
else, edit both lines to match (the path on the **left** of the colon is the AEM
side; the path on the **right** is the URL side). Commit and push.

---

## 5. Head and global styles (`head.html`, `styles/`)

`head.html` is injected into every EDS-rendered page's `<head>`. The shipped file
loads `styles.css`, `fonts.css`, and the boilerplate `scripts.js`:

```html
<link rel="stylesheet" href="/styles/styles.css"/>
<link rel="stylesheet" href="/styles/fonts.css"/>
<script src="/scripts/scripts.js" type="module"></script>
```

Edit `head.html` for:
- Site-wide meta tags (favicon, viewport, OG tags)
- Analytics or web-vitals snippets
- A different stylesheet name

Edit `styles/styles.css` for site-wide CSS (typography, colors, layout). Block-
specific styles stay inside `blocks/<block-name>/<block-name>.css`.

After saving, `git push` → Code Sync → edge.

---

## 6. Universal Editor wiring on the EDS surface

UE recognizes EDS via three JSON files at the EDS repo root. They are mirrors of
the same files committed under
`ui.apps/src/main/content/jcr_root/apps/hybrid/universal-editor/` in the AEM
Maven project.

| File | Purpose |
|---|---|
| `component-definition.json` | Catalog of components shown in the UE component browser. Includes default property values. |
| `component-models.json` | Per-component field list (text, richtext, reference, aem-content, …). |
| `component-filters.json` | Which components are allowed inside which containers. |

**You must keep the EDS copy and the AEM copy in sync** any time a component's
properties change. The two copies are deliberately identical — splitting them is
a known footgun (UE allows authoring fields the EDS block does not render, or
vice versa, and you get silent data loss). A simple guard:

```bash
# Run this from the workspace root before every push to either side:
diff hybrid/eds/component-definition.json \
     hybrid/ui.apps/src/main/content/jcr_root/apps/hybrid/universal-editor/component-definition.json
diff hybrid/eds/component-models.json \
     hybrid/ui.apps/src/main/content/jcr_root/apps/hybrid/universal-editor/component-models.json
diff hybrid/eds/component-filters.json \
     hybrid/ui.apps/src/main/content/jcr_root/apps/hybrid/universal-editor/component-filters.json
```

Empty output → the two surfaces agree. If `diff` prints anything, reconcile
before pushing.

---

## 7. Adding a new block

The shipped `feature-banner` is the example. To add a new block:

1. Create `blocks/<block-name>/<block-name>.js` exporting a default `decorate(block)`
   function. It receives the block's root element; restructure the inner DOM,
   set classes, and read field values from the table-style child rows that EDS
   produces from the authored content.
2. Create `blocks/<block-name>/<block-name>.css` with all styles scoped to
   `.<block-name>` (EDS does not isolate styles — that scoping is on you).
3. Add the block to `component-definition.json` (in **both** copies — see
   Section 6) with a unique `id`, a `template` of default property values, and
   the resourceType you want UE to use when persisting it to AEM.
4. Add a matching entry to `component-models.json` listing the editable fields.
5. If you want it droppable into the main container, add the new `id` to the
   `main` filter in `component-filters.json`.
6. Optionally add a matching AEM-side component under
   `hybrid/ui.apps/src/main/content/jcr_root/apps/hybrid/components/<block-name>/`
   so UE has an in-canvas preview on the AEM side too. The HTL placeholder uses
   the same field names — see `feature-banner.html` for a template.

Commit, push, watch Code Sync pick it up.

---

## 8. Local preview without committing (`aem-cli`)

When iterating on a block you do not want to push every change to GitHub. Use
`aem-cli` to run the EDS render locally against your AEM author content:

```bash
# From inside the eds/ folder
aem up
```

It serves on `http://localhost:3000`. Edits to JS/CSS hot-reload. The cli reads
`fstab.yaml` to know where to fetch content from, so it must be filled in
(Section 3) for `aem up` to work.

If `aem up` errors with a 401/403, your local credentials cannot reach the
author env. Make sure you are logged in via the IMS browser tab when the cli
opens it, and that your IMS user has read access to `/content/hybrid/`.

---

## 9. Verify the surface is live

After steps 1–4 are done and the first sync has run:

| Check | URL pattern |
|---|---|
| Preview page (server-side cache, low TTL) | `https://main--<repo>--<owner>.aem.page/<path>` |
| Live page (edge cache, high TTL) | `https://main--<repo>--<owner>.aem.live/<path>` |
| Code sync status | The GitHub repo's **Actions** tab shows a Code Sync run per push |

Concrete example (using the placeholders from Section 0):
- Preview: `https://main--hybrid-eds--cooper57138.aem.page/us/en/home`
- Live:    `https://main--hybrid-eds--cooper57138.aem.live/us/en/home`

If the preview URL returns a 404 even though `/content/hybrid/us/en/home` exists
in AEM, the most common causes are:

1. `paths.json` doesn't include that path (Section 4).
2. `fstab.yaml` placeholders are not replaced (Section 3).
3. The page is not published in AEM. Preview is more forgiving than Live but
   still expects the page to exist in author.

---

## 10. CDN routing when EDS shares a domain with AEM Sites

In production you usually do not want users seeing `*.aem.page` URLs. Sites
front the surface with a CDN (Adobe-provided or Akamai/Cloudflare) and route
traffic by path:

| Path prefix | Routes to | Components served |
|---|---|---|
| `/eds/...` | `*.aem.live` (EDS edge) | `feature-banner` and other EDS-rendered blocks |
| `/sites/...` | AEM publish tier (Dispatcher) | `promocard` (HTL) and `producttile` (React island) |

How exactly you set this up is CDN-specific — the principle is the same: rewrite
the `Host` header to the EDS edge for EDS paths, and to the AEM publish
Dispatcher for everything else. Ask your platform team; this is not configured
in this repo.

---

## 11. Troubleshooting cheat sheet

| Symptom | Likely cause | Fix |
|---|---|---|
| `git push` succeeds but `aem.page` shows old content | Code Sync app is not installed on the repo | Section 2 |
| 404 on `aem.page` for a path that exists in AEM | `paths.json` does not cover that path, or `fstab.yaml` placeholders not replaced | Sections 3 + 4 |
| Block JS loads but does not render | Browser console will show a JS error in `decorate()` — usually a missing child element | Inspect the rendered DOM and confirm the authored table layout matches what `decorate` expects |
| UE shows a different field set than what the block uses | The two `component-models.json` copies have drifted | Section 6, run the diff guard |
| `aem up` 401/403 | Not logged in to IMS, or IMS user missing content read | Re-login in the browser tab the cli opens |
| Authored field changes in UE don't show on `aem.page` | Browser hit the live cache | Use `aem.page` not `aem.live` for fresh content; or invalidate the live URL |

---

## 12. What lives where (quick reference)

| Concern | File | Section above |
|---|---|---|
| Where EDS pulls content from | `fstab.yaml` | 3 |
| Which AEM paths map to which URLs | `paths.json` | 4 |
| Site-wide head/markup | `head.html` | 5 |
| Global CSS | `styles/styles.css`, `styles/fonts.css` | 5 |
| A block's behavior | `blocks/<name>/<name>.js` | 7 |
| A block's styles | `blocks/<name>/<name>.css` | 7 |
| UE component catalog | `component-definition.json` (+ AEM mirror) | 6 |
| UE field shape | `component-models.json` (+ AEM mirror) | 6 |
| What goes inside what | `component-filters.json` (+ AEM mirror) | 6 |
