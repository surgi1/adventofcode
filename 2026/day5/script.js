const extractNumeric = line => line.match(/-?\d+/g);

Object.defineProperty(Array.prototype, 'sum', {
    value: function() {
        return this.reduce((a, v) => a + v, 0);
    }
});

const apply = (s, command) => {
    if (command.type === 'append') return s === '0' ? command.value : s + command.value;
    
    if (command.type === 'bksp') {
        let res = s.split('');
        res.pop();
        return res.length === 0 ? '0' : res.join('');
    }

    if (command.type === '*') return (Number(s) * Number(command.value)) + '';

    if (command.type === '/') return Math.floor(Number(s) / Number(command.value)) + '';

    if (command.type === 'oct') return Number(s).toString(8);

    if (command.type === '->') {
        return s.split('').map(v => v === command.from ? command.to : v).join('')
    }
}

const parse = input => input.split(' ').map(lit => {
    let commandLit = lit.substr(1, lit.length-2);
    let nums = extractNumeric(commandLit);
    if (commandLit === 'oct' || commandLit === 'bksp') return {type: commandLit}
    if (commandLit.includes('*') || commandLit.includes('/')) return {type: commandLit[0], value: nums[0]}
    if (commandLit.includes('->')) return {type: '->', from: nums[0], to: nums[1]}
    return {type: 'append', value: nums[0]}
});

const run = (commands, maxClicks = 3, maxLen = false) => {
    let queue = [{
        v: '0',
        clicks: 0
    }]

    let seen = {}, cur;

    while (cur = queue.shift()) {
        if (maxClicks !== false && cur.clicks > maxClicks) continue;

        if (seen[cur.v] !== undefined || seen[cur.v] < cur.clicks) continue;
        
        seen[cur.v] = cur.clicks;
        
        commands.forEach(command => {
            let w = apply(cur.v, command);
            if (maxLen === false || w.length <= maxLen) queue.push({
                v: w,
                clicks: cur.clicks + 1
            })
        })
    }

    return Object.keys(seen).map(Number).sum()
}

console.log('p1', run(parse(input), 3, false));
console.log('p2', run(parse(input), false, 4));
