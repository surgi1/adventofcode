'use strict';

// Browser controller: collection loading, session state, controls and rendering.
const $ = id => document.getElementById(id);
const canvas = $('maze'), ctx = canvas.getContext('2d');
const bestCache = new Map();
const minimumCache = new Map();
let solverWorker = null, solverBudget = 750000;
let collection = original.slice(), maps = collection.slice(), custom = false;
let index = 0, map, robots, history = [], commands = [], won = false, zoom = 1;

function officialIndex() { return original.indexOf(maps[index]); }
function key() {
    // Preserve the previous game's score key for built-in puzzles.
    const official = officialIndex();
    return 'robot-shelters-v1:' + (official < 0 ? 'custom' : official) + ':simultaneous:' + maps[index];
}
function getBest() {
    const k = key();
    try { return Number(localStorage.getItem(k)) || bestCache.get(k) || 0; }
    catch { return bestCache.get(k) || 0; }
}
function setBest(n) {
    const k = key();
    bestCache.set(k, n);
    try { localStorage.setItem(k, String(n)); } catch {}
}

function populate() {
    const sel = $('gridSelect');
    sel.textContent = '';
    maps.forEach((source, i) => {
        const m = parse(source), option = document.createElement('option');
        option.value = i;
        option.textContent = `Grid ${i + 1} · ${m.w} × ${m.h} · ${m.starts.length} robots`;
        sel.append(option);
    });
    sel.value = index;
    $('collectionLabel').textContent = custom ? 'Custom puzzles' : 'Example puzzles';
}
function selectGrid(i) {
    index = i;
    map = parse(maps[i]);
    zoom = 1;
    $('source').value = maps[i];
    $('editorError').textContent = '';
    stopSolver();
    solverBudget = 750000;
    showOrComputeMinimum();
    reset();
}
function stopSolver() {
    if (solverWorker) { solverWorker.terminate(); solverWorker = null; }
}
function showSolution(solution) {
    $('minimum').textContent = solution.length;
    $('solution').hidden = false;
    $('solutionText').value = solution;
    $('solverPanel').hidden = true;
}
function showSolverStatus(text, action, callback) {
    $('solverPanel').hidden = false;
    $('solverStatus').textContent = text;
    $('solverAction').hidden = !action;
    $('solverAction').textContent = action || '';
    $('solverAction').onclick = callback || null;
}
function showUnsolvable(result) {
    $('minimum').textContent = 'None';
    showSolverStatus('No solution exists. ' + result.reason);
}
function showOrComputeMinimum() {
    const source = maps[index];
    $('solution').hidden = true;
    $('solution').open = false;
    $('solutionText').value = '';
    const cached = minimumCache.get(source);
    if (cached?.status === 'solved') return showSolution(cached.solution);
    if (cached?.status === 'unsolvable') return showUnsolvable(cached);
    startSolver(source);
}
function startSolver(source) {
    stopSolver();
    $('minimum').textContent = '…';
    function cancel() {
        stopSolver();
        $('minimum').textContent = '—';
        showSolverStatus('Search cancelled; minimum not proven.', 'Solve', () => startSolver(source));
    }
    function failed(message) {
        stopSolver();
        $('minimum').textContent = '—';
        showSolverStatus('Minimum not proven: ' + message, 'Retry', () => startSolver(source));
    }
    showSolverStatus('Computing exact minimum…', 'Cancel', cancel);
    try {
        const worker = createSolverWorker();
        solverWorker = worker;
        worker.onmessage = ({data}) => {
            if (solverWorker !== worker || maps[index] !== source) return;
            if (data.type === 'progress') {
                const fmt = n => Number(n).toLocaleString();
                $('solverStatus').textContent = data.stage === 'preparing'
                    ? `Preparing search heuristics (${data.pattern}/${data.patterns})…`
                    : `Searching · lower bound ${data.lowerBound} moves · ${fmt(data.expanded)} states expanded`;
                return;
            }
            if (data.type === 'error') { failed(data.message); return; }
            stopSolver();
            if (data.status === 'solved') {
                // Independently replay the result under the actual game rules.
                let positions = map.starts;
                for (const d of data.solution) positions = advance(map, positions, d);
                if (goalCount(map, positions) !== positions.length) { failed('Solution verification failed.'); return; }
                minimumCache.set(source, data);
                showSolution(data.solution);
            } else if (data.status === 'unsolvable') {
                minimumCache.set(source, data);
                showUnsolvable(data);
            } else if (data.status === 'limit') {
                $('minimum').textContent = '—';
                showSolverStatus(`Search limit reached (${data.generated.toLocaleString()} states generated). Minimum not proven; lower bound ${data.lowerBound} moves.`, 'Retry with larger limit', () => {
                    solverBudget *= 2;
                    startSolver(source);
                });
            } else failed('Unexpected solver result.');
        };
        worker.onerror = e => { if (solverWorker === worker) { e.preventDefault(); failed(e.message || 'Worker unavailable.'); } };
        worker.postMessage({source,options:{stateLimit:solverBudget}});
    } catch (error) { failed(error.message); }
}
function loadCollection(sources, isCustom) {
    // Only called after the entire collection has been validated.
    collection = sources.slice();
    maps = collection.slice();
    custom = isCustom;
    index = 0;
    populate();
    selectGrid(0);
}
function reset() {
    robots = map.starts.map(p => ({ ...p }));
    history = [];
    commands = [];
    won = false;
    update();
}
function move(dir) {
    if (won) return;
    history.push(robots);
    commands.push(dir);
    robots = advance(map, robots, dir);
    won = goalCount(map, robots) === robots.length;
    if (won) {
        const best = getBest();
        if (!best || commands.length < best) setBest(commands.length);
    }
    update();
}
function undo() {
    if (!history.length) return;
    robots = history.pop();
    commands.pop();
    won = false;
    update();
}
function update() {
    const n = goalCount(map, robots);
    $('moves').textContent = commands.length;
    $('sheltered').textContent = `${n} / ${robots.length}`;
    $('best').textContent = getBest() || '—';
    $('status').textContent = won ? `All robots sheltered in ${commands.length} moves!`
        : commands.length ? `Keep going — ${robots.length - n} left.` : 'Use the arrow keys to begin.';
    $('status').classList.toggle('won', won);
    $('undo').disabled = !history.length;
    $('copy').disabled = !commands.length;
    $('history').textContent = commands.join('') || '—';
    $('history').scrollLeft = $('history').scrollWidth;
    document.querySelectorAll('[data-dir]').forEach(b => b.disabled = won);
    draw();
}

