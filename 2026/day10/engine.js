'use strict';

// Pure puzzle parsing and simulation. No browser dependencies.
const dirs = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };

function parse(raw) {
    const rows = raw.split('\n');
    const w = rows[0].length, h = rows.length;
    if (!w) throw Error('Grid is empty.');
    const starts = [], goals = new Set();
    for (let y = 0; y < h; y++) {
        const row = rows[y];
        if (row.length !== w) {
            throw Error(`Row ${y + 1}: expected ${w} characters, found ${row.length}.`);
        }
        for (let x = 0; x < w; x++) {
            const c = row[x];
            if (!'#.@S'.includes(c)) {
                throw Error(`Row ${y + 1}, column ${x + 1}: invalid character ${JSON.stringify(c)}.`);
            }
            if (c === '@') starts.push({ x, y });
            if (c === 'S') goals.add(y * w + x);
        }
    }
    if (!starts.length || starts.length !== goals.size) {
        throw Error(`Expected equal, nonzero robot and shelter counts; found ${starts.length} robots and ${goals.size} shelters.`);
    }
    return { rows, w, h, starts, goals };
}

function parseInput(raw) {
    // Normalize only line endings. Blank lines separate grids; no cell is edited.
    const blocks = [];
    let rows = [];
    for (const line of raw.replace(/\r\n?/g, '\n').split('\n')) {
        if (/^[ \t]*$/.test(line)) {
            if (rows.length) blocks.push(rows.join('\n'));
            rows = [];
        } else {
            rows.push(line);
        }
    }
    if (rows.length) blocks.push(rows.join('\n'));
    if (!blocks.length) throw Error('Paste at least one grid.');
    blocks.forEach((block, i) => {
        try { parse(block); }
        catch (error) { throw Error(`Grid ${i + 1}: ${error.message}`); }
    });
    return blocks;
}

function advance(map, robots, dir) {
    const [dx, dy] = dirs[dir];
    return robots.map(p => {
        const x = p.x + dx, y = p.y + dy;
        return x >= 0 && y >= 0 && x < map.w && y < map.h && map.rows[y][x] !== '#'
            ? { x, y } : p;
    });
}

function goalCount(map, robots) {
    return new Set(robots.map(p => p.y * map.w + p.x).filter(p => map.goals.has(p))).size;
}
