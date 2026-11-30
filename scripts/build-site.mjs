import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const output = path.join(root, 'dist');
const files = (await readdir(root)).filter(file => file.endsWith('.html'));
const grid = await readFile(path.join(root, 'src/product-grid.html'), 'utf8');
const footer = await readFile(path.join(root, 'src/site-footer.html'), 'utf8');
const pages = {};
const scripts = (await readdir(path.join(root, 'js'))).filter(file => file.endsWith('.js')).sort();
const hash = createHash('sha256');
for (const file of [...files, ...scripts.map(file => 'js/' + file), 'src/app.mjs', 'src/product-grid.html', 'package-lock.json', 'scripts/build-site.mjs']) {
  hash.update(await readFile(path.join(root, file)));
}
hash.update(footer);
const version = '?v=' + hash.digest('hex').slice(0, 12);

await mkdir(output, { recursive: true });
await Promise.all(['css', 'fonts', 'images', 'js'].map(directory =>
  cp(path.join(root, directory), path.join(output, directory), { recursive: true })
));
const bootstrapCss = await readFile(path.join(root, 'node_modules/bootstrap/dist/css/bootstrap.min.css'), 'utf8');
await writeFile(path.join(output, 'css/bootstrap.min.css'),
  bootstrapCss.replace(/\/\*# sourceMappingURL=[^*]*\*\/\s*$/, '\n'));

const initialScripts = ['data', 'state', 'administrative-data', 'address']
  .map(name => '<script defer src="js/' + name + '.js' + version + '"></script>').join('\n  ');

function bootstrapControls(markup) {
  return markup.replace(/<(input|select|textarea|button)\b([^>]*?)>/g, (tag, element, attributes) => {
    const cssClass = element === 'button' ? 'btn btn-success'
      : element === 'select' ? 'form-select'
      : /type="(?:checkbox|radio)"/.test(attributes) ? 'form-check-input'
      : /type="hidden"/.test(attributes) ? '' : 'form-control';
    if (!cssClass) return tag;
    const className = attributes.includes('secondary') ? cssClass.replace('btn-success', 'btn-outline-success') : cssClass;
    const updated = /\sclass="/.test(attributes)
      ? attributes.replace(/\sclass="/, ' class="' + className + ' ')
      : ' class="' + className + '"' + attributes;
    return '<' + element + updated + '>';
  });
}

for (const file of files) {
  const page = path.basename(file, '.html');
  const html = (await readFile(path.join(root, file), 'utf8')).replace(/^\uFEFF/, '');
  const [, head, bodyAttributes, body] = html.match(/^([\s\S]*?)<body([^>]*)>([\s\S]*?)<\/body>\s*<\/html>\s*$/i);
  const notice = body.match(/<noscript>[\s\S]*?<\/noscript>/)?.[0] ??
    '<noscript><p class="container py-4">Vui lòng bật JavaScript để sử dụng Vườn Sớm.</p></noscript>';
  pages[page] = bootstrapControls(body.replace('<!-- site-footer -->', () => footer.trimEnd())
    .replace(/<noscript>[\s\S]*?<\/noscript>/g, '')
    .replace(/@(?!for\s*\(|if\s*\(|else\b)/g, '&#64;') + grid);

  const headWithoutScripts = head.replace(/^\s*<script[^>]*><\/script>/gm, '');
  const shell = headWithoutScripts.replace('</head>', [
    '  ' + initialScripts,
    '  <script type="module" src="app.js' + version + '"></script>',
    '</head>'
  ].join('\n')).replace(/<link rel="stylesheet"|<\/head>/, match =>
    '  <link rel="stylesheet" href="css/bootstrap.min.css">\n  ' + match
  );
  await writeFile(path.join(output, file), shell + '<body' + bodyAttributes + ' data-page="' + page +
    '">' + notice + '<vuon-som></vuon-som></body>\n</html>\n');
}

await build({
  absWorkingDir: root,
  entryPoints: ['src/app.mjs'],
  outfile: path.join(output, 'app.js'),
  bundle: true,
  minify: true,
  format: 'esm',
  target: ['es2022'],
  define: { ngDevMode: 'false' },
  plugins: [{
    name: 'storefront-templates',
    setup(builder) {
      builder.onResolve({ filter: /^\.\/pages\.generated\.js$/ }, () =>
        ({ path: 'pages', namespace: 'storefront' }));
      builder.onLoad({ filter: /^pages$/, namespace: 'storefront' }, () =>
        ({ contents: 'export const pages = ' + JSON.stringify(pages), loader: 'js' }));
    }
  }]
});
