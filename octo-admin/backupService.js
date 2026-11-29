const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function getBackupDir() {
    const dir = process.env.BACKUP_DIR || path.join(__dirname, '..', 'data', 'backups');
    fs.mkdirSync(dir, { recursive: true });
    return dir;
}

function sanitizeBackupFilename(filename) {
    const base = path.basename(String(filename || ''));
    if (!base || base !== filename || !/^[a-zA-Z0-9._-]+\.(json|json\.gz)$/.test(base)) {
        throw new Error('Keçərsiz backup fayl adı.');
    }
    return base;
}

function resolveBackupPath(filename) {
    const safe = sanitizeBackupFilename(filename);
    return path.join(getBackupDir(), safe);
}

function formatTimestamp(date = new Date()) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
}

async function getPublicTableNames(client) {
    const rows = await client.$queryRawUnsafe(`
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
          AND tablename <> '_prisma_migrations'
        ORDER BY tablename ASC
    `);
    return rows.map((r) => r.tablename);
}

function readOptionalFileBase64(filePath) {
    if (!filePath) return null;
    try {
        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
            return fs.readFileSync(filePath).toString('base64');
        }
    } catch {
        // ignore unreadable optional file
    }
    return null;
}

async function buildBackupPayload(prisma) {
    const tableNames = await getPublicTableNames(prisma);
    const tables = {};
    const tableCounts = {};

    for (const tableName of tableNames) {
        const quoted = `"${tableName.replace(/"/g, '""')}"`;
        const rows = await prisma.$queryRawUnsafe(`SELECT * FROM ${quoted}`);
        tables[tableName] = rows;
        tableCounts[tableName] = rows.length;
    }

    const publicListingsPath = process.env.PUBLIC_LISTINGS_SQLITE_PATH || path.join(__dirname, '..', 'data', 'public-listings.sqlite');
    const octoAdminSqlitePath = process.env.OCTO_ADMIN_SQLITE_PATH || path.join(__dirname, 'data', 'cargo.db');

    const sqlite = {};
    const pubB64 = readOptionalFileBase64(publicListingsPath);
    if (pubB64) sqlite.publicListings = pubB64;
    const octoB64 = readOptionalFileBase64(octoAdminSqlitePath);
    if (octoB64) sqlite.octoAdmin = octoB64;

    return {
        version: 1,
        app: 'Tranzit.AZ',
        createdAt: new Date().toISOString(),
        tableCounts,
        tables,
        sqlite,
    };
}

async function createFullBackup(prisma) {
    const payload = await buildBackupPayload(prisma);
    const jsonString = JSON.stringify(payload, (_, value) => (typeof value === 'bigint' ? Number(value) : value));
    const gzBuffer = zlib.gzipSync(Buffer.from(jsonString, 'utf8'), { level: 6 });

    const filename = `tranzit-backup-${formatTimestamp()}.json.gz`;
    const filePath = path.join(getBackupDir(), filename);
    fs.writeFileSync(filePath, gzBuffer);

    return {
        filename,
        filePath,
        sizeBytes: gzBuffer.length,
        createdAt: payload.createdAt,
        tableCounts: payload.tableCounts,
    };
}

function listBackups() {
    const dir = getBackupDir();
    const files = fs.readdirSync(dir)
        .filter((f) => /\.(json|json\.gz)$/.test(f))
        .map((filename) => {
            const fullPath = path.join(dir, filename);
            const stat = fs.statSync(fullPath);
            return {
                filename,
                sizeBytes: stat.size,
                createdAt: stat.mtime.toISOString(),
            };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return files;
}

function parseBackupBuffer(buffer, filename = '') {
    let raw = buffer;
    const isGzip = filename.endsWith('.gz') || (buffer.length >= 2 && buffer[0] === 0x1f && buffer[1] === 0x8b);
    if (isGzip) {
        raw = zlib.gunzipSync(buffer);
    }
    const payload = JSON.parse(raw.toString('utf8'));
    if (!payload || payload.version !== 1 || !payload.tables || typeof payload.tables !== 'object') {
        throw new Error('Keçərsiz backup formatı. Yalnız Tranzit.AZ backup faylları (.json / .json.gz) dəstəklənir.');
    }
    return payload;
}

async function restoreFullBackup(prisma, buffer, filename = '') {
    const payload = parseBackupBuffer(buffer, filename);
    const existingTables = new Set(await getPublicTableNames(prisma));
    const restoredCounts = {};

    await prisma.$transaction(async (tx) => {
        await tx.$executeRawUnsafe(`SET LOCAL session_replication_role = 'replica'`);

        for (const [tableName, rows] of Object.entries(payload.tables)) {
            if (!existingTables.has(tableName) || !Array.isArray(rows)) continue;
            const quoted = `"${tableName.replace(/"/g, '""')}"`;
            await tx.$executeRawUnsafe(`TRUNCATE TABLE ${quoted} CASCADE`);

            if (rows.length > 0) {
                const jsonPayload = JSON.stringify(rows);
                await tx.$executeRawUnsafe(
                    `INSERT INTO ${quoted} SELECT * FROM jsonb_populate_recordset(NULL::${quoted}, $1::jsonb)`,
                    jsonPayload
                );
            }
            restoredCounts[tableName] = rows.length;
        }
    }, {
        maxWait: 15000,
        timeout: 120000,
    });

    if (payload.sqlite && typeof payload.sqlite === 'object') {
        if (payload.sqlite.publicListings) {
            const target = process.env.PUBLIC_LISTINGS_SQLITE_PATH || path.join(__dirname, '..', 'data', 'public-listings.sqlite');
            fs.mkdirSync(path.dirname(target), { recursive: true });
            fs.writeFileSync(target, Buffer.from(payload.sqlite.publicListings, 'base64'));
        }
        if (payload.sqlite.octoAdmin) {
            const target = process.env.OCTO_ADMIN_SQLITE_PATH || path.join(__dirname, 'data', 'cargo.db');
            fs.mkdirSync(path.dirname(target), { recursive: true });
            fs.writeFileSync(target, Buffer.from(payload.sqlite.octoAdmin, 'base64'));
        }
    }

    return {
        restoredCounts,
        totalTables: Object.keys(restoredCounts).length,
        totalRows: Object.values(restoredCounts).reduce((a, b) => a + b, 0),
    };
}

function deleteBackup(filename) {
    const filePath = resolveBackupPath(filename);
    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
    }
}

module.exports = {
    getBackupDir,
    resolveBackupPath,
    createFullBackup,
    listBackups,
    restoreFullBackup,
    deleteBackup,
};
