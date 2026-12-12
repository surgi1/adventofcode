// the key observation is that each room connects only two of its sides,
// and this property carries over to the higher levels
// we can therefore zoom out recursively on the left side of the map,
// traverse the map in its collapsed form, and zoom back in on the right side

const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]],
    [U, R, D, L] = [0, 1, 2, 3];

const parse = input => {
    let rec = {}, mun = {}, N;

    input.split('Room "').slice(1).forEach(chunk => {
        let [r, ...lines] = chunk.trim().split(/\s+/),
            grid = lines.map(row => row.split(''));

        N = grid[0].length;
        rec[r[0]] = grid.slice(0, N);
        mun[r[0]] = grid.slice(N);
    })

    return { rec, mun, N };
}

// shortest distances between room entrances and exits
const collapse = (grid, steps, doors, dir) => {
    let dist = new Map(),
        stack = [[...doors[dir], dir, 0]],
        key = (x, y, d) => `${x},${y},${d}`;

    for (let [x, y, d, cost] of stack) {
        let k = key(x, y, d);

        if ((dist.get(k) ?? Infinity) <= cost) continue;
        dist.set(k, cost);

        let v = grid[y]?.[x];
        if (!v || v === '#') continue;

        DIRS.forEach(([dx, dy], e) => {
            let c = steps[v][d][e];
            if (c !== undefined) stack.push([
                x+dx, y+dy, (e+2)%4, cost+c
            ]);
        })
    }

    return DIRS.map(([dx, dy], e) => {
        let [x, y] = doors[e];
        return dist.get(key(x+dx, y+dy, (e+2)%4));
    });
}

const solve = ({ rec, mun, N }) => {
    let m = Math.floor(N/2),
        doors = DIRS.map(([dx, dy]) => [m+m*dx, m+m*dy]),
        steps = {
            '.': DIRS.map((_, d) =>
                DIRS.map((_, e) => e !== d ? 1 : undefined))
        };

    // collapse rooms from the innermost level outwards
    [mun, ...Array(9).fill(rec)].forEach(rooms => {
        let next = {};

        Object.entries(rooms).forEach(([r, grid]) => {
            next[r] = DIRS.map((_, d) => collapse(grid, steps, doors, d));
        })

        steps = next;
    })

    return steps['T'][L][R]-1;
}

console.log(solve(parse(input)));