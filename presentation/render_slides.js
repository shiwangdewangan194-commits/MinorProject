const fs = require('fs');
const path = require('path');

async function renderIndividualSlides() {
  const htmlPath = path.join(__dirname, 'slides.html');
  const fullHtml = fs.readFileSync(htmlPath, 'utf8');

  const parts = fullHtml.split(/(?=<div class="slide)/g);
  const header = fullHtml.substring(0, fullHtml.indexOf('<div class="slide'));
  const footer = '</body></html>';

  const slidesOnly = parts.filter((p) => p.startsWith('<div class="slide'));
  console.log(`Found ${slidesOnly.length} slides to screenshot.`);

  const { chromium } = require('../node_modules/playwright');
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--disable-gpu', '--no-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: 1536, height: 864 } });

  try {
    for (let i = 0; i < slidesOnly.length; i++) {
      const slideIdx = i + 1;
      const slideHtml = `${header}\n${slidesOnly[i]}\n${footer}`;
      const singleSlidePath = path.join(__dirname, `temp_slide_${slideIdx}.html`);
      const pngPath = path.join(__dirname, `slide_${slideIdx}.png`);

      fs.writeFileSync(singleSlidePath, slideHtml, 'utf8');
      await page.goto(`file:///${singleSlidePath.replace(/\\/g, '/')}`, { waitUntil: 'load' });
      const overflow = await page.evaluate(() => {
        const el = document.querySelector('.slide');
        return el ? { scrollH: el.scrollHeight, clientH: el.clientHeight, overflow: el.scrollHeight > el.clientHeight + 2 } : null;
      });
      await page.screenshot({ path: pngPath });
      console.log(`Rendered slide_${slideIdx}.png (overflow=${overflow?.overflow}, h=${overflow?.scrollH}/${overflow?.clientH})`);
      if (fs.existsSync(singleSlidePath)) fs.unlinkSync(singleSlidePath);
    }
  } finally {
    await browser.close();
  }
}

if (require.main === module) {
  renderIndividualSlides();
}

module.exports = { renderIndividualSlides };
