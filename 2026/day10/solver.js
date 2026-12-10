'use strict';

// Exact A* over simultaneous robot positions. Self-contained so it can also run
// inside a Blob worker when the page is opened directly via file://.
function solvePuzzle(map, report = () => {}, options = {}) {
    const limit = options.stateLimit ?? 750000;
    const patternBudget = options.patternBudget ?? 18000000;
    const {w, h, rows} = map;
    const N = w * h, directions = 'UDLR';
    const walkable = new Uint8Array(N), owner = new Int32Array(N).fill(-1);
    const local = new Int32Array(N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
        walkable[y*w+x] = rows[y][x] !== '#';
    function neighbor(p, d) {
        const x = p % w, y = Math.floor(p/w);
        const q = d === 0 ? (y ? p-w : p) : d === 1 ? (y+1<h ? p+w : p)
            : d === 2 ? (x ? p-1 : p) : (x+1<w ? p+1 : p);
        return walkable[q] ? q : p;
    }
    function distances(t, seeds) {
        const n = t.length/4, dist = new Int32Array(n).fill(-1), q = new Int32Array(n);
        let tail = 0;
        for (const p of seeds) { dist[p] = 0; q[tail++] = p; }
        for (let head = 0; head < tail; head++) {
            const p = q[head];
            for (let d=0; d<4; d++) {
                const v = t[4*p+d];
                if (dist[v] < 0) { dist[v] = dist[p]+1; q[tail++] = v; }
            }
        }
        return dist;
    }
    const components = [], start = [], goal = [];
    let componentId = 0;
    for (let p = 0; p < N; p++) {
        if (!walkable[p] || owner[p] >= 0) continue;
        const cells = [p], a = [], b = [];
        owner[p] = componentId;
        for (let i=0; i<cells.length; i++) {
            const v = cells[i]; local[v] = i;
            const c = rows[Math.floor(v/w)][v%w];
            if (c === '@') a.push(i);
            if (c === 'S') b.push(i);
            for (let d=0; d<4; d++) {
                const z = neighbor(v,d);
                if (owner[z] < 0) { owner[z] = componentId; cells.push(z); }
            }
        }
        componentId++;
        if (a.length !== b.length) return {status:'unsolvable', reason:'A connected region has unequal robot and shelter counts.', expanded:0};
        if (!a.length) continue;
        const t = new Int32Array(cells.length*4);
        for (let i=0; i<cells.length; i++) for (let d=0; d<4; d++) t[4*i+d] = local[neighbor(cells[i],d)];
        const dist = distances(t,b);
        const perGoal = a.length > 1 && cells.length*b.length <= 2000000 ? b.map(v=>distances(t,[v])) : [];
        components.push({offset:start.length,count:a.length,size:cells.length,t,dist,perGoal,goal:b[0]});
        start.push(...a); goal.push(...b);
    }
    // Every component's local IDs are visited in ascending order, so its initial
    // and goal segments are sorted. Multiple robots are interchangeable.
    const key = s => s.join(',');
    const goalKey = key(goal), startKey = key(start);
    let expanded = 0, generated = 0, lastReport = 0;
    function progress(stage, detail, force=false) {
        const now = Date.now();
        if (force || now-lastReport >= 250) { lastReport=now; report({stage,expanded,generated,...detail}); }
    }
    // Exact reverse-BFS pattern databases for groups of independent one-robot
    // components. Projecting away other robots is a relaxation, so the maximum
    // of their distances is an admissible and consistent lower bound.
    const singles = components.filter(c=>c.count===1);
    const patterns = [], planned = [], chosen = new Set();
    const maxPattern = 1500000;
    let plannedCells = 0;
    function addPattern(ids) {
        ids = ids.slice().sort((a,b)=>a-b);
        const k = ids.join(',');
        if (chosen.has(k) || ids.length<2) return;
        const cs = ids.map(i=>singles[i]);
        const size = cs.reduce((n,c)=>n*c.size,1);
        if (size>maxPattern || plannedCells+size>patternBudget) return;
        chosen.add(k); planned.push(cs); plannedCells+=size;
    }
    if (singles.length>1) {
        const order = singles.map((_,i)=>i).sort((a,b)=>singles[b].dist[start[singles[b].offset]]-singles[a].dist[start[singles[a].offset]]);
        let seed=31;
        function rand(n) { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed%n; }
        // Deterministic varied groups, preferring the harder individual mazes.
        for (let attempt=0; attempt<Math.min(96,Math.max(1,singles.length*8)) && planned.length<18; attempt++) {
            const pool=order.slice();
            if (attempt) for (let i=pool.length-1;i>0;i--) { const j=rand(i+1); [pool[i],pool[j]]=[pool[j],pool[i]]; }
            const ids=[]; let size=1;
            for (const i of pool) {
                if (size*singles[i].size<=maxPattern) { ids.push(i); size*=singles[i].size; }
                if (ids.length===5) break;
            }
            addPattern(ids);
        }
    }
    function buildPattern(cs) {
        const k=cs.length, mul=[], rev=[]; let size=1, target=0;
        for (const c of cs) {
            mul.push(size); target+=size*c.goal;
            // Each directional predecessor is either the neighboring cell or
            // the destination itself if the movement is blocked there.
            const r = Array.from({length:4},()=>new Int32Array(c.size*2).fill(-1));
            for (let p=0;p<c.size;p++) for(let d=0;d<4;d++) {
                const i=2*c.t[p*4+d];
                if(r[d][i]===-1) r[d][i]=p*size; else r[d][i+1]=p*size;
            }
            rev.push(r); size*=c.size;
        }
        const dist=new Int32Array(size).fill(-1), queue=new Int32Array(size);
        const pos=new Int32Array(k), buf=[new Int32Array(1<<k),new Int32Array(1<<k)];
        let tail=1; queue[0]=target; dist[target]=0;
        for(let head=0;head<tail;head++) {
            const v=queue[head]; let x=v;
            for(let i=0;i<k;i++){pos[i]=x%cs[i].size;x=Math.floor(x/cs[i].size);}
            for(let d=0;d<4;d++) {
                let count=1;buf[0][0]=0;
                for(let i=0;i<k&&count;i++) {
                    const r=rev[i][d],j=2*pos[i],from=buf[i&1],to=buf[(i+1)&1];let n=0;
                    if(r[j]>=0) for(let m=0;m<count;m++)to[n++]=from[m]+r[j];
                    if(r[j+1]>=0)for(let m=0;m<count;m++)to[n++]=from[m]+r[j+1];
                    count=n;
                }
                for(let j=0;j<count;j++) {
                    const u=buf[k&1][j];
                    if(dist[u]<0){dist[u]=dist[v]+1;queue[tail++]=u;}
                }
            }
            if ((head&16383)===0) progress('preparing',{pattern:patterns.length+1,patterns:planned.length,processed:head,capacity:size});
        }
        return {cs,mul,dist};
    }
    for (const cs of planned) {
        progress('preparing',{pattern:patterns.length+1,patterns:planned.length},true);
        patterns.push(buildPattern(cs));
    }
    function heuristic(s) {
        let h=0;
        for(const c of components) {
            const end=c.offset+c.count;
            for(let i=c.offset;i<end;i++) h=Math.max(h,c.dist[s[i]]);
            // Every shelter must be reachable by at least one current robot.
            for(const dist of c.perGoal) {
                let best=Infinity;
                for(let i=c.offset;i<end;i++) best=Math.min(best,dist[s[i]]);
                h=Math.max(h,best);
            }
        }
        for(const p of patterns) {
            let id=0;
            for(let i=0;i<p.cs.length;i++) id+=s[p.cs[i].offset]*p.mul[i];
            const d=p.dist[id]; if(d<0)return Infinity;
            h=Math.max(h,d);
        }
        return h;
    }
    function step(s,d) {
        const next=new Array(s.length);
        for(const c of components) {
            const o=c.offset,end=o+c.count;
            if(c.count===1) {next[o]=c.t[4*s[o]+d];continue;}
            const a=[];
            for(let i=o;i<end;i++)a.push(c.t[4*s[i]+d]);
            a.sort((a,b)=>a-b);
            // Coincident robots can never separate under deterministic movement;
            // with equal robot/shelter counts such a state can never win.
            for(let i=0;i<a.length;i++){if(i&&a[i]===a[i-1])return null;next[o+i]=a[i];}
        }
        return next;
    }
    const heap=[];
    const before=(a,b)=>a.f<b.f||(a.f===b.f&&a.g>b.g);
    function push(node){let i=heap.length;heap.push(node);while(i){const p=(i-1)>>1;if(!before(node,heap[p]))break;heap[i]=heap[p];i=p;}heap[i]=node;}
    function pop(){const a=heap[0],z=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&before(heap[j+1],heap[j]))j++;if(!before(heap[j],z))break;heap[i]=heap[j];i=j;}heap[i]=z;}return a;}
    const h0=heuristic(start);
    if(!Number.isFinite(h0))return {status:'unsolvable',reason:'A robot subset cannot reach its shelters together.',expanded};
    const first={s:start,k:startKey,g:0,f:h0,parent:null,d:-1}, seen=new Map([[startKey,first]]);
    push(first);generated=1;
    progress('searching',{lowerBound:h0},true);
    while(heap.length){
        const v=pop();if(seen.get(v.k)!==v)continue;
        if(v.k===goalKey){const moves=[];for(let n=v;n.parent;n=n.parent)moves.push(directions[n.d]);return {status:'solved',solution:moves.reverse().join(''),expanded,generated};}
        expanded++;
        if((expanded&1023)===0)progress('searching',{lowerBound:v.f});
        for(let d=0;d<4;d++){
            const s=step(v.s,d);if(!s)continue;
            const k=key(s),g=v.g+1,old=seen.get(k);if(old&&old.g<=g)continue;
            const h=heuristic(s);if(!Number.isFinite(h))continue;
            if(generated>=limit)return {status:'limit',lowerBound:v.f,expanded,generated};
            const n={s,k,g,f:g+h,parent:v,d};seen.set(k,n);push(n);generated++;
        }
    }
    return {status:'unsolvable',reason:'All reachable states were exhausted.',expanded,generated};
}

function createSolverWorker() {
    const source = `${parse.toString()}\n${solvePuzzle.toString()}\nself.onmessage = ({data}) => {\n` +
        `try { const result = solvePuzzle(parse(data.source), progress => self.postMessage({type:'progress', ...progress}), data.options); self.postMessage({type:'result', ...result}); }\n` +
        `catch(error) { self.postMessage({type:'error', message: String(error.message || error)}); }\n};`;
    const url = URL.createObjectURL(new Blob([source], {type:'text/javascript'}));
    try { return new Worker(url); } finally { URL.revokeObjectURL(url); }
}
