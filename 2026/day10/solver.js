'use strict';

// Exact A* over simultaneous robot positions. Self-contained for Blob workers.
function solvePuzzle(map, report = () => {}, options = {}) {
    const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]],
        commands = 'URDL', limit = options.stateLimit ?? 750000;
    const { rows: grid, w } = map;
    const walkable = (x, y) => grid[y]?.[x] && grid[y][x] !== '#';

    let starts = [], ends = [];
    grid.forEach((row, y) => [...row].forEach((v, x) => {
        if (v === '@') starts.push([x, y]);
        if (v === 'S') ends.push([x, y]);
    }))

    // Multi-source floodfill from shelters.
    let dmap = grid.map(row => Array(row.length).fill(Infinity)),
        stack = ends.slice();
    ends.forEach(([x, y]) => dmap[y][x] = 0);
    for (let i = 0; i < stack.length; i++) {
        let [cx, cy] = stack[i];
        DIRS.forEach(([dx, dy]) => {
            let [x, y] = [cx+dx, cy+dy];
            if (!walkable(x, y) || dmap[y][x] !== Infinity) return;
            dmap[y][x] = dmap[cy][cx]+1;
            stack.push([x, y]);
        })
    }

    let estimate = robots => Math.max(...robots.map(([x, y]) => dmap[y][x])),
        key = robots => robots.join(';');

    // Bucket queue indexed by dist + estimate.
    let queue = [], v = new Map([[key(starts), 0]]),
        f = estimate(starts), expanded = 0, generated = 1;

    if (!Number.isFinite(f)) return {
        status: 'unsolvable', reason: 'A robot cannot reach any shelter.', expanded, generated
    };
    queue[f] = [{ robots: starts, dist: 0, parent: null }];

    let lastReport = 0;
    const progress = () => {
        let now = Date.now();
        if (now-lastReport < 250) return;
        lastReport = now;
        report({ stage: 'searching', lowerBound: f, expanded, generated });
    };
    progress();

    while (f < queue.length) {
        if (!queue[f]?.length) {
            f++;
            continue;
        }

        let cur = queue[f].pop(), { robots, dist } = cur;
        if (v.get(key(robots)) < dist) continue;
        // Distinct shelters also preserve the game's rules for arbitrary custom grids.
        if (robots.every(([x, y]) => grid[y][x] === 'S') &&
            new Set(robots.map(([x, y]) => y*w+x)).size === robots.length) {
            let solution = [];
            for (let n = cur; n.parent; n = n.parent) solution.push(n.dir);
            return { status: 'solved', solution: solution.reverse().join(''), expanded, generated };
        }
        expanded++;
        if ((expanded & 1023) === 0) progress();

        for (let i = 0; i < DIRS.length; i++) {
            let [dx, dy] = DIRS[i],
                next = robots.map(([x, y]) => walkable(x+dx, y+dy)
                    ? [x+dx, y+dy] : [x, y]),
                k = key(next), d = dist+1;

            if ((v.get(k) ?? Infinity) <= d) continue;
            let e = d + estimate(next);
            if (!Number.isFinite(e)) continue;
            if (generated >= limit) return { status: 'limit', lowerBound: f, expanded, generated };
            v.set(k, d);
            (queue[e] ??= []).push({ robots: next, dist: d, parent: cur, dir: commands[i] });
            generated++;
        }
    }
    return { status: 'unsolvable', reason: 'All reachable states were exhausted.', expanded, generated };
}

function createSolverWorker() {
    const source = `${parse.toString()}\n${solvePuzzle.toString()}\nself.onmessage = ({data}) => {\n` +
        `try { const result = solvePuzzle(parse(data.source), progress => self.postMessage({type:'progress', ...progress}), data.options); self.postMessage({type:'result', ...result}); }\n` +
        `catch(error) { self.postMessage({type:'error', message: String(error.message || error)}); }\n};`;
    const url = URL.createObjectURL(new Blob([source], {type:'text/javascript'}));
    try { return new Worker(url); } finally { URL.revokeObjectURL(url); }
}
