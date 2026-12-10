const robot = true;

class int2 {
    constructor(x, y) {
        this.x = Math.trunc(x);
        this.y = Math.trunc(y);
    }

    add(other) {
        return new int2(this.x + other.x, this.y + other.y);
    }

    sub(other) {
        return new int2(this.x - other.x, this.y - other.y);
    }

    eq(other) {
        return this.x == other.x && this.y == other.y;
    }

    toString() {
        return `(${this.x}, ${this.y})`;
    }

    distance(other) {
        return Math.sqrt(Math.pow(this.x - other.x, 2) + Math.pow(this.y - other.y, 2));
    }

    length() {
        return this.distance(new int2(0, 0));
    }

    copy() {
        return new int2(this.x, this.y);
    }
}

class Color {
    constructor(r, g, b, a = 255) {
        this.r = Math.min(Math.max(Math.round(r), 0), 255);
        this.g = Math.min(Math.max(Math.round(g), 0), 255);
        this.b = Math.min(Math.max(Math.round(b), 0), 255);
        this.a = Math.min(Math.max(Math.round(a), 0), 255);
    }

    add(other) {
        return new Color(this.r + other.r, this.g + other.g, this.b + other.b, this.a + other.a);
    }

    multi(other) {
        return new Color(this.r * other, this.g * other, this.b * other, this.a);
    }

    eq(other) {
        return this.r == other.r && this.g == other.g && this.b == other.b && this.a == other.a;
    }

    toString() {
        const hexR = (this.r).toString(16).padStart(2, '0');
        const hexG = (this.g).toString(16).padStart(2, '0');
        const hexB = (this.b).toString(16).padStart(2, '0');
        if (this.a === 255) {
            return `#${hexR}${hexG}${hexB}`;
        }
        const hexA = (this.a).toString(16).padStart(2, '0');
        return `#${hexR}${hexG}${hexB}${hexA}`;
    }

    copy() {
        return new Color(this.r, this.g, this.b, this.a);
    }
}

