// Validasi ringan untuk CI — dijalankan GitHub Actions sebelum build image.
// Tujuan: gagal cepat kalau flow rusak / node /itops hilang / Dockerfile berubah.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const errors = [];
const ok = (cond, msg) => {
    console.log((cond ? 'PASS ' : 'FAIL ') + msg);
    if (!cond) errors.push(msg);
};

// 1. Flow source valid JSON + punya node kunci
const flowPath = path.join(root, 'flows', 'ai-integrator-v3.2-multi-provider.json');
let flow = null;
try {
    flow = JSON.parse(fs.readFileSync(flowPath, 'utf8'));
    ok(true, 'flows/ai-integrator-v3.2-multi-provider.json valid JSON (' + flow.length + ' node)');
} catch (e) {
    ok(false, 'flow source valid JSON: ' + e.message);
}

if (flow) {
    const names = flow.map(n => n.name || '');
    const types = new Set(flow.map(n => n.type));
    ok(names.includes('ITOps • Handler'), 'node "ITOps • Handler" ada');
    ok(names.includes('Send ITOps Result'), 'node "Send ITOps Result" ada');
    ok(types.has('telegram bot'), 'config node telegram bot ada');
    ok(types.has('postgreSQLConfig'), 'config node postgreSQLConfig ada');
    ok(flow.some(n => n.type === 'tab'), 'ada tab flow');
}

// 2. Dockerfile masih mempercayai CA Kaspersky (urutan COPY sebelum apk/npm)
const dockerfile = fs.readFileSync(path.join(root, 'Dockerfile'), 'utf8');
ok(/COPY\s+certs\/kaspersky-root-ca\.crt\s+certs\/kaspersky-chain-ca\.crt/.test(dockerfile),
    'Dockerfile COPY kedua sertifikat CA Kaspersky');
ok(dockerfile.indexOf('COPY certs/') < dockerfile.indexOf('apk add'),
    'CA dipasang sebelum apk add');

// 3. Compose split 2 VM tersedia
ok(fs.existsSync(path.join(root, 'docker-compose.app.yml')), 'docker-compose.app.yml ada');
ok(fs.existsSync(path.join(root, 'docker-compose.db.yml')), 'docker-compose.db.yml ada');

// 4. Modul lokal yang dirujuk flow ada
ok(fs.existsSync(path.join(root, 'node-red', 'data', 'lib', 'itops-mcp', 'index.js')),
    'modul itops-mcp ada');
ok(fs.existsSync(path.join(root, 'node-red', 'data', 'package.json')),
    'node-red/data/package.json ada');

if (errors.length) {
    console.error('\n' + errors.length + ' validasi gagal');
    process.exit(1);
}
console.log('\nSemua validasi lolos');
