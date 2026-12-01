const parse = input => input.split("\n").map(Number);

const run = (data, sortDir = -1) => {
    let o = new Map();

    data.forEach(v => o.set(v, (o.get(v) || 0) + 1));

    return Array.from(o)
            .sort((a, b) => (a[1] - b[1]) * sortDir)
            .slice(0, 3)
            .map(v => v[0])
            .reduce((res, v) => res * v, 1);
}

console.log('p1', run(parse(input)));
console.log('p2', run(parse(input), 1));