function draw() {
    if (!map) return;
    const board = $('board');
    const padding = parseFloat(getComputedStyle(board).paddingLeft) * 2 + 2;
    const maxWidth = Math.max(100, board.clientWidth - padding);
    const maxHeight = Math.max(180, window.innerHeight - 345);
    const fit = Math.max(3, Math.min(38, Math.floor(maxWidth / map.w), Math.floor(maxHeight / map.h)));
    const cell = Math.max(3, Math.round(fit * zoom));
    const w = map.w * cell, h = map.h * cell, dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#19262e';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < map.h; y++) {
        for (let x = 0; x < map.w; x++) {
            const c = map.rows[y][x], px = x * cell, py = y * cell;
            if (c === '#') {
                ctx.fillStyle = '#405260';
                ctx.fillRect(px, py, cell, cell);
            } else if (c === 'S') {
                ctx.fillStyle = '#264b40';
                ctx.fillRect(px, py, cell, cell);
                ctx.strokeStyle = '#70d5a5';
                ctx.lineWidth = Math.max(1, cell * .12);
                ctx.strokeRect(px + cell * .18, py + cell * .18, cell * .64, cell * .64);
                if (cell >= 15) {
                    ctx.fillStyle = '#70d5a5';
                    ctx.font = `bold ${cell * .48}px system-ui`;
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText('S', px + cell / 2, py + cell * .52);
                }
            }
        }
    }
    if (cell >= 9) {
        ctx.strokeStyle = 'rgba(0,0,0,.14)';
        ctx.lineWidth = .5;
        ctx.beginPath();
        for (let x = 0; x <= map.w; x++) { ctx.moveTo(x * cell, 0); ctx.lineTo(x * cell, h); }
        for (let y = 0; y <= map.h; y++) { ctx.moveTo(0, y * cell); ctx.lineTo(w, y * cell); }
        ctx.stroke();
    }
    robots.forEach((p, i) => {
        const x = p.x * cell, y = p.y * cell, sheltered = map.goals.has(p.y * map.w + p.x);
        const pad = cell >= 7 ? cell * .12 : 0;
        ctx.fillStyle = sheltered ? '#f1d082' : '#6cc9f7';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x + pad, y + pad, cell - pad * 2, cell - pad * 2, cell * .18);
        else ctx.rect(x + pad, y + pad, cell - pad * 2, cell - pad * 2);
        ctx.fill();
        if (cell >= 14) {
            ctx.fillStyle = '#14222b';
            ctx.font = `bold ${Math.max(8, cell * .48)}px system-ui`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(String(i + 1), x + cell * .5, y + cell * .52);
        }
    });
    $('zoomLabel').textContent = cell + ' px/cell';
    canvas.setAttribute('aria-label', `Grid ${index + 1}, ${commands.length} moves, ${goalCount(map, robots)} of ${robots.length} robots sheltered`);
}

