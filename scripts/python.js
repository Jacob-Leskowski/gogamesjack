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

function randint(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

class Game {
    constructor(size) {
        this.size = size;
        this.badApple();
        this.createGame();
    }

    badApple() {
        const boardScale = Math.sqrt(this.size.y * this.size.x);
        this.maxApple = Math.max(Math.round(-10.2043 + (5.53669 * Math.log(boardScale))), 1);
        // this.maxApple *= 3;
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
                console.log("Loser");
            }
            this.createGame();
        }
    }

    update() {
        this.move();
        this.feed();
        this.relu();
        this.populate();
        this.finishGame();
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
}

/*
for (var y = 0; y < rows; y++) {
    for (var x = 0; x < cols; x++) {
    }
}
*/

function radiusCircle(val, time, length) {
    if (val <= 0) {
        if (val == 0) {
            return 0.14;
        } else if (val == -1) {
            const phase = (time % 1200) / 1200;
            const pulse = (1 + Math.sin(phase * Math.PI * 2)) / 2;
            return 0.42 + (0.18 * pulse);
        }
        return 0.85;
    }
    const taper = Math.min(val, length) / length;
    return 0.3 + (0.5 * taper);
}

function getRadius(val, time, length) {
    return 0.9 * radiusCircle(val, time, length);
}

function renderGame(game, time, canvas, ctx) {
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

    ctx.clearRect(0, 0, width, height);
    // draw the grid of circles
    for (let y = 0; y < game.size.y; y++) {
        for (let x = 0; x < game.size.x; x++) {
            const val = game.get(new int2(x, y));
            const radius = getRadius(val, time, game.length);
            const centerX = offsetX + (x * scalar) + (scalar / 2);
            const centerY = offsetY + (y * scalar) + (scalar / 2);

            ctx.beginPath();
            ctx.arc(centerX, centerY, radius * baseRadius, 0, Math.PI * 2);
            if (val == -1) { // food
                ctx.fillStyle = "red";
            } else if (val == -2) { // head
                ctx.fillStyle = "green";
            } else if (val > 0) { // body
                ctx.fillStyle = "lime";
            } else { // empty
                ctx.fillStyle = "#808080";
            }
            ctx.fillStyle = "#808080";
            ctx.fill();
        }
    }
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
if (canvasContainer === null) {
    throw new Error("Snake canvas must be inside a content container.");
}
const canvasResizeObserver = new ResizeObserver(resizeCanvas);
canvasResizeObserver.observe(canvas);
canvasResizeObserver.observe(canvasContainer);
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// game loop
let lastTime = 0;
let elapsed = 0;
function gameLoop(time) {
    elapsed += time - lastTime;
    lastTime = time;

    // update game every 200ms
    if (elapsed >= 200) {
        game.update();
        elapsed %= 200;
    }

    // render game
    renderGame(game, time, canvas, ctx);

    requestAnimationFrame(gameLoop);
}

// start game loop
requestAnimationFrame(gameLoop);