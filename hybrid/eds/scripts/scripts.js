import {
  decorateBlocks,
  decorateSections,
  loadBlocks,
} from './aem.js';

function decorateMain(main) {
  decorateSections(main);
  decorateBlocks(main);
}

async function loadPage() {
  const main = document.querySelector('main');
  if (!main) return;
  decorateMain(main);
  await loadBlocks(main);
  document.body.classList.add('appear');
}

loadPage();
