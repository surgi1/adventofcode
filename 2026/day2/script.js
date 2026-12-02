// p2 naive exploits the weakness that we will be stepping from x to x almost all the time; actually all the time minus the number of switches between x and y,, which will happen exactly pattern.length-1 times
// p2 verification is bruteforce :shrug:

const permutator = (inputArr) => {
    let result = [];
    const permute = (arr, m = []) => {
        if (arr.length === 0) {
            result.push(m)
        } else {
            for (let i = 0; i < arr.length; i++) {
                let curr = arr.slice();
                let next = curr.splice(i, 1);
                permute(curr.slice(), m.concat(next))
            }
        }
    }

    permute(inputArr)
    return result;
}

const run = (data, pattern = 'roygbv'.split('')) => {
    let patternPtr = 0, res = 0;
    for (let v of data.split('')) {
        patternPtr = ++patternPtr % pattern.length;
        while (pattern[patternPtr] !== v) {
            res++;
            patternPtr = ++patternPtr % pattern.length;
        }
        res++;
    }
    return res;
}

const arrToFreq = arr => {
    let o = new Map();
    arr.split('').forEach(v => o.set(v, (o.get(v) || 0) + 1));
    return o;
}

const run2 = (data, pattern = 'roygbv'.split('')) => {
    let freqs = arrToFreq(data);

    return Math.max(
        ...permutator(pattern)
            .map(variant => run(variant.reduce((res, ch) => res + ch.repeat(freqs.get(ch)), ''), pattern))
    )
}

const run2naive = (data, pattern = 'roygbv'.split('')) => data.length * pattern.length - (pattern.length - 1)

console.log('p1', run(input));
console.log('p2', run2(input));
console.log('p2 naive', run2naive(input));
