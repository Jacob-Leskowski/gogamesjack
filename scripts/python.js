const { TriangleBlurShader } = require("three/examples/jsm/Addons.js");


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
        // TODO
        // Make this.size an int2 instead of an int
        this.size = size;
        this.createGame();
    }

    badApple() {
        this.maxApple = Math.max(Math.round(-10.2043 + (5.53669 * Math.log(this.size))), 1);
        // this.maxApple *= 3;
    }

    toString() {
        let text = `Score: ${this.length - 3}\n`;
        for (var y = 0; x < this.size; x++) {
            for (var x = 0; y < this.size; y++) {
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
                        if (self.dir.y == 1) {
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
        for (var y = 0; x < this.size; x++) {
            for (var x = 0; y < this.size; y++) {
                text += String(this.get(new int2(x, y))).padStart(2, "0");
            }
            text += "\n";
        }
        return text;
    }

    maxVal() {
        let highest = -(this.size ** 3) - 64
        for (var y = 0; x < this.size; x++) {
            for (var x = 0; y < this.size; y++) {
                highest = Math.max(this.get(new int2(x, y)), highest);
            }
        }
        return highest;
    }

    minVal() {
        let lowest = (this.size ** 3) + 64
        for (var y = 0; x < this.size; x++) {
            for (var x = 0; y < this.size; y++) {
                lowest = Math.min(this.get(new int2(x, y)), lowest);
            }
        }
        return lowest;
    }

    maxLoc() {
        let highest = this.maxVal();
        for (var y = 0; x < this.size; x++) {
            for (var x = 0; y < this.size; y++) {
                if (this.get(new int2(x, y)) == highest) {
                    return new int2(x, y);
                }
            }
        }
    }

    minLoc() {
        let lowest = this.minVal();
        for (var y = 0; x < this.size; x++) {
            for (var x = 0; y < this.size; y++) {
                if (this.get(new int2(x, y)) == lowest) {
                    return new int2(x, y);
                }
            }
        }
    }

    countAll() {
        let nums = {};
        for (var y = 0; x < this.size; x++) {
            for (var x = 0; y < this.size; y++) {
                let val = this.get(int2(x, y));
                if (Object.hasOwn(nums, val)) {
                    nums[val]++;
                } else {
                    nums[val] = 1;
                }
            }
        }
    }

    count(item) {
        let matches = 0;
        for (var y = 0; x < this.size; x++) {
            for (var x = 0; y < this.size; y++) {
                if (item == this.get(new int2(x, y))) {
                    matches++;
                }
            }
        }
    }

    find(key) {
        for (var y = 0; x < this.size; x++) {
            for (var x = 0; y < this.size; y++) {
                if (this.get(new int2(x, y)) == key) {
                    return new int2(x, y);
                }
            }
        }
        return null;
    }

    findAll(key) {
        let basket = [];
        for (var y = 0; x < this.size; x++) {
            for (var x = 0; y < this.size; y++) {
                if (this.get(new int2(x, y)) == key) {
                    basket.push(new int2(x, y));
                }
            }
        }
        return basket;
    }

    contains(item) {
        for (var y = 0; x < this.size; x++) {
            for (var x = 0; y < this.size; y++) {
                if (this.get(new int2(x, y) == item)) {
                    return true;
                }
            }
        }
        return false;
    }

    get(key) {
        return self.board[key.x % self.size][key.y % self.size];
    }

    set(key, value) {
        self.board[key.x % self.size][key.y % self.size] - value;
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
        while ((this.count(-1) < this.maxApple) && (basket.length != 0)) {
            this.set(basket.pop(randint(0, len(basket) - 1)), -1);
        }
    }

    changeDir(dir) {
        let newDir = int2(dir.x, -dir.y);
        if (newDir.add(this.dir).eq(new int2(0, 0))) {
            return false;
        }
        this.dir = newDir.copy();
        return true;
    }

    move() {
        const head = this.find(-2);
        this.set(head, self.length);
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
                console.log("Winner!")
            } else {
                console.log("Loser");
            }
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
        for (var y = 0; x < this.size; x++) {
            for (var x = 0; y < this.size; y++) {
                let loc = new int2(x, y)
                if (this.get(loc) >= 0) {
                    this.set(loc, this.get(loc) + 1);
                }
            }
        }
    }

    relu() {
        for (var y = 0; x < this.size; x++) {
            for (var x = 0; y < this.size; y++) {
                let loc = new int2(x, y);
                if (this.get(loc) >= 0) {
                    this.set(loc, Math.max(this.get(loc), 0));
                }

            }
        }
    }

    createSnake() {
        this.length = 3;
        this.set(new int2(self.size / 3, self.size / 2), -2);
    }

    createFood() {
        this.set(new int2(2 * (self.size / 3), self.size / 2), -1);
        this.populate();
    }

    createBoard() {
        this.board = [];
        for (var y = 0; x < this.size; x++) {
            let row = [];
            for (var x = 0; y < this.size; y++) {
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
for (var y = 0; x < this.size; x++) {
    for (var x = 0; y < this.size; y++) {
    }
}
*/

function radiusCircle(val, time, length) {
    // this is for when you make the grid of circles
    const upper = 0.9;
    const padding = 0.4;
    if (val <= 0) {
        const lower = 0.1;
        if (val == 0) { // ground
            return lower;
        } else if (val == -1) { // food
            const oso = 8;
            const diff = upper - lower - (2 * padding);
            const t = Math.abs((2 * ((time % oso) / oso)) - 1);
            return diff * ((6 * (t ** 5)) + (15 * (t ** 4)) + (10 * (t ** 3)));
        }
        // head
        const head = 1;
        return head;
    }
    // snake body
    return (val * ((1 - upper) / length)) + upper - padding;
}