function randint(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function printboard(board) {
    let text = "";
    for (let y = 0; y < board.length; y++) {
        for (let x = 0; x < board[y].length; x++) {
            text += String(board[y][x]).padStart(2, "0") + " ";
        }
        text += "\n";
    }
    console.log(text);
}

class Game {
    constructor(size) {
        this.size = size;
        this.badApple();
        this.createGame();
        this.elapsed = 0;
        this.lastTime = 0;
        this.speed = 220;
        this.lastForced = false;
        this.alpha = null;
    }

    updateTime(time) {
        this.elapsed += time - this.lastTime;
        this.lastTime = time;
        this.updateRequest();
    }

    forceUpdate(time) {
        if (this.elapsed < 50 && !this.lastForced) {
            this.alpha = this.find(-2);
            const oldHead = this.maxLoc();
            const newHead = oldHead.add(this.dir);
            if (this.find(1) === null) {
                this.set(this.alpha, -1);
                this.length--;
            } else {
                this.set(this.alpha, 0);
            }
            this.set(newHead, this.get(newHead) - 2);
            if (this.get(newHead) == -3) {
                this.set(newHead, -2)
                this.length++;
            }
        } else {
            this.update();
        }
        this.lastForced = true;
        this.elapsed = 0;
        this.lastTime = time;
    }

    updateRequest() {
        if (this.elapsed >= this.speed) {
            this.lastForced = false;
            this.update();
            this.elapsed %= this.speed;
        } else if (this.elpased >= 5) {
            this.alpha = null;
        }
    }

    getAlpha() {
        if (this.alpha === null) {
            return null;
        }
        const returnableAlpha = this.alpha.copy();
        this.alpha = null;
        return returnableAlpha;
    }

    badApple() {
        const boardScale = Math.sqrt(this.size.y * this.size.x);
        this.maxApple = Math.max(Math.round(-10.2043 + (5.53669 * Math.log(boardScale))), 1);
        this.maxApple *= 1.2;
    }

    toString() {
        let text = `Score: ${this.length - 3}\n`;
        for (let y = 0; y < this.size.y; y++) {
            for (let x = 0; x < this.size.x; x++) {
                const val = this.get(new int2(x, y))
                if (val == 0) { // empty 
                    text += ". ";
                } else if (val > 0) { // body
                    text += "[]";
                } else if (val == -1) { // food
                    text += "()";
                } else if (val == -2) { // head
                    if (this.dir.y == 0) { // L || R
                        if (this.dir.x == 1) {
                            text += "(>"; // R
                        } else {
                            text += "<)"; // L
                        }
                    } else { // U || D
                        if (this.dir.y == 1) {
                            text += "\/";
                        }
                    }
                } else {
                    text += "XX";
                }
            }
            text += "\n";
        }
        return text
    }

    debug() {
        let text = "";
        for (let y = 0; y < this.size.y; y++) {
            for (let x = 0; x < this.size.x; x++) {
                text += String(this.get(new int2(x, y))).padStart(2, "0");
            }
            text += "\n";
        }
        return text;
    }

    maxVal() {
        let highest = -(this.size.y * this.size.x) - 64
        for (let y = 0; y < this.size.y; y++) {
            for (let x = 0; x < this.size.x; x++) {
                highest = Math.max(this.get(new int2(x, y)), highest);
            }
        }
        return highest;
    }

    minVal() {
        let lowest = (this.size.y * this.size.x) + 64
        for (let y = 0; y < this.size.y; y++) {
            for (let x = 0; x < this.size.x; x++) {
                lowest = Math.min(this.get(new int2(x, y)), lowest);
            }
        }
        return lowest;
    }

    maxLoc() {
        let highest = this.maxVal();
        for (let y = 0; y < this.size.y; y++) {
            for (let x = 0; x < this.size.x; x++) {
                if (this.get(new int2(x, y)) == highest) {
                    return new int2(x, y);
                }
            }
        }
    }

    minLoc() {
        let lowest = this.minVal();
        for (let y = 0; y < this.size.y; y++) {
            for (let x = 0; x < this.size.x; x++) {
                if (this.get(new int2(x, y)) == lowest) {
                    return new int2(x, y);
                }
            }
        }
    }

    countAll() {
        let nums = {};
        for (let y = 0; y < this.size.y; y++) {
            for (let x = 0; x < this.size.x; x++) {
                let val = this.get(new int2(x, y));
                if (Object.hasOwn(nums, val)) {
                    nums[val]++;
                } else {
                    nums[val] = 1;
                }
            }
        }
        return nums;
    }

    count(item) {
        let matches = 0;
        for (let y = 0; y < this.size.y; y++) {
            for (let x = 0; x < this.size.x; x++) {
                if (item == this.get(new int2(x, y))) {
                    matches++;
                }
            }
        }
        return matches;
    }

    find(key) {
        for (let y = 0; y < this.size.y; y++) {
            for (let x = 0; x < this.size.x; x++) {
                if (this.get(new int2(x, y)) == key) {
                    return new int2(x, y);
                }
            }
        }
        return null;
    }

    findAll(key) {
        let basket = [];
        for (let y = 0; y < this.size.y; y++) {
            for (let x = 0; x < this.size.x; x++) {
                if (this.get(new int2(x, y)) == key) {
                    basket.push(new int2(x, y));
                }
            }
        }
        return basket;
    }

    contains(item) {
        for (let y = 0; y < this.size.y; y++) {
            for (let x = 0; x < this.size.x; x++) {
                if (this.get(new int2(x, y)) == item) {
                    return true;
                }
            }
        }
        return false;
    }

    get(key) {
        const row = ((key.y % this.size.y) + this.size.y) % this.size.y;
        const col = ((key.x % this.size.x) + this.size.x) % this.size.x;
        return this.board[row][col];
    }

    set(key, value) {
        const row = ((key.y % this.size.y) + this.size.y) % this.size.y;
        const col = ((key.x % this.size.x) + this.size.x) % this.size.x;
        this.board[row][col] = value;
    }

    feed() {
        if (!this.contains(-3)) {
            return;
        }
        this.set(this.find(-3), -2);
        this.length++;
        this.elivate();
    }

    populate() {
        let basket = this.findAll(0);
        while (this.count(-1) < this.maxApple && basket.length !== 0) {
            const index = randint(0, basket.length - 1);
            this.set(basket.splice(index, 1)[0], -1);
        }
    }

    changeDir(dir) {
        let newDir = new int2(dir.x, -dir.y);
        if (newDir.add(this.dir).eq(new int2(0, 0))) {
            return false;
        }
        this.dir = newDir.copy();
        this.forceUpdate(performance.now());
        return true;
    }

    move() {
        const head = this.find(-2);
        this.set(head, this.length);
        this.set(head.add(this.dir), this.get(head.add(this.dir)) - 2);
    }

    winCondition() {
        const fullBoard = this.countAll();
        if (!Object.hasOwn(fullBoard, -2)) {
            return false;
        }
        if ((!Object.hasOwn(fullBoard, -1)) && (!Object.hasOwn(fullBoard, 0))) {
            return true;
        }
        return null;
    }

    finishGame() {
        const running = this.winCondition();
        if (running !== null) {
            if (running) {
                console.log("Winner!");
            } else {
                console.log(`Loser: ${this.length - 3}`);
            }
            this.length = 3;
            this.createGame();
        }
    }

    update() {
        this.finishGame();
        this.move();
        this.feed();
        this.relu();
        this.populate();
    }

    elivate() {
        for (let y = 0; y < this.size.y; y++) {
            for (let x = 0; x < this.size.x; x++) {
                let loc = new int2(x, y)
                if (this.get(loc) >= 0) {
                    this.set(loc, this.get(loc) + 1);
                }
            }
        }
    }

    relu() {
        for (let y = 0; y < this.size.y; y++) {
            for (let x = 0; x < this.size.x; x++) {
                let loc = new int2(x, y);
                if (this.get(loc) >= 0) {
                    this.set(loc, Math.max(this.get(loc) - 1, 0));
                }

            }
        }
    }

    createSnake() {
        this.length = 3;
        this.set(new int2(this.size.x / 3, this.size.y / 2), -2);
    }

    createFood() {
        this.set(new int2(2 * (this.size.x / 3), this.size.y / 2), -1);
        this.populate();
    }

    createBoard() {
        this.board = [];
        for (let y = 0; y < this.size.y; y++) {
            let row = [];
            for (let x = 0; x < this.size.x; x++) {
                row.push(0);
            }
            this.board.push(row);
        }
    }

    createGame() {
        this.createBoard();
        this.createSnake();
        this.createFood();
        this.dir = new int2(1, 0);
    }

    normalize() {
        let tempBoard = [];
        for (let y = 0; y < this.size.y; y++) {
            let tempRow = [];
            for (let x = 0; x < this.size.x; x++) {
                tempRow.push(Math.min(Math.max(this.get(new int2(x, y)), -2), 1));
            }
            tempBoard.push(tempRow);
        }
        return tempBoard;
    }
}

function radiusCircle(val, time, length, phaseShift) {
    if (val <= 0) {
        if (val == 0) {
            return 0.14;
        } else if (val == -1) {
            const phase = ((time - phaseShift) % 1200) / 1200;
            const pulse = (1 + Math.sin(phase * Math.PI * 2)) / 2;
            return 0.42 + (0.18 * pulse);
        }
        return 0.85;
    }
    const taper = Math.min(val, length) / length;
    return 0.3 + (0.5 * taper);
}

function getRadius(val, time, length, phaseShift) {
    return 0.9 * radiusCircle(val, time, length, phaseShift);
}

function renderGame(game, time, canvas, ctx, offsets, prevState) {
    // get canvas size
    const width = canvas.width;
    const height = canvas.height;

    // get scale factor
    const scalar = Math.max(1, Math.floor(Math.min(width / game.size.x, height / game.size.y)));

    // pixels per cell
    const baseRadius = scalar * 0.5;

    // offset to the top left of the grid to put it in the center of the canvas
    const offsetX = (width - (game.size.x * scalar)) / 2;
    const offsetY = (height - (game.size.y * scalar)) / 2;

    // prev states
    let prevRadiuses = prevState[0];
    let prevColors = prevState[1];
    let olderRadiuses = prevState[2];

    const alphaed = game.getAlpha();
    if (alphaed !== null) {
        const val = game.get(alphaed);
        prevRadiuses[alphaed.y][alphaed.x] = getRadius(val, time, game.length, offsets[alphaed.y][alphaed.x]);
        olderRadiuses[alphaed.y][alphaed.x] = prevRadiuses[alphaed.y][alphaed.x];
        if (val == 0) {
            prevColors[alphaed.y][alphaed.x] = new Color(128, 128, 128);
        } else { // val == -1 
            prevColors[alphaed.y][alphaed.x] = new Color(128, 128, 128);
        }
    }

    ctx.clearRect(0, 0, width, height);
    for (let y = 0; y < game.size.y; y++) {
        for (let x = 0; x < game.size.x; x++) {
            const val = game.get(new int2(x, y));
            const phaseShift = offsets[y][x];
            const centerX = offsetX + (x * scalar) + (scalar / 2);
            const centerY = offsetY + (y * scalar) + (scalar / 2);

            // color weigh
            const colorBias = 0.7;

            if (true) {

                // rad weight
                const radBias = 0.8;

                // radius calc
                const targetRad = getRadius(val, time, game.length, phaseShift);
                const prevRad = prevRadiuses[x][y];
                prevRadiuses[x][y] = ((1 - radBias) * targetRad) + (radBias * prevRad)
            } else {
                const damping = 0.22;
                const frequency = 0.42;

                const a = 2 * Math.exp(-damping) * Math.cos(frequency);
                const b = Math.exp(-2 * damping);

                const targetRad = getRadius(val, time, game.length, phaseShift);

                const prevRad = prevRadiuses[x][y];
                const olderRad = olderRadiuses[x][y];

                const newRad = targetRad
                    + a * (prevRad - targetRad)
                    - b * (olderRad - targetRad);

                olderRadiuses[x][y] = prevRad;
                prevRadiuses[x][y] = newRad;
            }

            // https://www.desmos.com/calculator/zeonplwc3k

            // color calc
            let targetColor;
            if (val == -1) { // food
                targetColor = new Color(255, 0, 0);
            } else if (val == -2) { // head
                targetColor = new Color(0, 128, 0);
            } else if (val > 0) { // body
                targetColor = new Color(0, 255, 0);
            } else { // empty
                targetColor = new Color(128, 128, 128);
            }
            const prevRGB = prevColors[x][y];
            prevColors[x][y] = targetColor.multi(1 - colorBias).add(prevRGB.multi(colorBias))
            ctx.fillStyle = prevColors[x][y].toString();

            let projectedRadius = prevRadiuses[x][y] * baseRadius;
            projectedRadius = Math.max(0, Math.min(projectedRadius, 0.765 * baseRadius));

            ctx.beginPath();
            ctx.arc(centerX, centerY, projectedRadius, 0, Math.PI * 2);

            //ctx.fillStyle = "#808080";
            ctx.fill();
        }
    }
    return [prevRadiuses, prevColors, olderRadiuses];
}

// arrow key & wasd key event listener
document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    let direction = null;
    if (key == "arrowup" || key == "w") {
        direction = new int2(0, 1);
    } else if (key == "arrowdown" || key == "s") {
        direction = new int2(0, -1);
    } else if (key == "arrowleft" || key == "a") {
        direction = new int2(-1, 0);
    } else if (key == "arrowright" || key == "d") {
        direction = new int2(1, 0);
    }
    if (direction !== null) {
        event.preventDefault();
        game.changeDir(direction);
    }
});

