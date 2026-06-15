import { createRoot } from 'react-dom/client';
import ProductTile from './ProductTile';

const roots = new WeakMap();

function mountAll() {
  document.querySelectorAll('[data-react-island="ProductTile"]').forEach((el) => {
    const props = JSON.parse(el.getAttribute('data-props') || '{}');
    let root = roots.get(el);
    if (!root) {
      root = createRoot(el);
      roots.set(el, root);
    }
    root.render(<ProductTile {...props} />);
    el.dataset.mounted = '1';
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountAll);
} else {
  mountAll();
}

document.addEventListener('aue:content-patch', () => { mountAll(); });
