const fs = require('node:fs');
const path = require('node:path');

const projectDir = path.resolve(__dirname, '..');
const templatePath = path.join(projectDir, 'index.template.html');
const outputPath = path.join(projectDir, 'dist', 'operating-hours.html');
const cssPath = path.join(projectDir, 'dist', 'all.css');
const jsPath = path.join(projectDir, 'dist', 'all.js');

const { version } = require(path.join(projectDir, 'package.json'));
const template = fs.readFileSync(templatePath, 'utf8');
const css = fs.readFileSync(cssPath, 'utf8');
const js = fs.readFileSync(jsPath, 'utf8');

// Escape closing tags so bundled strings/comments cannot terminate HTML elements.
const escapedCss = css.replace(/<\/style/gi, '<\\/style');
const escapedJs = js.replace(/<\/script/gi, '<\\/script');

const cssLink = /<link\s+rel=["']stylesheet["']\s+href=["']dist\/all\.css["']\s*\/?\s*>/;
const jsTag = /<script\s+src=["']dist\/all\.js["']\s+defer\s*><\/script>/;
if (!cssLink.test(template) || !jsTag.test(template)) {
  throw new Error('Expected dist/all.css and dist/all.js references in index.template.html');
}
const html = template
  .replace('__APPLICATION_VERSION__', () => version)
  .replace(cssLink, () => `<style>\n${escapedCss}\n</style>`)
  .replace(jsTag, () => `<script>\n${escapedJs}\n</script>`);

fs.writeFileSync(outputPath, html);
console.log(`Created ${outputPath} (${Buffer.byteLength(html)} bytes)`);
