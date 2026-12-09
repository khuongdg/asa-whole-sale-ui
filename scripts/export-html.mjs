import fs from 'node:fs';
import path from 'node:path';

const distAssets = path.join(process.cwd(), 'dist', 'assets');
const cssFile = fs.readdirSync(distAssets).find((f) => f.endsWith('.css'));
const jsFile = fs.readdirSync(distAssets).find((f) => f.endsWith('.js'));

if (!cssFile || !jsFile) {
  throw new Error('Missing built CSS or JS in dist/assets. Run "npm run build" first.');
}

const css = fs.readFileSync(path.join(distAssets, cssFile), 'utf8');
const js = fs.readFileSync(path.join(distAssets, jsFile), 'utf8');

const html = `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>ERP Kho Vận · Chuyến xe, Bán hàng &amp; Thanh toán</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
    <style>${css}</style>
  </head>
  <body class="bg-[#F8FAFC] text-[#0F172A] antialiased selection:bg-[#EFF6FF] selection:text-[#1D4ED8]">
    <div id="root"></div>
    <script>${js}</script>
  </body>
</html>
`;

const outPath = path.join(process.cwd(), 'erp-demo.html');
fs.writeFileSync(outPath, html, 'utf8');
console.log(`Exported ${outPath} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);

