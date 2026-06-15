# Hybrid AEM Project — Universal Editor with HTL, SPA & EDS Components

**Build spec for Claude Code.** This document is the single source of truth for scaffolding and implementing the project. Work top to bottom. Each section has explicit file paths and code. Do not skip the architecture notes — they explain *why* three rendering models coexist under one authoring surface.

---

## 0. Goal & architecture

Build **one AEM project** where **Universal Editor (UE)** is the single in-context authoring surface, but content is rendered three different ways:

| Category | Rendering | Custom component to build | UE backend mode |
|---|---|---|---|
| **HTL** | Server-side (Sling Model + HTL) | `promocard` | Headless/instrumented server render |
| **SPA** | Client-side React island, hydrated in the page | `producttile` | Headless ("bring your own app") |
| **EDS** | Edge Delivery Services block (vanilla JS/CSS) | `feature-banner` | Edge Delivery Services |

**Why this is unusual (read this).** EDS and server-rendered AEM Sites are *different delivery pipelines* — EDS serves from `*.aem.live`/`*.aem.page` via a GitHub code-sync bot, while HTL/SPA serve from the AEM publish tier + Dispatcher. Universal Editor is the thing that unifies them: it can author all three because instrumentation (`data-aue-*` + a small set of JSON model files) is rendering-agnostic. We keep all three in **one Git repo** for a coherent demo, but at runtime the EDS surface and the AEM Sites surface are routed separately (in production you'd split traffic at Akamai/CDN by path). Build it as one repo; deploy as two logical surfaces.

```
                         ┌─────────────────────────────┐
                         │   Universal Editor (cloud)  │
                         │  experience.adobe.com/#/aem │
                         └───────────────┬─────────────┘
              instrument + edit via data-aue-* / model JSON
        ┌────────────────────────┬───────────────────────┐
        ▼                        ▼                       ▼
┌───────────────┐      ┌──────────────────┐    ┌──────────────────┐
│ HTL component │      │  SPA component   │    │   EDS block      │
│  promocard    │      │  producttile     │    │ feature-banner   │
│ Sling+HTL SSR │      │ React island CSR │    │ vanilla JS block │
│ AEM publish   │      │ AEM publish      │    │ *.aem.live edge  │
└───────────────┘      └──────────────────┘    └──────────────────┘
```

---

## 1. Prerequisites

- **JDK 11 or 17** (use 17; AEMaaCS SDK supports 11/17, newer SDKs add 21).
- **Maven 3.9+**.
- **Node 20 LTS** + npm.
- **AEM as a Cloud Service SDK** (local Quickstart author on `:4502`) *or* a Cloud sandbox.
- **AEM Project Archetype 56** (current latest on Maven Central — verify with `mvn archetype:generate` resolving `com.adobe.aem:aem-project-archetype:56`).
- For **local UE editing over HTTPS**: `npm i -g local-ssl-proxy` (UE requires HTTPS origins). On a Cloud sandbox this is handled for you.
- For **EDS**: a **GitHub repo** + the **AEM Code Sync** GitHub App installed on it, and the `aem-cli` (`npm i -g @adobe/aem-cli`).

Project identifiers used throughout (change once, consistently):

```
groupId    = com.example
artifactId = hybrid
appId      = hybrid
package    = com.example.hybrid
appTitle   = Hybrid Demo
```

---

## 2. Generate the base project (archetype 56)

The archetype's `frontendModule` is a single choice and `react` forces full SPA-Editor mode (React renders the whole page), which conflicts with server-rendered HTL pages. **Pick `general`** (webpack clientlib build, server-rendered HTL pages) as the base, then add the SPA and EDS pieces manually. This keeps HTL as the default render path and lets SPA be an *island* rather than the whole page.

```bash
mvn -B org.apache.maven.plugins:maven-archetype-plugin:3.2.1:generate \
  -D archetypeGroupId=com.adobe.aem \
  -D archetypeArtifactId=aem-project-archetype \
  -D archetypeVersion=56 \
  -D appTitle="Hybrid Demo" \
  -D appId="hybrid" \
  -D groupId="com.example" \
  -D artifactId="hybrid" \
  -D package="com.example.hybrid" \
  -D version="1.0-SNAPSHOT" \
  -D aemVersion="cloud" \
  -D sdkVersion="latest" \
  -D frontendModule="general" \
  -D includeExamples="n" \
  -D includeDispatcherConfig="y" \
  -D includeFrontendModule="general" \
  -D enableDynamicMedia="n" \
  -D precompiledScripts="y"
```

After generation, confirm the module layout:

```
hybrid/
├── all/                  # container package, aggregates everything
├── core/                 # Java: Sling Models, OSGi services, servlets
├── ui.apps/              # /apps components, clientlibs, configs
├── ui.apps.structure/    # filter for ui.apps
├── ui.config/            # OSGi runmode configs
├── ui.content/           # sample content, templates, /conf
├── ui.frontend/          # webpack clientlib build (general)
├── dispatcher/           # Dispatcher config
└── pom.xml
```

Add two new modules we will create by hand:

```
├── ui.frontend.react/    # NEW — React island app for the SPA component
└── eds/                  # NEW — Edge Delivery Services blocks + UE model files
```

Wire `ui.frontend.react` into the reactor `pom.xml` `<modules>` and have `all/pom.xml` embed its built clientlib. The `eds/` module is **not** a Maven module — it is the EDS Git surface synced separately (Section 6).

---

## 3. Universal Editor wiring (do this before building components)

UE needs three things regardless of render mode: **connection meta tags**, **CORS allowance**, and the **model JSON files** that describe editable components.

### 3.1 Connection meta tags

Add to the page `<head>` (in `ui.apps/.../components/page/customheaderlibs.html`):

```html
<!--/* Universal Editor connection */-->
<meta name="urn:adobe:aue:system:aemconnection"
      content="aem:${request.scheme}://${request.serverName}:${request.serverPort}"/>
<!--/* For LOCAL SDK only (not needed on Cloud): point at the UE service */-->
<sly data-sly-test="${wcmmode.edit || wcmmode.preview}">
  <meta name="urn:adobe:aue:config:service" content="https://localhost:8001"/>
</sly>
```

### 3.2 CORS + referrer (OSGi config in `ui.config`)

`ui.config/src/main/content/jcr_root/apps/hybrid/osgiconfig/config/com.adobe.granite.cors.impl.CORSPolicyImpl~ue.cfg.json`:

```json
{
  "alloworigin": ["https://experience.adobe.com"],
  "alloworiginregexp": [],
  "supportedmethods": ["GET","HEAD","POST","OPTIONS","PUT","DELETE"],
  "supportedheaders": ["Origin","Accept","X-Requested-With","Content-Type","Access-Control-Request-Method","Access-Control-Request-Headers","Authorization"],
  "exposedheaders": [],
  "maxage:Integer": 1800,
  "supportscredentials": true,
  "alloworiginsubdomains": false,
  "allowedpaths": ["/content/hybrid/.*"]
}
```

Also allow the editor as a referrer — `org.apache.sling.engine.impl.SlingMainServlet.config` or the referrer-filter config, adding `experience.adobe.com` to `allow.hosts`.

### 3.3 Model files (shared registry)

UE reads three files. For **server-rendered (HTL/SPA)** components they live under the app; for **EDS** they live at the EDS repo root. Keep them in sync. Create:

`eds/component-definition.json` (and mirror the AEM ones under `ui.apps/.../universal-editor/`):

```json
{
  "groups": [
    {
      "title": "Hybrid Custom",
      "id": "hybrid-custom",
      "components": [
        {
          "title": "Promo Card",
          "id": "promocard",
          "plugins": {
            "xwalk": {
              "page": {
                "resourceType": "hybrid/components/promocard",
                "template": { "title": "Headline", "description": "<p>Body</p>", "ctaText": "Learn more", "ctaLink": "#" }
              }
            }
          }
        },
        {
          "title": "Product Tile",
          "id": "producttile",
          "plugins": { "xwalk": { "page": { "resourceType": "hybrid/components/producttile",
            "template": { "sku": "", "name": "Product name", "price": "0.00" } } } }
        },
        {
          "title": "Feature Banner",
          "id": "feature-banner",
          "plugins": { "xwalk": { "page": { "resourceType": "hybrid/components/feature-banner",
            "template": { "eyebrow": "New", "title": "Feature title", "image": "", "ctaText": "Explore", "ctaLink": "#" } } } }
        }
      ]
    }
  ]
}
```

`component-models.json` (defines the edit fields per component):

```json
[
  {
    "id": "promocard",
    "fields": [
      { "component": "text",      "name": "title",       "label": "Title" },
      { "component": "richtext",  "name": "description",  "label": "Description" },
      { "component": "text",      "name": "ctaText",      "label": "CTA text" },
      { "component": "aem-content","name": "ctaLink",     "label": "CTA link" },
      { "component": "reference", "name": "image",        "label": "Image", "multi": false }
    ]
  },
  {
    "id": "producttile",
    "fields": [
      { "component": "text", "name": "sku",   "label": "SKU" },
      { "component": "text", "name": "name",  "label": "Name" },
      { "component": "text", "name": "price", "label": "Price" }
    ]
  },
  {
    "id": "feature-banner",
    "fields": [
      { "component": "text",      "name": "eyebrow", "label": "Eyebrow" },
      { "component": "text",      "name": "title",   "label": "Title" },
      { "component": "reference", "name": "image",   "label": "Background image" },
      { "component": "text",      "name": "ctaText", "label": "CTA text" },
      { "component": "aem-content","name": "ctaLink","label": "CTA link" }
    ]
  }
]
```

`component-filters.json` (what is allowed inside a container):

```json
[
  { "id": "main", "components": ["promocard", "producttile", "feature-banner"] }
]
```

---

## 4. Component #1 — HTL (`promocard`), server-side

### 4.1 Sling Model — `core/src/main/java/com/example/hybrid/core/models/PromoCard.java`

```java
package com.example.hybrid.core.models;

import org.apache.sling.api.SlingHttpServletRequest;
import org.apache.sling.models.annotations.Model;
import org.apache.sling.models.annotations.DefaultInjectionStrategy;
import org.apache.sling.models.annotations.injectorspecific.ValueMapValue;

@Model(adaptables = SlingHttpServletRequest.class,
       defaultInjectionStrategy = DefaultInjectionStrategy.OPTIONAL)
public class PromoCard {

    @ValueMapValue private String title;
    @ValueMapValue private String description;
    @ValueMapValue private String ctaText;
    @ValueMapValue private String ctaLink;
    @ValueMapValue private String image;

    public String getTitle()       { return title; }
    public String getDescription() { return description; }
    public String getCtaText()     { return ctaText; }
    public String getCtaLink()     { return ctaLink; }
    public String getImage()       { return image; }
    public boolean isEmpty()       { return title == null && description == null; }
}
```

### 4.2 HTL with UE instrumentation — `ui.apps/.../components/promocard/promocard.html`

The `data-aue-*` attributes are what make a *server-rendered* component editable in UE. `resource` = JCR path, `type` per field, `prop` = the property name (must match `component-models.json`).

```html
<sly data-sly-use.card="com.example.hybrid.core.models.PromoCard"/>
<div class="cmp-promocard"
     data-aue-resource="urn:aemconnection:${resource.path}"
     data-aue-type="component"
     data-aue-model="promocard"
     data-aue-label="Promo Card">

  <img class="cmp-promocard__img"
       data-sly-test="${card.image}"
       src="${card.image}" alt="${card.title}"
       data-aue-prop="image" data-aue-type="media" data-aue-label="Image"/>

  <h3 class="cmp-promocard__title"
      data-aue-prop="title" data-aue-type="text" data-aue-label="Title">${card.title}</h3>

  <div class="cmp-promocard__desc"
       data-aue-prop="description" data-aue-type="richtext" data-aue-label="Description">
    ${card.description @ context='html'}
  </div>

  <a class="cmp-promocard__cta" href="${card.ctaLink}"
     data-aue-prop="ctaText" data-aue-type="text" data-aue-label="CTA">${card.ctaText}</a>
</div>
```

### 4.3 Coral dialog (fallback, non-UE editing) — `ui.apps/.../components/promocard/_cq_dialog/.content.xml`

Standard `cq:dialog` with textfield (`title`), richtext (`description`), textfield (`ctaText`), pathfield (`ctaLink`), pathfield/fileupload (`image`). Property names must match the model + `component-models.json`.

### 4.4 `.content.xml` — `ui.apps/.../components/promocard/.content.xml`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<jcr:root xmlns:cq="http://www.day.com/jcr/cq/1.0" xmlns:jcr="http://www.jcp.org/jcr/1.0"
    jcr:primaryType="cq:Component"
    jcr:title="Promo Card"
    componentGroup="Hybrid Demo - Content"/>
```

---

## 5. Component #2 — SPA (`producttile`), React island

A React micro-app mounted into a server-rendered placeholder. The placeholder carries the UE component instrumentation; the React app renders the visuals and reads props from the resource's ValueMap (serialized into a `data-props` attribute or fetched from the page `model.json`).

### 5.1 Placeholder HTL — `ui.apps/.../components/producttile/producttile.html`

```html
<sly data-sly-use.tile="com.example.hybrid.core.models.ProductTile"/>
<div class="cmp-producttile"
     data-aue-resource="urn:aemconnection:${resource.path}"
     data-aue-type="component"
     data-aue-model="producttile"
     data-aue-label="Product Tile"
     data-react-island="ProductTile"
     data-props='{"sku":"${tile.sku @ context='attribute'}","name":"${tile.name @ context='attribute'}","price":"${tile.price @ context='attribute'}"}'>
  <!-- React mounts here; SSR-empty so it is crawlable, hydrated client-side -->
</div>
```

Create a matching `ProductTile.java` Sling Model (same pattern as `PromoCard`, fields `sku`, `name`, `price`) and a `.content.xml` (`componentGroup` "Hybrid Demo - Content").

### 5.2 React app — `ui.frontend.react/src/`

- `ProductTile.jsx`: presentational component taking `{sku, name, price}`.
- `index.js`: a tiny bootstrapper that scans the DOM for `[data-react-island="ProductTile"]`, parses `data-props`, and mounts via `createRoot`. Re-run the scan on UE's `aue:content-patch` event so edits re-render.

```jsx
// index.js
import { createRoot } from 'react-dom/client';
import ProductTile from './ProductTile';

function mountAll() {
  document.querySelectorAll('[data-react-island="ProductTile"]').forEach((el) => {
    if (el.dataset.mounted) return;
    const props = JSON.parse(el.getAttribute('data-props') || '{}');
    createRoot(el).render(<ProductTile {...props} />);
    el.dataset.mounted = '1';
  });
}
document.addEventListener('DOMContentLoaded', mountAll);
// Re-mount after UE writes content back:
document.addEventListener('aue:content-patch', () => { mountAll(); });
```

### 5.3 Build wiring

`ui.frontend.react` uses webpack to emit a clientlib into `ui.apps` (category e.g. `hybrid.react`). The page component must include this clientlib. Add the clientlib to the embed list in `all/pom.xml` (filevault-package-maven-plugin `embeddeds`).

**Note:** This is the "island" pattern, not full SPA Editor. It is the cleanest way to have a React-rendered component coexist with HTL pages under UE. If you instead want true SPA-Editor (React owns the whole page + `.model.json`), that is a different project shape and would replace the HTL base — do not mix the two in one page tree.

---

## 6. Component #3 — EDS (`feature-banner`), Edge Delivery block

EDS blocks are vanilla JS/CSS, decorated client-side from semantic HTML. With **AEM authoring for Edge Delivery Services**, UE edits the block and the `component-*.json` files (Section 3.3) drive the dialog.

### 6.1 EDS surface scaffold

Bootstrap from the AEM boilerplate structure inside `eds/`:

```
eds/
├── blocks/
│   └── feature-banner/
│       ├── feature-banner.js
│       └── feature-banner.css
├── scripts/            # aem.js, scripts.js (from boilerplate)
├── styles/             # styles.css, fonts.css
├── component-definition.json
├── component-models.json
├── component-filters.json
├── fstab.yaml
├── paths.json
└── head.html
```

`fstab.yaml` points at the AEM author content mountpoint:

```yaml
mountpoints:
  /: "https://author-p<PROGRAM>-e<ENV>.adobeaemcloud.com/bin/franklin.delivery/<owner>/<repo>/main"
```

### 6.2 Block — `eds/blocks/feature-banner/feature-banner.js`

```js
export default function decorate(block) {
  const [eyebrowEl, titleEl, imageEl, ctaEl] = block.children;
  block.classList.add('feature-banner');

  const eyebrow = eyebrowEl?.textContent?.trim();
  const title   = titleEl?.textContent?.trim();
  const img      = imageEl?.querySelector('img');
  const ctaLink  = ctaEl?.querySelector('a');

  block.innerHTML = `
    <div class="feature-banner__bg">${img ? img.outerHTML : ''}</div>
    <div class="feature-banner__content">
      ${eyebrow ? `<span class="feature-banner__eyebrow">${eyebrow}</span>` : ''}
      ${title ? `<h2 class="feature-banner__title">${title}</h2>` : ''}
      ${ctaLink ? `<a class="feature-banner__cta" href="${ctaLink.href}">${ctaLink.textContent}</a>` : ''}
    </div>`;
}
```

### 6.3 Style — `eds/blocks/feature-banner/feature-banner.css`

Position the background image, overlay the content, responsive padding. Keep it self-contained (EDS blocks scope their own CSS).

### 6.4 Code-sync

1. Push `eds/` contents to the **root** of a GitHub repo (EDS expects boilerplate at repo root — either make `eds/` the repo root of a separate repo, or use a repo where these paths resolve from root).
2. Install the **AEM Code Sync** GitHub App on that repo.
3. Content authored in AEM (via UE) is delivered through the `franklin.delivery` mountpoint and rendered by the block. Preview on `https://main--<repo>--<owner>.aem.page`.

---

## 7. Build & deploy

```bash
# Build everything and install to local SDK author on :4502
cd hybrid
mvn clean install -PautoInstallSinglePackage

# (EDS surface deploys via git push + code-sync, not Maven)
```

For **local UE over HTTPS** (SDK only):

```bash
local-ssl-proxy --source 8443 --target 4502   # HTTPS author
# download + run the Universal Editor Service, expose on 8001 via proxy if needed
```

Open the editor:

```
https://experience.adobe.com/#/aem/editor/canvas/localhost:8443/content/hybrid/us/en/home.html
```

On a Cloud sandbox, just open the page from the Sites console → **Edit** (it routes into UE automatically once instrumented).

---

## 8. Verification checklist

- [ ] `mvn clean install -PautoInstallSinglePackage` succeeds; package installs.
- [ ] All three components appear in UE's component browser under **Hybrid Custom**.
- [ ] **promocard**: editing title/description/CTA in UE persists to the JCR node and re-renders server-side.
- [ ] **producttile**: React island mounts; editing a field fires `aue:content-patch` and the tile re-renders without full reload.
- [ ] **feature-banner**: authored in UE, delivered via `*.aem.page`, block decorates correctly.
- [ ] CORS: no `experience.adobe.com` origin errors in the browser console.
- [ ] Property names match across Sling Model ↔ HTL `data-aue-prop` ↔ `component-models.json` for every field.

---

## 9. Implementation order (for Claude Code)

1. Run the archetype command (Section 2). Verify build of the vanilla project first.
2. Add UE wiring (Section 3) — meta tags, CORS, model JSON files.
3. Build `promocard` (Section 4), deploy, confirm it edits in UE. **Get one component fully working before moving on.**
4. Add `ui.frontend.react` module + `producttile` (Section 5), wire the clientlib, confirm island mount.
5. Scaffold `eds/` + `feature-banner` (Section 6), set up code-sync.
6. Run the full checklist (Section 8).

**Key constraint to respect:** property names must be identical across the Sling Model getter, the HTL `data-aue-prop`, the dialog field `name`, and the `component-models.json` field `name`. Mismatches are the #1 cause of "edits don't save" in UE.
