// just p1 as floodfill here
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

const run = grids => grids.reduce((total, grid, i) => total * solveGrid(grid), 1)

console.log('p1', run(parse(input)));