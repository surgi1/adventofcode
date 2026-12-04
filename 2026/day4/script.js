const parse = input => input.split('\n');

let colors = 'roygbv'.split('');

let cache = {};

const createPatterns = len => {
    if (cache[len] !== undefined) return cache[len];
    let patterns = [];
    let recur = (pattern, i) => {
        if (i >= len) return patterns.push(pattern);
        for (color of colors) recur(pattern + color, i+1)
    }
    recur('', 0);
    cache[len] = patterns;
    return patterns;
}

const match = (pattern, s) => {
    pattern = pattern.repeat(Math.ceil(s.length / pattern.length));
    for (let i = 0; i < s.length; i++) {
        if (pattern[i] !== s[i] && s[i] !== '?') return false;
    }
    return true;
}

const findPatternLength = s => {
    let i = 0;
    while (++i) {
        if (createPatterns(i).some(pattern => match(pattern, s))) break;
    }
    return i;
}

const run = (data) => data.reduce((total, s) => total + findPatternLength(s), 0)

// we're looking for such a row length N (< s.length) that if we would split the input into rows by length N, that the values in each individual column will be either ? or a singular character
/*
rro???g?g?????r?
??????g???yy?v?o
???vb?g???y??v?o
r????r?o????????
r??v?r
*/
const run2 = s => {
    let max = Math.floor(s.length/2)
    for (let cols = 6; cols < max; cols++) {
        let match = true;
        for (let col = 0; col < cols; col++) {
            let char = '?', ptr = col;
            while (ptr < s.length) {
                if (s[ptr] !== '?' && char === '?') char = s[ptr];
                if (s[ptr] !== char && s[ptr] !== '?') {
                    match = false;
                    break;
                }
                ptr += cols;
            }
            if (match === false) break;
        }
        if (match === true) return cols;
    }
}

console.log('p1', run(parse(input)));
console.log('p2', run2(parse(input).join('')));
