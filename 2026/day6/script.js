// this is not a generic solution for p2, used graphviz and hand+paper

const extractNumeric = line => line.match(/-?\d+/g);

Object.defineProperty(Array.prototype, 'sum', {
    value: function() {
        return this.reduce((a, v) => a + v, 0);
    }
});

const parse = input => input.split('\n').map(line => {
    let [from, to] = line.split('-');
    return [
        Number(from),
        to.split(',').map(Number)
    ]
});

const arrToFreq = arr => {
    let o = new Map();
    arr.forEach(v => o.set(v, (o.get(v) || 0) + 1));
    return o;
}

const run = (data) => {
    console.log(data)
    let i = 0;
    while (data.length > 1) {
        // get frequencies
        let freqArr = [];

        for (row of data) {
            for (let n = 0; n < row[1].length; n++) freqArr.push(row[0]);
            freqArr.push(...row[1]);
        }


        let freq = arrToFreq(freqArr);
        let tmpArr = Array.from(freq).sort((a, b) => a[1] - b[1]);

        console.log('corners at step', i, ':', tmpArr.filter(v => v[1] === 2).map(v => v[0]));

        for (special of [1, 2, 3]) {
            if (freq.get(special)  < 4) {
                console.log('detaching light id', special, 'at step', i, 'its nr of inner connections is', freq.get(special));
            }
        }

        //console.log( tmpArr );
        let newData = [];

        for (row of data) {
            if (freq.get(row[0]) < 4) continue;
            let tmp = row[1].filter(v => freq.get(v) >= 4);
            //if (tmp.length === 0) continue;
            newData.push([row[0], tmp]);
            //newData.push(row);
        }

        data = newData;
        i++; if (i > 1000) {console.log('em break'); break}
    }

    console.log('steps towards center', i)
    return data;
}

const run2 = data => {
    let s = 'strict graph G {\n';
    data.forEach(row => {
        //let [from, toLit] = line.split(': ');
        s += '\t' + row[0] + ' -- {' + row[1].join(',') + '};\n';
    })
    console.log('input for Graphviz:');
    console.log(s + '}\n');
}

console.log('p1', run(parse(input)));
console.log('p2', run2(parse(input)));

/*
used https://dreampuf.github.io/GraphvizOnline/ (neato engine) to draw the net, found my nodes
important measures are differences between our 1,2,3 nodes and correct position 1,2,3 nodes (notice the absolute numbers fit, only at different spots)
from the glance I figured out to flip it among vertical axis as first op, then the numbers started to align more

given the start is in 0,0 (node 400), top right in 40,0
2026 is at 9,16

1 is at 36, 13
2 is at 7, 31
3 is at 31, 4

1 - 2: 29, -18
1 - 3: 5, 9
2 - 3: -24, 27

// op1: flip among vertical axis
// x' = 40 - x, y' = y
2026: 31,16

1: 4, 13
2: 33, 31
3: 9, 4

1 - 2: -29, -18
1 - 3: -5, 9
2 - 3: 24, 27

// op2: rot cw (0,0 -> 40,0) (40,0 -> 0,40) (40,40 -> 0,40) (40,0 -> 0,0)
// (1,0 -> 40,1)
// x' = 40 - y, y' = x
2026: 24, 31

1: 27, 4
2: 9, 33
3: 36, 9

1 - 2: 18, -29
1 - 3: -9, -5
2 - 3: -27, 24

// yay, the differences are matching now!
// op3: shift by 20,26
1: 47,30
2: 29,59
3: 56,35

2026: 44,57 YAY!

corners at step 0 : [999, 400, 1502, 1321]
detaching light id 1 at step 4 its nr of inner connections is 3
detaching light id 3 at step 4 its nr of inner connections is 3
detaching light id 2 at step 7 its nr of inner connections is 3

The light with ID 1 goes at coordinates 47,30.
The light with ID 2 goes at coordinates 29,59.
The light with ID 3 goes at coordinates 56,35.

1 - 2: 18, -29
1 - 3: -9, -5
2 - 3: -27, 24

*/