// create game
const game = new Game(new int2(20, 20));

// get canvas and context
const canvas = document.getElementById("snakeCanvas");
if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error("Snake canvas #snakeCanvas was not found.");
}
const ctx = canvas.getContext("2d");
if (ctx === null) {
    throw new Error("A 2D context could not be created for the Snake canvas.");
}

function resizeCanvas() {
    const container = canvasContainer;
    const containerStyle = window.getComputedStyle(container);
    const horizontalPadding = parseFloat(containerStyle.paddingLeft) + parseFloat(containerStyle.paddingRight);
    const availableWidth = container.clientWidth - horizontalPadding;
    const canvasTop = Math.max(0, canvas.getBoundingClientRect().top);
    const availableHeight = Math.max(1, window.innerHeight - canvasTop - 16);
    const size = Math.max(1, Math.floor(Math.min(availableWidth, availableHeight)));
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;

    const pixelSize = Math.round(size * window.devicePixelRatio);
    if (pixelSize > 0 && (canvas.width !== pixelSize || canvas.height !== pixelSize)) {
        canvas.width = pixelSize;
        canvas.height = pixelSize;
    }
}

const canvasContainer = canvas.parentElement;
const canvasResizeObserver = new ResizeObserver(resizeCanvas);
canvasResizeObserver.observe(canvas);
canvasResizeObserver.observe(canvasContainer);
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// #region Prerendering

