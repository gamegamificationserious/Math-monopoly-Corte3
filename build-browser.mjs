import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { rollup } from 'rollup';

const sources = {
    game: ['game.js'],
    admin: ['admin.js', 'admin-metrics.js'],
    graficas: ['graficas.js']
};
const firebaseModules = new Map([
    ['app', 'firebaseApp'],
    ['auth', 'firebaseAuth'],
    ['firestore', 'firebaseFirestore']
].map(([module, global]) => [`https://www.gstatic.com/firebasejs/12.17.1/firebase-${module}.js`, global]));
const destination = new URL('./js/browser/', import.meta.url);
await mkdir(destination, { recursive: true });

for (const [page, files] of Object.entries(sources)) {
    const entry = '\0' + page;
    const bundle = await rollup({
        input: entry,
        external: id => firebaseModules.has(id),
        plugins: [{
            name: 'page-entry',
            resolveId(id) { if (id === entry) return entry; },
            load(id) {
                if (id === entry) {
                    return files.map(file => `import ${JSON.stringify(fileURLToPath(new URL('./js/' + file, import.meta.url)).replaceAll('\\', '/'))};`).join('\n');
                }
            }
        }]
    });

    try {
        const { output: [script] } = await bundle.generate({
            format: 'iife',
            globals: Object.fromEntries(firebaseModules)
        });
        const urls = script.imports.map(url => `    import(${JSON.stringify(url)})`).join(',\n');
        const globals = script.imports.map(url => firebaseModules.get(url)).join(', ');
        const body = script.code.trimEnd().split('\n').map(line => line ? '    ' + line : '').join('\n');
        const code = `// Generado con npm run build. Edita los módulos de js/ y vuelve a compilar.
Promise.all([
${urls}
]).then(([${globals}]) => {
${body}
}).catch(error => {
    console.error('No se pudo iniciar Math Monopoly.', error);
    const status = document.querySelector('[data-startup-status]');
    if (status) status.textContent = 'No se pudo cargar el juego. Comprueba tu conexión y vuelve a abrir esta página.';
});
`;
        await writeFile(new URL(`${page}.js`, destination), code);
    } finally {
        await bundle.close();
    }
}
