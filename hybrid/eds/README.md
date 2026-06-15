# EDS surface

This folder is the **Edge Delivery Services** surface for the Hybrid project. It is
**not** a Maven module — it is meant to be pushed to the root of a separate GitHub
repo that has the **AEM Code Sync** GitHub App installed on it.

## Deploy

1. Initialize this folder as the root of an EDS repo (`git init`, push to GitHub),
   or copy the contents into the repo root of an existing EDS repo.
2. Install the AEM Code Sync GitHub App on that repo.
3. Edit `fstab.yaml` and replace `<PROGRAM>`, `<ENV>`, `<owner>`, `<repo>` with
   the values for your AEM as a Cloud Service author + the GitHub coordinates.
4. Preview pages at `https://main--<repo>--<owner>.aem.page/...`.

The `component-*.json` files at this level are the UE registry for the EDS
surface; keep them in sync with their twins under
`ui.apps/src/main/content/jcr_root/apps/hybrid/universal-editor/`.
