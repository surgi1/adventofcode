const parse = input => input.split("\n").map(line => line.split(''));

const run = (map) => {
    let res = 0;
    for (let tly = 0; tly < map.length-1; tly++) {
        for (let tlx = 0; tlx < map[0].length-1; tlx++) {
            if (map[tly][tlx] !== '#') continue;
            // iterate thru all possible top right corners
            for (let trx = tlx+1; trx < map[0].length; trx++) {
                if (map[tly][trx] !== '#') continue;
                let dim = trx - tlx;
                let bottomY = tly+dim;
                if (map[bottomY] !== undefined && map[bottomY][tlx] === '#' && map[bottomY][trx] === '#' ) res++
            }
        }
    }
    return res;
}

const run2 = (map) => {
    let res = 0;
    for (let tlY = 0; tlY < map.length-1; tlY++) {
        for (let tlX = 0; tlX < map[0].length-1; tlX++) {
            if (map[tlY][tlX] !== '#') continue;
            for (let trY = tlY; trY < map.length-1; trY++) {
                for (let trX = tlX+1; trX < map[0].length; trX++) {
                    if (map[trY][trX] !== '#') continue;
                    // we have top left and top right corner
                    let dimX = trX - tlX, dimY = trY - tlY;
                    let brX = trX - dimY, brY = trY + dimX;
                    let blX = brX - dimX, blY = brY - dimY;
                    if (map[brY] !== undefined && map[brY][brX] === '#' && map[blY] !== undefined && map[blY][blX] === '#') res++;
                }
            }
        }
    }
    return res;
}


console.log('p1', run(parse(input)));
console.log('p2', run2(parse(input)));
