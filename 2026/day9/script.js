// p2 identifies open areas and enumerates a valid (plus unlooped) solutions for each of them

const parse = input => input.trimEnd().split(/\r?\n/).map(line => line.split(''));

const BASE = {
    '|': 2,
    '-': 3,
    'F': 5,
    '7': 7,
    'L': 11,
    'J': 13,
    '.': 0,
    '#': 0,
}

const D = {
    LEFT: 0,
    UP: 1,
    RIGHT: 2,
    DOWN: 3,
}

const DIRS = [[-1, 0], [0, -1], [1, 0], [0, 1]];

const PIPE_DIRS = {
    '|': [D.UP, D.DOWN],
    '-': [D.LEFT, D.RIGHT],
    'F': [D.DOWN, D.RIGHT],
    '7': [D.DOWN, D.LEFT],
    'L': [D.UP, D.RIGHT],
    'J': [D.UP, D.LEFT],
}

const PIPES = Object.keys(PIPE_DIRS);

const move = (cur, dir) => cur.map((v, i) => v + DIRS[dir][i]);

const get = (grid, [x, y]) => grid[y]?.[x] ?? '#';

const val = grid => {
    let res = 0;
    grid.forEach((row, y) => row.forEach((v, x) => res += (1 + y + 1000*x) * BASE[v]));
    return res;
}

const resolve = (grid, x, y, raw = false) => {
    if (grid[y][x] !== '.') return raw ? [grid[y][x]] : false;

    let opts = PIPES.filter(v => DIRS.every((_, dir) => {
        let n = get(grid, move([x, y], dir));

        if (n === '.') return true;

        let connects = PIPE_DIRS[v].includes(dir);
        let neighbourConnects = PIPE_DIRS[n]?.includes((dir + 2) % 4) ?? false;

        return connects === neighbourConnects;
    }));

    if (raw) return opts;

    return opts.length === 1 ? opts[0] : false;
}

const run = (grid, raw = false) => {
    let dirty = true;

    while (dirty) {
        dirty = false;

        grid.forEach((row, y) => row.forEach((v, x) => {
            let resolved = resolve(grid, x, y);

            if (resolved !== false) {
                grid[y][x] = resolved;
                dirty = true;
            }
        }));
    }

    return raw ? grid : val(grid);
}

const neighbours = pos => [
    move(pos, D.UP),
    move(pos, D.DOWN),
    move(pos, D.LEFT),
    move(pos, D.RIGHT),
];

const findOpenAreas = grid => {
    let areas = [], seen = new Set();

    grid.forEach((row, y) => row.forEach((v, x) => {
        let k = [x, y].join('_');

        if (v !== '.' || seen.has(k)) return;

        let queue = [[x, y]];
        seen.add(k);

        for (let i = 0; i < queue.length; i++) {
            neighbours(queue[i]).forEach(pos => {
                let nk = pos.join('_');

                if (get(grid, pos) !== '.' || seen.has(nk)) return;

                queue.push(pos);
                seen.add(nk);
            });
        }

        areas.push(queue);
    }));

    return areas;
}

const findCandidateSolutions = (grid, area) => {
    let solutions = [], opts = [];
    let i = 0;

    while (i >= 0) {
        if (i === area.length) {
            solutions.push(area.map(pos => get(grid, pos)));
            i--;
            continue;
        }

        let [x, y] = area[i];

        if (opts[i] === undefined) {
            opts[i] = resolve(grid, x, y, true);
        }

        if (opts[i].length === 0) {
            grid[y][x] = '.';
            opts[i] = undefined;
            i--;
            continue;
        }

        grid[y][x] = opts[i].pop();
        i++;
    }

    return solutions;
}

const calcNextPos = (grid, pos) => {
    let dirs = PIPE_DIRS[get(grid, pos)];

    if (dirs === undefined) throw new Error('Invalid pipe');

    return dirs.map(dir => move(pos, dir));
}

const followPath = (grid, start, target) => {
    let seen = new Set();
    let stack = [[start, undefined]];

    while (stack.length) {
        let frame = stack[stack.length - 1];
        let [pos, next] = frame;

        if (seen.size === target) return true;
        if (get(grid, pos) === '.') return true;

        if (next === undefined) {
            next = frame[1] = calcNextPos(grid, pos);
        }

        if (next.length === 0) {
            stack.pop();
            if (stack.length) seen.delete(pos.join('_'));
            continue;
        }

        let npos = next.pop();
        let k = npos.join('_');

        if (seen.has(k)) continue;

        seen.add(k);
        stack.push([npos, undefined]);
    }

    return false;
}

const applySolution = (grid, area, solution) => {
    area.forEach(([x, y], i) => {
        grid[y][x] = solution[i];
    });
}

const noShortCycle = (grid, area, solution, target) => {
    applySolution(grid, area, solution);

    let res = area.every(pos => followPath(grid, pos, target));

    area.forEach(([x, y]) => grid[y][x] = '.');

    return res;
}

const run2 = grid => {
    grid = run(grid, true);

    let target = grid.flat().filter(v => v !== '#').length;

    let candidates = findOpenAreas(grid).map(area => ({
        area: area,
        solutions: findCandidateSolutions(grid, area),
    }));

    let dirty = true;

    while (dirty) {
        dirty = false;

        let remaining = [];

        candidates.forEach(({area, solutions}) => {
            solutions = solutions.filter(solution =>
                noShortCycle(grid, area, solution, target)
            );

            if (solutions.length === 1) {
                applySolution(grid, area, solutions[0]);
                dirty = true;
            } else {
                remaining.push({area, solutions});
            }
        });

        candidates = remaining;
    }

    if (candidates.length) throw new Error('Unresolved candidates');

    return val(grid);
}


console.log('p1', run(parse(input)));
console.log('p2', run2(parse(input)));