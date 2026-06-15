# Content Authoring Guide — Universal Editor

This guide is for **content authors** working on the Hybrid Demo project. You will use
**Universal Editor (UE)** to author all three component types — the HTL `Promo Card`,
the SPA `Product Tile`, and the EDS `Feature Banner` — from a single editing surface,
even though each one is delivered by a different runtime.

You do not need to know which renderer powers a component. UE shows them all the same
way. The only behavioural differences you will notice are at preview/publish time, and
they are called out at the end of each section below.

---

## 1. Before you start

### Access you need
- An Adobe IMS user that has been granted access to the AEM as a Cloud Service
  program and the Universal Editor product profile.
- Author entitlement to `/content/hybrid/...` in the AEM Author environment.
- For the **EDS surface**: read access to the GitHub repo and the published
  `*.aem.page` / `*.aem.live` domains (no write access required — you publish via UE,
  not via Git).

### Browser
Use a current Chrome, Edge, or Safari. The editor needs cookies/localStorage and a
secure context (HTTPS). Disable strict ad/script blockers for `experience.adobe.com`.

### Where to open the editor
There are two entry points:

| Where you start | What you do | What URL you end up on |
|---|---|---|
| **Sites console** (`experience.adobe.com/#/aem/sites`) | Browse to your page → click **Edit** | UE opens automatically with the page loaded |
| **Direct URL** | Open a UE URL pointing at an authored page | `https://experience.adobe.com/#/aem/editor/canvas/<host>/content/hybrid/<locale>/<page>.html` |

For local SDK development, the direct URL looks like:
`https://experience.adobe.com/#/aem/editor/canvas/localhost:8443/content/hybrid/us/en/home.html`
(Developers will hand this URL to you; you should not have to construct it.)

---

## 2. The Universal Editor — a quick tour

When the editor loads you see four areas:

```
 ┌──────────────────────────────────────────────────────────────────────┐
 │  Top bar:  page title · Preview · Publish · undo/redo · viewport     │
 ├──────────────┬───────────────────────────────────────┬───────────────┤
 │              │                                       │               │
 │  Left rail   │              Canvas                   │  Right rail   │
 │  Components  │     (your page exactly as it will     │   Properties  │
 │   browser    │      render — content is editable     │     panel     │
 │              │      directly in place)               │               │
 │              │                                       │               │
 └──────────────┴───────────────────────────────────────┴───────────────┘
```

- **Components (left rail)** — a tree of components you are allowed to drop. Our
  three custom components live under the group **Hybrid Custom**.
- **Canvas (centre)** — the live page. Click anything to select it. Selected items
  are highlighted with a blue outline.
- **Properties (right rail)** — fields for the selected component. Edits here save
  automatically; you do not need a Save button.

### How saving works
There is **no "save" button**. Every change you make — typing in the canvas, picking
an asset, changing a field — is written back to the JCR within a second or two.
Watch the small status indicator in the top bar: a spinner means "saving", a check
means "saved".

### How undo works
The top-bar undo arrow rolls back the last change. UE keeps a per-session history;
once you close the tab, undo history is lost (the saved content remains, of course).

### How preview/publish works
Preview and Publish are **per page**, not per component. From the top bar:
- **Preview** opens the same page on the preview tier so you can validate before
  going live.
- **Publish** promotes the page to the live tier.

