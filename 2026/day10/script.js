// p1 as floodfill
// p2 as A* with max of all robots distances to shelter as heuristics
// for p2 as in-browser playable game, see index.game.html or solver.js

const parseSections = input => input.split('\n\n');

const parse = input => parseSections(input).map(sectionLit => sectionLit.split('\n').map(rowLit => rowLit.split('')))

const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// floodfill
const distanceMap = (map, froms, entryDist = 0, wall = '#', path = '.') => {
    const offMap = (x, y) => x < 0 || y < 0 || x >= cols || y >= rows;

    let cols = map[0].length, rows = map.length, cur;
    let filled = map.map(row => row.slice().fill(Infinity)),
        stack = froms.map(from => ({
            pos: [...from],
            dist: entryDist
        }));

    while (cur = stack.shift()) {
        let [cx, cy] = cur.pos;

        if (filled[cy][cx] <= cur.dist) continue;
        filled[cy][cx] = cur.dist;

        DIRS.forEach(([dx, dy]) => {
            let [x, y] = [cx+dx, cy+dy];
            if (offMap(x, y)) return true;
            if (map[y][x] === wall) return true;
            if (filled[y][x] > cur.dist+1) stack.push({
                pos: [x, y],
                dist: cur.dist+1
            })
        })
    }
    return filled;
}

const solveGrid = grid => {
    let starts = [], ends = [];

    grid.forEach((row, y) => row.forEach((v, x) => {
        if (v === '@') {
            starts.push([x, y]);
            grid[y][x] = '.';
        } else if (v === 'S') {
            ends.push([x, y]);
            grid[y][x] = '.';
        }
    }))

    let dmap = distanceMap(grid, ends);

    return starts.reduce((total, [x, y], i) => total + dmap[y][x], 0);
}

// A* over simultaneous robot positions
const solveGrid2 = grid => {
    let starts = [], ends = [];

    grid.forEach((row, y) => row.forEach((v, x) => {
        if (v === '@') starts.push([x, y]);
        if (v === 'S') ends.push([x, y]);
    }))

    let dmap = distanceMap(grid, ends),
        estimate = robots => Math.max(...robots.map(([x, y]) => dmap[y][x])),
        key = robots => robots.join(';');

    // bucket queue indexed by dist + estimate
    let queue = [], v = new Map([[key(starts), 0]]),
        f = estimate(starts);

    queue[f] = [{ robots: starts, dist: 0 }];

    while (f < queue.length) {
        if (!queue[f]?.length) {
            f++;
            continue;
        }

        let { robots, dist } = queue[f].pop();
        if (v.get(key(robots)) < dist) continue;
        if (robots.every(([x, y]) => grid[y][x] === 'S')) return dist;

        DIRS.forEach(([dx, dy]) => {
            let next = robots.map(([x, y]) =>
                    grid[y+dy]?.[x+dx] && grid[y+dy][x+dx] !== '#'
                        ? [x+dx, y+dy] : [x, y]),
                k = key(next), d = dist+1;

            if ((v.get(k) ?? Infinity) <= d) return;

            let e = d + estimate(next);
            v.set(k, d);
            (queue[e] ??= []).push({ robots: next, dist: d });
        })
    }
    return Infinity;
}

const run = (grids, solveFnc) => grids.reduce((total, grid, i) => total * solveFnc(grid), 1)

console.log('p1', run(parse(input), solveGrid));
console.log('p2', run(parse(input), solveGrid2));


