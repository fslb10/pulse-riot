import { build } from 'esbuild'
import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8')
const data = (f) => fs.readFileSync(f).toString('base64')
const bundle = await build({
  entryPoints: ['src/main.js'],
  loader: { '.webp': 'dataurl' },
  write: false,
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  legalComments: 'inline',
})
let css = read('src/style.css').replace(/--(cover|portraits):\s*none/g, '--$1:none')
for (let [family, name, weight] of [
  ['Display', 'barlow-condensed', 700],
  ['Display', 'barlow-condensed', 800],
  ['Tech', 'chakra-petch', 700],
  ['Mono', 'ibm-plex-mono', 600],
]) {
  css += `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${data('node_modules/@fontsource/' + name + '/files/' + name + '-latin-' + weight + '-normal.woff2')}) format('woff2')}`
}
for (let im of ['cover', 'portraits'])
  css = css.replaceAll(
    '--' + im + ':none',
    '--' + im + ':url(data:image/webp;base64,' + data('assets/' + im + '.webp') + ')',
  )
const licenses = [
  'three',
  '@fontsource/barlow-condensed',
  '@fontsource/chakra-petch',
  '@fontsource/ibm-plex-mono',
]
  .map((n) => n + '\n' + read('node_modules/' + n + '/LICENSE'))
  .join('\n')
const code = bundle.outputFiles[0].text.replaceAll('</script', '<\\/script')
const html =
  read('src/page.html')
    .replace('/*styles*/', () => css)
    .replace('/*main*/', () => code) +
  '\n<!-- ' +
  licenses.replaceAll('--', '- -') +
  ' -->'
fs.writeFileSync('Pulse Riot.html', html)
fs.mkdirSync('docs', { recursive: true })
fs.writeFileSync('docs/index.html', html)
fs.writeFileSync('docs/.nojekyll', '')
