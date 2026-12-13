/* Compressor de Imagem — smoke test estático (node test-smoke.cjs).
 * Não prova a compressão no navegador (isso é teste do David com uma
 * imagem real); prova estrutura, sintaxe do script, que a lógica de
 * compressão continua a mesma e o padrão visual Casium + espaços. */
'use strict';
const fs = require('fs');
const path = require('path');

const root = __dirname;
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const html = read('index.html');
const iconSvg = read('icon.svg');
const readme = read('README.md');

let passed = 0;
let failed = 0;
function check(name, condition) {
  if (condition) { passed++; console.log(`ok - ${name}`); }
  else { failed++; console.log(`FALHOU - ${name}`); }
}

/* Script: sintaxe válida e lógica de compressão preservada */
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
let syntaxOk = true;
try { new Function(script); } catch { syntaxOk = false; }
check('sintaxe JS válida', syntaxOk);
check('compressão JPEG pela qualidade do slider (lógica original)',
  script.includes("canvas.toDataURL('image/jpeg', quality)") &&
  script.includes('qualityInput.value / 100'));
check('download otimizada-<timestamp>.jpg (lógica original)',
  script.includes("'otimizada-' + Date.now() + '.jpg'"));
check('tamanhos original/novo estimados como antes',
  script.includes('(file.size / 1024).toFixed(2)') &&
  script.includes('(dataUrl.length - head) * 3 / 4'));

/* IDs usados no JS existem no HTML, sem duplicar */
const idsUsed = [...script.matchAll(/getElementById\('([^']+)'\)/g)].map((m) => m[1]);
check('todos os IDs do JS existem no HTML',
  [...new Set(idsUsed)].every((id) => html.includes(`id="${id}"`)));
const allIds = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
check('nenhum ID duplicado', new Set(allIds).size === allIds.length);

/* Textos de conteúdo preservados */
check('textos originais preservados',
  html.includes('<title>Image Optimizer Pro</title>') &&
  html.includes('Clique ou arraste a imagem aqui') &&
  html.includes('Qualidade menor = arquivo menor.') &&
  html.includes('Baixar Imagem Otimizada') &&
  html.includes('A pré-visualização aparecerá aqui') &&
  readme.includes('Comprime imagem tirando a resolução'));

/* Sem CDN/fonte externa e sem o azul/verde antigos */
check('sem CDN nem fonte externa',
  !/https?:\/\//.test(html) && !/@import|fonts\.googleapis/.test(html));
check('sem azul/verde do tema antigo',
  !/#007bff|#f0f2f5|btn-success|bg-primary|bootstrap/i.test(html));

/* Tokens Casium + padrão dos espaços */
check('tokens Casium grafite+cobre (claro e escuro)',
  html.includes('--bg: #f2f1ee') && html.includes('--accent: #a05e2c') &&
  html.includes('--accent-bright: #c07f3e') &&
  html.includes('--bg: #131315') && html.includes('--accent: #cf8a4b') &&
  html.includes('--accent-bright: #e0a05e') &&
  html.includes('--graphite: #17171a'));
check('tokens dos espaços (surface/dim/border/accent-soft/raio 14)',
  html.includes('--surface:') && html.includes('--dim:') &&
  html.includes('--border:') && html.includes('--accent-soft:') &&
  html.includes('--radius: 14px'));
check('tema segue o sistema + safe areas',
  html.includes('prefers-color-scheme: dark') &&
  html.includes('safe-area-inset-bottom') && html.includes('viewport-fit=cover'));
check('tipografia Casium sem fonte externa',
  html.includes('"IBM Plex Sans"') && html.includes('"IBM Plex Mono"'));
check('eyebrow mono uppercase e chip pill',
  html.includes('class="eyebrow"') && html.includes('text-transform: uppercase') &&
  html.includes('border-radius: 999px'));
check('primário cobre com texto grafite',
  html.includes('background: var(--accent-bright); color: var(--on-accent);'));
check('alvos de toque ≥48px e foco visível',
  html.includes('min-height: 128px') && html.includes('min-height: 56px') &&
  html.includes('height: 48px') && html.includes(':focus-visible'));
check('mobile-first com lado a lado no notebook',
  html.includes('@media (min-width: 900px)') &&
  html.includes('grid-template-columns: 380px 1fr'));
check('área de envio é botão (teclado) e label da qualidade ligada',
  html.includes('<button type="button" class="drop-zone" id="drop-zone">') &&
  html.includes('<label for="quality">'));

/* Logo Casium (grafite + cobre, sem azul) no header/favicon/README */
check('logo vetorial Casium (cobre sobre grafite, sem azul)',
  iconSvg.includes('#c47b3a') && iconSvg.includes('#131315') &&
  !/#007bff|#2563eb|blue/i.test(iconSvg));
check('logo no header, favicon e og:image',
  html.includes('class="brandMark" src="icon.svg"') &&
  html.includes('rel="icon" type="image/svg+xml" href="icon.svg"') &&
  html.includes('property="og:image" content="icon.svg"'));
check('logo no README', readme.includes('src="icon.svg"'));

/* Contraste WCAG calculado dos pares de texto usados */
function luminance(hex) {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function contrast(fg, bg) {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}
const pairs = [
  ['claro texto/surface', '#1d1d20', '#ffffff'],
  ['claro texto/bg', '#1d1d20', '#f2f1ee'],
  ['claro dim/surface', '#55534e', '#ffffff'],
  ['claro dim/surface-alt (preview)', '#55534e', '#e9e7e2'],
  ['claro cobre-texto/surface (eyebrow)', '#8a4f22', '#ffffff'],
  ['claro cobre-texto/accent-soft (chip/drop)', '#8a4f22', '#f0e2cf'],
  ['claro grafite/cobre-bright (primário)', '#1c130a', '#c07f3e'],
  ['escuro texto/surface', '#ece9e2', '#1c1c1f'],
  ['escuro texto/bg', '#ece9e2', '#131315'],
  ['escuro dim/surface', '#a9a49a', '#1c1c1f'],
  ['escuro dim/surface-alt (preview)', '#a9a49a', '#232326'],
  ['escuro cobre-bright/surface (eyebrow)', '#e0a05e', '#1c1c1f'],
  ['escuro cobre-bright/accent-soft (chip/drop)', '#e0a05e', '#3a2c1e'],
  ['escuro grafite/cobre-bright (primário)', '#1c130a', '#e0a05e'],
];
for (const [name, fg, bg] of pairs) {
  const ratio = contrast(fg, bg);
  check(`contraste ${name}: ${ratio.toFixed(2)}:1 (≥4.5)`, ratio >= 4.5);
}

console.log(`\n${passed} ok, ${failed} falhas`);
process.exit(failed ? 1 : 0);
