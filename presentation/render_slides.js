const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

async function renderIndividualSlides() {
  const htmlPath = path.join(__dirname, 'slides.html');
  const fullHtml = fs.readFileSync(htmlPath, 'utf8');

  // Split slides by <div class="slide
  const parts = fullHtml.split(/(?=<div class="slide)/g);
  const header = fullHtml.substring(0, fullHtml.indexOf('<div class="slide'));
  const footer = '</body></html>';

  const slidesOnly = parts.filter((p) => p.startsWith('<div class="slide'));
  console.log(`Found ${slidesOnly.length} slides to screenshot.`);

  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

  for (let i = 0; i < slidesOnly.length; i++) {
    const slideIdx = i + 1;
    const slideHtml = `${header}\n${slidesOnly[i]}\n${footer}`;
    const singleSlidePath = path.join(__dirname, `temp_slide_${slideIdx}.html`);
    const pngPath = path.join(__dirname, `slide_${slideIdx}.png`);

    fs.writeFileSync(singleSlidePath, slideHtml, 'utf8');

    const fileUrl = `file:///${singleSlidePath.replace(/\\/g, '/')}`;
    const cmd = `"${chromePath}" --headless --disable-gpu --window-size=1600,900 --screenshot="${pngPath}" "${fileUrl}"`;
    try {
      execSync(cmd, { stdio: 'pipe' });
      console.log(`Rendered slide_${slideIdx}.png`);
    } catch (err) {
      console.warn(`Error rendering slide ${slideIdx}:`, err.message);
    } finally {
      if (fs.existsSync(singleSlidePath)) fs.unlinkSync(singleSlidePath);
    }
  }
}

if (require.main === module) {
  renderIndividualSlides();
}

module.exports = { renderIndividualSlides };
