// for p2, we need to go backwards; we know the 2026 is the answer we're looking for, so we need to execute program in reverse order and construct valid intervals

const parse = input => input.split('\n');

const parseLine = line => {
    let [_, delta, reflection, cmp, threshold] = line.trim().match(
        /^acc = (?:acc \+ (-?\d+)|(-?\d+) - acc)(?: if acc ([<>]) (-?\d+))?$/
    );

    return {
        delta: Number(delta),
        reflection: Number(reflection),
        cmp,
        threshold: Number(threshold)
    };
};

const execute = (lines, acc) => {
    for (const line of lines) {
        let { delta, reflection, cmp, threshold } = parseLine(line);

        if (cmp === '>' && acc <= threshold) continue;
        if (cmp === '<' && acc >= threshold) continue;

        acc = isNaN(delta) ? reflection - acc : acc + delta;
    }

    return acc;
};

const merge = ranges => {
    ranges.sort((a, b) => a[0] - b[0]);

    let result = [];

    for (const [lo, hi] of ranges) {
        let last = result[result.length - 1];

        if (last && lo <= last[1] + 1)
            last[1] = Math.max(last[1], hi);
        else
            result.push([lo, hi]);
    }

    return result;
};

const executeBackward = (lines, acc) => {
    let ranges = [[acc, acc]];

    for (let i = lines.length - 1; i >= 0; i--) {
        let { delta, reflection, cmp, threshold: t } = parseLine(lines[i]);

        let next = [];

        const add = (lo, hi) => {
            if (lo <= hi) next.push([lo, hi]);
        };

        for (const [lo, hi] of ranges) {
            let [a, b] = isNaN(delta)
                ? [reflection - hi, reflection - lo]
                : [lo - delta, hi - delta];

            if (cmp === '>') {
                add(Math.max(a, t + 1), b);
                add(lo, Math.min(hi, t));
            } else if (cmp === '<') {
                add(a, Math.min(b, t - 1));
                add(Math.max(lo, t), hi);
            } else {
                add(a, b);
            }
        }

        ranges = merge(next);
    }

    //console.log(ranges);
    return ranges;
};

const run2 = lines => executeBackward(lines, 2026)
        .reduce((sum, [lo, hi]) => sum + hi - lo + 1, 0)

console.log('p1', execute(parse(input), 2026))
console.log('p2', run2(parse(input), 2026))