async function copyText(text) {
    try { await navigator.clipboard.writeText(text); }
    catch {
        const el = document.createElement('textarea');
        el.value = text;
        el.style.position = 'fixed'; el.style.opacity = '0';
        document.body.append(el); el.select();
        document.execCommand('copy'); el.remove();
    }
}

$('gridSelect').addEventListener('change', e => selectGrid(Number(e.target.value)));
$('undo').onclick = undo;
$('reset').onclick = reset;
document.querySelectorAll('[data-dir]').forEach(b => b.onclick = () => move(b.dataset.dir));
$('plus').onclick = () => { zoom = Math.min(8, zoom * 1.35); draw(); };
$('minus').onclick = () => { zoom = Math.max(.35, zoom / 1.35); draw(); };
$('fit').onclick = () => { zoom = 1; draw(); };
$('copy').onclick = () => copyText(commands.join(''));
$('copySolution').onclick = () => copyText($('solutionText').value);

$('loadInput').onclick = () => {
    $('inputError').textContent = '';
    $('inputStatus').textContent = '';
    try {
        const sources = parseInput($('inputText').value);
        loadCollection(sources, true);
        $('inputStatus').textContent = `Loaded ${sources.length} grid${sources.length === 1 ? '' : 's'}.`;
        $('inputPanel').open = false;
        $('loadInput').blur();
    } catch (error) { $('inputError').textContent = error.message; }
};
$('builtIn').onclick = () => {
    loadCollection(original, false);
    $('inputError').textContent = '';
    $('inputStatus').textContent = 'Built-in puzzles restored.';
    $('inputPanel').open = false;
    $('builtIn').blur();
};
$('apply').onclick = () => {
    try {
        const sources = parseInput($('source').value);
        if (sources.length !== 1) throw Error('Enter exactly one grid here. Use Load custom input for multiple grids.');
        maps[index] = sources[0];
        populate(); selectGrid(index);
    } catch (error) { $('editorError').textContent = error.message; }
};
$('restore').onclick = () => { maps[index] = collection[index]; populate(); selectGrid(index); };

window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || e.target.isContentEditable) return;
    const dir = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R' }[e.key];
    if (dir) { e.preventDefault(); move(dir); }
    else if (e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    else if (e.key.toLowerCase() === 'r') { e.preventDefault(); reset(); }
});
window.addEventListener('resize', draw);
populate();
selectGrid(0);