let ranOff = [];
for (let y = 0; y < game.size.y; y++) {
    let ranOffRow = [];
    for (let x = 0; x < game.size.x; x++) {
        ranOffRow.push(randint(0, 1200));
    }
    ranOff.push(ranOffRow);
}

const smallest = getRadius(0, 0, 1, 0);
let prevRad = [];
for (let y = 0; y < game.size.y; y++) {
    let prevRow = [];
    for (let x = 0; x < game.size.x; x++) {
        prevRow.push(smallest);
    }
    prevRad.push(prevRow);
}

const baseColor = new Color(128, 128, 128);
let prevRGB = [];
for (let y = 0; y < game.size.y; y++) {
    let rowGB = [];
    for (let x = 0; x < game.size.x; x++) {
        rowGB.push(baseColor);
    }
    prevRGB.push(rowGB);
}

let olderRadiuses = [];
for (let y = 0; y < game.size.y; y++) {
    let olderRow = [];
    for (let x = 0; x < game.size.x; x++) {
        olderRow.push(smallest);
    }
    olderRadiuses.push(olderRow);
}

let prevState = [prevRad, prevRGB, olderRadiuses];

const scoreboard = document.getElementById("snakeScore");

// #endregion

function getBestMove(grid) {
    // ai code
    const rows = grid.length;
    const cols = grid[0].length;

    const directions = [
        new int2(0, -1),
        new int2(-1, 0),
        new int2(1, 0),
        new int2(0, 1)
    ];

    function wrap(pos) {
        return new int2(
            (pos.x + cols) % cols,
            (pos.y + rows) % rows
        );
    }

    function get(pos) {
        return grid[pos.y][pos.x];
    }

    function key(pos) {
        return pos.y * cols + pos.x;
    }

    // Find the snake's head
    let start = null;

    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            if (grid[y][x] === -2) {
                start = new int2(x, y);
            }
        }
    }

    if (start === null) return game.dir;

    // Find all legal starting moves
    const validMoves = directions.filter(dir => {
        const next = wrap(start.add(dir));

        return (
            !dir.add(game.dir).eq(new int2(0, 0)) &&
            get(next) <= 0 &&
            get(next) !== -2
        );
    });

    if (validMoves.length === 0) return game.dir;

    // Search for the nearest reachable apple
    const visited = new Set([key(start)]);
    const queue = [];

    for (const dir of validMoves) {
        const next = wrap(start.add(dir));

        visited.add(key(next));
        queue.push([next, dir]);
    }

    let head = 0;

    while (head < queue.length) {
        const [pos, firstMove] = queue[head++];

        if (get(pos) === -1) {
            return firstMove;
        }

        for (const dir of directions) {
            const next = wrap(pos.add(dir));

            if (
                get(next) > 0 ||
                visited.has(key(next))
            ) continue;

            visited.add(key(next));
            queue.push([next, firstMove]);
        }
    }

    // Count reachable spaces using flood fill
    function countSpace(pos) {
        const seen = new Set([
            key(start),
            key(pos)
        ]);

        const queue = [pos];
        let head = 0;

        while (head < queue.length) {
            const current = queue[head++];

            for (const dir of directions) {
                const next = wrap(current.add(dir));

                if (
                    get(next) > 0 ||
                    seen.has(key(next))
                ) continue;

                seen.add(key(next));
                queue.push(next);
            }
        }

        return queue.length;
    }

    // If no apple is reachable, maximize open space
    let bestMove = validMoves[0];
    let bestScore = -Infinity;

    for (const dir of validMoves) {
        const next = wrap(start.add(dir));
        const score = countSpace(next);

        if (score > bestScore) {
            bestScore = score;
            bestMove = dir;
        }
    }

    return bestMove;
}

// #region Game Loop


function gameLoop(time) {
    if (robot) {
        const move = getBestMove(game.board);

        if (move !== null) {
            game.dir = move.copy();
        }

        game.update();
    } else {
        game.updateTime(time);
    }


    prevState = renderGame(game, time, canvas, ctx, ranOff, prevState);

    requestAnimationFrame(gameLoop);

    scoreboard.textContent = String(game.length - 3)
}

// #endregion

// start game loop
requestAnimationFrame(gameLoop);