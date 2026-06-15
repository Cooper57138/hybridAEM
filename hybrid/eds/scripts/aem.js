/*
 * Minimal AEM EDS runtime helpers used by scripts.js.
 * For production deployments the official boilerplate from
 * https://github.com/adobe/aem-boilerplate/blob/main/scripts/aem.js
 * should replace this file. The pieces below are enough to decorate
 * blocks like feature-banner on a code-synced EDS site.
 */

export function toClassName(name) {
  return typeof name === 'string'
    ? name.toLowerCase().replace(/[^0-9a-z]/gi, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')
    : '';
}

export function readBlockConfig(block) {
  const config = {};
  block.querySelectorAll(':scope > div').forEach((row) => {
    if (row.children) {
      const cols = [...row.children];
      if (cols[1]) {
        const col = cols[1];
        const name = toClassName(cols[0].textContent);
        let value = '';
        if (col.querySelector('a')) {
          const as = [...col.querySelectorAll('a')];
          value = as.length === 1 ? as[0].href : as.map((a) => a.href);
        } else if (col.querySelector('img')) {
          const imgs = [...col.querySelectorAll('img')];
          value = imgs.length === 1 ? imgs[0].src : imgs.map((img) => img.src);
        } else if (col.querySelector('p')) {
          const ps = [...col.querySelectorAll('p')];
          value = ps.length === 1 ? ps[0].textContent : ps.map((p) => p.textContent);
        } else {
          value = row.children[1].textContent;
        }
        config[name] = value;
      }
    }
  });
  return config;
}

export async function loadBlock(block) {
  const status = block.dataset.blockStatus;
  if (status !== 'loading' && status !== 'loaded') {
    block.dataset.blockStatus = 'loading';
    const blockName = block.dataset.blockName;
    try {
      const cssLoaded = new Promise((resolve) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = `/blocks/${blockName}/${blockName}.css`;
        link.onload = resolve;
        link.onerror = resolve;
        document.head.appendChild(link);
      });
      const decorationComplete = new Promise((resolve) => {
        (async () => {
          try {
            const mod = await import(`/blocks/${blockName}/${blockName}.js`);
            if (mod.default) {
              await mod.default(block);
            }
          } catch (err) {
            // eslint-disable-next-line no-console
            console.log(`failed to load block ${blockName}`, err);
          }
          resolve();
        })();
      });
      await Promise.all([cssLoaded, decorationComplete]);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.log(`failed to load block ${blockName}`, err);
    }
    block.dataset.blockStatus = 'loaded';
  }
  return block;
}

export function decorateBlock(block) {
  const shortBlockName = block.classList[0];
  if (shortBlockName) {
    block.classList.add('block');
    block.dataset.blockName = shortBlockName;
    block.dataset.blockStatus = 'initialized';
  }
}

export function decorateBlocks(main) {
  main.querySelectorAll('div.section > div > div').forEach(decorateBlock);
}

export function decorateSections(main) {
  main.querySelectorAll(':scope > div').forEach((section) => {
    section.classList.add('section');
  });
}

export async function loadBlocks(main) {
  const blocks = [...main.querySelectorAll('div.block')];
  // eslint-disable-next-line no-restricted-syntax
  for (const block of blocks) {
    // eslint-disable-next-line no-await-in-loop
    await loadBlock(block);
  }
}
