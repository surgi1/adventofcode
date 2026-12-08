const parse = input => input.split('\n').map(line => line.split(' ').pop())

const run = ([seed, start, len], boost = 100000000000000) => {
    start = Number(start) + boost;
    len = Number(len);

    let lastLength = seed.length, lengthsAtStep = [], i = 1;
    while (lastLength <= start+len) {
        lengthsAtStep.push(lastLength);
        lastLength += i;
        i++;
    }

    lengthsAtStep.push(lastLength);

    // step 0:
    /*char[n] = seed[n]; // n = 0 ... seed.length-1

    // step 1:
    char[5] = seed[0];

    // step 2:
    char[6] = seed[2];
    char[7] = seed[1];

    // step 3:
    char[8] = seed[4];
    char[9] = seed[3];
    char[10] = seed[2];

    // step 4:
    char[11] = char[6];
    char[12] = char[5];
    char[13] = seed[4];
    char[14] = seed[3];

    // step 5:
    char[15] = char[8];
    char[16] = char[7];
    char[17] = char[6];
    char[18] = char[5];
    char[19] = char[4];

    // step 6:
    char[20] = char[10];
    char[21] = char[9];
    char[22] = char[8];
    char[23] = char[7];
    char[24] = char[6];
    char[25] = char[5];

    // step 7:
    char[26] = char[12];
    char[27] = char[11];
    char[28] = char[10];
    char[29] = char[9];
    char[30] = char[8];
    char[31] = char[7];
    char[32] = char[6];
    */

    // for give arbitrary n (representing index of character we wanna know), we know in which step it is
    // we know the previous n': (step-1)*2 - (n - lengthsAtStep[step-1])

    const getCharAtPos = n => {
        if (n < seed.length) return seed[n];
        let step = 0;
        while (lengthsAtStep[step] <= n) step++;
        //console.log('step', step, 'n', n, 'next n', (step-1)*2 - (n - lengthsAtStep[step-1]));
        let nextPos = (step-1)*2 - (n - lengthsAtStep[step-1]);
        return getCharAtPos( nextPos );
    }

    let pwd = '';
    for (let n = start-1; n < start+len-1; n++) pwd += getCharAtPos(n);

    return pwd;
}

console.log('p1', run(parse(input), 0));
console.log('p2', run(parse(input)));
