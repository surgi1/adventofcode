// moved to adapting my ILP solver from last year at part 2
// as what we get is essentially a big sparse matrix; system of linear equations with lots of dependant rows

const eps = 1e-9;

const parse = input => input.split('\n').map(line => line.split(' '))

const run = (lines, target = 'X') => {
    let names = [...new Set(
        lines.flat().filter(s => /^[A-Z]+$/.test(s))
    )].sort();

    let id = new Map(names.map((s, i) => [s, i]));
    let n = names.length;

    // augmented matrix; last two columns hold the x and y
    let M = lines.map(([a, _, b, c, d, e]) => {
        let row = new Float64Array(n + 2);
        row[id.get(a)] = 1;

        if (b === 'at') {
            [row[n], row[n + 1]] = c.split(',').map(Number);
        } else if (b === 'between') {
            row[id.get(a)] += 1;
            row[id.get(c)] -= 1;
            row[id.get(e)] -= 1;
        } else {
            row[id.get(d)] -= 1;
            [row[n], row[n + 1]] = b.split(',').map(Number);
        }

        return row;
    });

    // Gauss-Jordan elimination with partial pivoting
    let r = 0, pivots = new Map();

    for (let c = 0; c < n && r < M.length; c++) {
        let p = r;

        for (let i = r + 1; i < M.length; i++)
            if (Math.abs(M[i][c]) > Math.abs(M[p][c]))
                p = i;

        if (Math.abs(M[p][c]) < eps) continue;

        [M[r], M[p]] = [M[p], M[r]];

        let v = M[r][c];

        for (let j = c; j < n + 2; j++) M[r][j] /= v;

        for (let i = 0; i < M.length; i++) {
            if (i === r) continue;

            let f = M[i][c];
            if (Math.abs(f) < eps) continue;

            for (let j = c; j < n + 2; j++) M[i][j] -= f * M[r][j];
        }

        pivots.set(c, r++);
    }

    let t = id.get(target);
    let row = M[pivots.get(t)];

    return [row[n], row[n + 1]].join(',');
}

console.log('p1', run(parse(input), 'SHOVEL'));
console.log('p2', run(parse(input), 'X'));