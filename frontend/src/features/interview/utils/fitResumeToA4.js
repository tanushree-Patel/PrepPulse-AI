const PX_PER_MM = 96 / 25.4;
const A4_HEIGHT_PX = 297 * PX_PER_MM;
const TARGET_FILL_HEIGHT = A4_HEIGHT_PX * 0.93;
const LIMIT_HEIGHT = A4_HEIGHT_PX * 0.98;
const MIN_SCALE = 0.75;
const MAX_SCALE = 1.45;
const MAX_TRIM_REMOVALS = 10;

const BASE_LAYOUT_CSS =
  '@page{size:A4;margin:0}html,body{height:auto !important;min-height:0 !important}body{padding:12mm 15mm !important;box-sizing:border-box}';

const buildCssVarStyleBody = (scale) => {
  const s = Number(scale.toFixed(4));
  return `${BASE_LAYOUT_CSS}:root{--s:${s}}html,body{font-size:calc(11.5px * var(--s));line-height:calc(1.55 * var(--s))}h1{font-size:calc(20px * var(--s));margin:0 0 calc(4px * var(--s))}h2{font-size:calc(12.5px * var(--s));margin:calc(20px * var(--s)) 0 calc(8px * var(--s))}p{margin:calc(4px * var(--s)) 0 calc(5px * var(--s))}ul{margin:calc(5px * var(--s)) 0}li{margin:calc(5px * var(--s)) 0}section{margin-bottom:calc(14px * var(--s))}`;
};

const stripExistingAutoFit = (html) =>
  html.replace(/<style\b[^>]*id=["']auto-fit["'][^>]*>[\s\S]*?<\/style>/gi, '');

const injectAutoFitStyle = (html, styleBody) => {
  const styleTag = `<style id="auto-fit">${styleBody}</style>`;
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, `${styleTag}</head>`);
  }
  return `${styleTag}${html}`;
};

const pickSectionToTrim = (doc) => {
  const sections = Array.from(doc.querySelectorAll('section')).filter(
    (sec) => sec.querySelectorAll('li').length > 1
  );
  if (sections.length === 0) return null;

  const prioritized = sections.filter((sec) => sec.hasAttribute('data-priority'));
  if (prioritized.length > 0) {
    return prioritized.reduce((worst, current) => {
      const worstPriority = Number(worst.getAttribute('data-priority')) || 0;
      const currentPriority = Number(current.getAttribute('data-priority')) || 0;
      return currentPriority >= worstPriority ? current : worst;
    });
  }

  return sections[sections.length - 1];
};

const measureBodyHeight = (doc) => {
  const rect = doc.body?.getBoundingClientRect();
  return rect ? rect.height : 0;
};

export const fitResumeToA4 = async (rawHtml, options = {}) => {
  if (!rawHtml || typeof document === 'undefined') return rawHtml;

  const { widthPx } = options;
  const cleanHtml = stripExistingAutoFit(rawHtml);

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-9999px';
  iframe.style.top = '0';
  iframe.style.width = widthPx && widthPx > 0 ? `${widthPx}px` : '210mm';
  iframe.style.height = '1px';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  try {
    await new Promise((resolve) => {
      iframe.addEventListener('load', resolve, { once: true });
      iframe.srcdoc = cleanHtml;
    });

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc || !doc.documentElement || !doc.body) return cleanHtml;

    const layoutStyleEl = doc.createElement('style');
    layoutStyleEl.id = 'auto-fit-layout-temp';
    layoutStyleEl.textContent = BASE_LAYOUT_CSS;
    (doc.head || doc.documentElement).appendChild(layoutStyleEl);

    if (doc.fonts?.ready) {
      await doc.fonts.ready;
    }

    const measured = measureBodyHeight(doc);
    if (!measured) return cleanHtml;

    let scale = 1;
    if (measured < TARGET_FILL_HEIGHT) {
      scale = Math.min(MAX_SCALE, TARGET_FILL_HEIGHT / measured);
    } else if (measured > LIMIT_HEIGHT) {
      scale = Math.max(MIN_SCALE, LIMIT_HEIGHT / measured);
    }

    let useCssVars = false;
    let newHeight = measured;
    let tempStyleEl = null;

    if (scale !== 1) {
      doc.documentElement.style.zoom = String(scale);
      newHeight = measureBodyHeight(doc);

      if (Math.abs(newHeight - measured) < 0.5) {
        useCssVars = true;
        doc.documentElement.style.zoom = '';
        tempStyleEl = doc.createElement('style');
        tempStyleEl.id = 'auto-fit-temp';
        tempStyleEl.textContent = buildCssVarStyleBody(scale);
        (doc.head || doc.documentElement).appendChild(tempStyleEl);
        newHeight = measureBodyHeight(doc);
      }

      if (newHeight > LIMIT_HEIGHT) {
        scale = Math.max(MIN_SCALE, scale * (LIMIT_HEIGHT / newHeight));
        if (useCssVars && tempStyleEl) {
          tempStyleEl.textContent = buildCssVarStyleBody(scale);
        } else {
          doc.documentElement.style.zoom = String(scale);
        }
        newHeight = measureBodyHeight(doc);
      }
    }

    let trimmed = false;
    if (newHeight > LIMIT_HEIGHT && scale <= MIN_SCALE) {
      for (let i = 0; i < MAX_TRIM_REMOVALS && newHeight > LIMIT_HEIGHT; i++) {
        const targetSection = pickSectionToTrim(doc);
        if (!targetSection) break;
        const bullets = targetSection.querySelectorAll('li');
        if (bullets.length <= 1) break;
        bullets[bullets.length - 1].remove();
        trimmed = true;
        newHeight = measureBodyHeight(doc);
      }
    }

    console.log('[fitResumeToA4]', {
      measured: Math.round(measured * 100) / 100,
      target: Math.round(TARGET_FILL_HEIGHT * 100) / 100,
      limit: Math.round(LIMIT_HEIGHT * 100) / 100,
      scale: Number(scale.toFixed(4)),
      newHeight: Math.round(newHeight * 100) / 100,
      useCssVars,
      trimmed
    });

    let outputHtml = cleanHtml;
    if (trimmed && doc.body) {
      if (/<body[^>]*>[\s\S]*<\/body>/i.test(cleanHtml)) {
        outputHtml = cleanHtml.replace(
          /(<body[^>]*>)[\s\S]*(<\/body>)/i,
          `$1${doc.body.innerHTML}$2`
        );
      } else {
        outputHtml = doc.documentElement.outerHTML;
      }
    }

    const styleBody = useCssVars
      ? buildCssVarStyleBody(scale)
      : `${BASE_LAYOUT_CSS}html{zoom:${Number(scale.toFixed(4))}}`;

    return injectAutoFitStyle(outputHtml, styleBody);
  } finally {
    iframe.remove();
  }
};