The publish target differs by component type (see [Section 6](#6-publishing-and-preview-differences-by-component)).

---

## 3. Adding a component to the page

Two ways to add a component:

**Option A — drag from the component browser**
1. In the left rail, expand **Hybrid Custom**.
2. Drag **Promo Card**, **Product Tile**, or **Feature Banner** onto the page.
3. A drop indicator shows where the new component will land.
4. Release. The component appears with placeholder copy.

**Option B — use the in-place insertion point**
1. Hover the canvas where you want a new component. A small **+** button appears
   between existing components.
2. Click the **+**, then pick the component from the menu.

Both routes are equivalent.

### What the "containers" let in
A given parent container only accepts certain children. The Hybrid project lets you
drop **Promo Card**, **Product Tile**, and **Feature Banner** into the main content
container of any standard page. If a drop is not allowed, the drop indicator turns
red and the component is not inserted.

---

## 4. Editing fields

UE supports two editing modes that work side-by-side:

### Inline editing (in the canvas)
- **Click** any highlighted text element to enter edit mode and type directly.
- **Double-click** an image to open the asset picker for that image.
- **Right-click** (or use the kebab on the selection toolbar) for component-level
  actions: move up/down, delete, duplicate.

### Properties panel (right rail)
- Every field for the selected component is shown here, including ones you cannot
  edit inline (links, rich-text formatting, references to DAM assets).
- Field types you will see:
  - **Text** — short single-line strings.
  - **Rich text** — multi-line with bold/italic/list/link controls.
  - **Reference** — DAM asset picker for images.
  - **AEM content** — page picker for internal links.

### What "Esc" and clicking-away do
- Clicking away from a selection saves your in-progress edit.
- `Esc` cancels an in-progress inline edit and reverts to the last saved value.

---

## 5. Authoring each component

The three components look like ordinary blocks. **You do not need to know which is
HTL, SPA, or EDS.** This section lists what each one offers so you can author with
confidence.

### 5.1 Promo Card (HTL)
A server-rendered card for marketing teases.

| Field | Type | Purpose |
|---|---|---|
| Title | Text | Big headline. Keep under ~60 chars. |
| Description | Rich text | Body copy. Bold/italic/lists/links allowed. |
| CTA text | Text | The button label, e.g. "Learn more". |
| CTA link | AEM content | The internal page the button goes to. Use the page picker; do not paste raw paths. |
| Image | Reference | The card image. Pick from `/content/dam/hybrid/...`. |

**How to author**:
1. Drop a **Promo Card** onto the page.
2. Click the title in the canvas → type your headline.
3. Click the description → use the floating toolbar to format.
4. In the right rail, set **CTA text** and pick a page for **CTA link**.
5. Double-click the image area, pick an asset from DAM.

**Preview**: changes show in **Preview** mode immediately on the AEM publish tier.

### 5.2 Product Tile (SPA / React island)
A React-rendered tile that mounts inside the page after load. From your perspective
it edits identically to the other components — you will not notice it is React.

| Field | Type | Purpose |
|---|---|---|
| SKU | Text | Product code. Optional. |
| Name | Text | Product display name. |
| Price | Text | Display price (string, including currency symbol if you want one). |

**How to author**:
1. Drop a **Product Tile** onto the page.
2. Use the right rail to fill SKU, Name, Price. (Inline editing also works for these.)

**One thing to expect**: when you change a field, the tile re-renders **without
a full page reload**. You may briefly see the tile flicker as the React island
re-mounts. This is normal and only happens in the editor.

**Preview**: changes show in **Preview** on the AEM publish tier, same as Promo Card.

### 5.3 Feature Banner (EDS)
A full-bleed banner delivered by Edge Delivery Services.

| Field | Type | Purpose |
|---|---|---|
| Eyebrow | Text | Small label above the title (e.g. "New"). |
| Title | Text | Banner headline. |
| Background image | Reference | DAM asset shown behind the content. Pick a wide landscape image. |
| CTA text | Text | Button label. |
| CTA link | AEM content | Internal page for the button. |

**How to author**:
1. Drop a **Feature Banner** onto the page.
2. Pick a wide background image (≥ 1600 px wide is ideal).
3. Fill the eyebrow, title, CTA text, and CTA link.

**Preview**: this is where Feature Banner differs from the other two.
- **In UE**: you see a reasonable preview rendered server-side by the AEM author.
- **On preview/live**: the page is delivered through `*.aem.page` / `*.aem.live`,
  not through the AEM publish tier. Use the **Preview** button as usual; UE knows to
  route you to the correct surface.

---

## 6. Publishing and preview differences by component

Even though authoring is unified, *delivery* is not. Keep this table in mind when
QA-ing a page:

| Component | Author preview comes from | Live page is served by |
|---|---|---|
| Promo Card (HTL) | AEM author render | AEM publish tier (`hybrid` site domain) |
| Product Tile (SPA) | AEM author render + React mount | AEM publish tier (page + React island) |
| Feature Banner (EDS) | AEM author render (placeholder) | EDS edge (`*.aem.live`) |

A single page can mix all three. The Promo Card and Product Tile on that page are
served from the AEM publish tier; the Feature Banner is served from EDS. The CDN
in front of your site routes the request to whichever tier owns the URL path.

**Publish order**: when a page is mixed, hit **Publish** once. The platform takes
care of pushing changes to both the AEM publish tier and the EDS edge.

---

## 7. Common situations

### "My edits don't save"
1. Check the top-bar status — is it stuck on the spinner?
2. Look at the bottom of the right rail for a red field-level error
   (e.g. an invalid URL in CTA link).
3. Try a hard reload (`Cmd/Ctrl + Shift + R`). The editor sometimes loses the
   connection to AEM; reloading restores it.
4. If the field is greyed out, the page may be locked by another author or in a
   workflow. Ask your admin to check.

### "I can't find a component in the rail"
- Make sure you are inside a container that allows it. The component browser
  only lists components that are valid where you currently have focus.
- Use the search box at the top of the left rail (type "promo", "tile", or
  "banner").

### "The image won't show up"
- Confirm the asset is published. If you uploaded an image to DAM yesterday but
  never published the asset, it will appear in the author preview but **not** on
  the live page. Publish the asset (DAM → select → **Publish**), then republish
  the page.

### "I changed the page but the EDS surface looks stale"
EDS uses an aggressive edge cache. After publish, the new content propagates within
a minute or two. If you need to force it, use the **Preview** entry point — it
bypasses the live cache.

### "I want to move a component but it jumps somewhere unexpected"
Use the right-rail breadcrumbs at the top of the property panel to verify the
parent container you are inside. Drag with the canvas zoomed out to 75–90%; it
makes drop targets more visible.

---

## 8. Glossary

- **Universal Editor (UE)** — the in-context, WYSIWYG authoring app at
  `experience.adobe.com/#/aem/editor`. It edits content for *any* runtime.
- **HTL** — HTML Template Language. Server-rendered by AEM. Promo Card uses HTL.
- **SPA / React island** — a small React micro-app embedded inside an AEM page.
  Product Tile is one. From an authoring perspective it behaves like any other
  component.
- **EDS** — Edge Delivery Services. A separate delivery path served from the edge
  (`*.aem.live` / `*.aem.page`). Feature Banner uses EDS.
- **JCR** — the content repository where AEM persists what you author. You do not
  interact with it directly; UE writes to it for you.
- **DAM** — Digital Asset Management at `/content/dam/...`. All images and downloads
  come from here.
- **Container** — a region of the page that accepts child components. The main
  body of every Hybrid page is one.

---

## 9. Quick reference cheat sheet

| Goal | Action |
|---|---|
| Add a component | Drag from left rail **or** click the **+** between components |
| Edit text in place | Click → type → click away |
| Edit a link | Right rail → AEM content field → page picker |
| Pick an image | Double-click the image **or** right rail reference field |
| Reorder a component | Select → use up/down handles on the selection toolbar |
| Delete a component | Select → trash icon on the selection toolbar |
| Undo | Top-bar arrow (session-scoped) |
| Preview the page | Top-bar **Preview** |
| Publish the page | Top-bar **Publish** |

That's the whole loop. If something behaves differently from this guide, capture a
screenshot and the page URL and ping the platform team.
