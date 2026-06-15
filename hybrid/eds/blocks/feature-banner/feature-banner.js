export default function decorate(block) {
  const [eyebrowEl, titleEl, imageEl, ctaEl] = block.children;
  block.classList.add('feature-banner');

  const eyebrow = eyebrowEl?.textContent?.trim();
  const title = titleEl?.textContent?.trim();
  const img = imageEl?.querySelector('img');
  const ctaLink = ctaEl?.querySelector('a');

  block.innerHTML = `
    <div class="feature-banner__bg">${img ? img.outerHTML : ''}</div>
    <div class="feature-banner__content">
      ${eyebrow ? `<span class="feature-banner__eyebrow">${eyebrow}</span>` : ''}
      ${title ? `<h2 class="feature-banner__title">${title}</h2>` : ''}
      ${ctaLink ? `<a class="feature-banner__cta" href="${ctaLink.href}">${ctaLink.textContent}</a>` : ''}
    </div>`;
}
