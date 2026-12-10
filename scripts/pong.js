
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

    direction(other) {
        return new int2(other.x - this.x, other.y - this.y);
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


class float2 {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }

    add(other) {
        return new float2(this.x + other.x, this.y + other.y);
    }

    sub(other) {
        return new float2(this.x - other.x, this.y - other.y);
    }

    eq(other) {
        return this.x == other.x && this.y == other.y;
    }

    toString() {
        return `(${this.x}, ${this.y})`;
    }

    direction(other) {
        return new float2(other.x - this.x, other.y - this.y);
    }

    distance(other) {
        return Math.sqrt(Math.pow(this.x - other.x, 2) + Math.pow(this.y - other.y, 2));
    }

    length() {
        return this.distance(new float2(0, 0));
    }

    copy() {
        return new float2(this.x, this.y);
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

class Ball {
    constructor() {
        this.pos = new float2(0, 0);
        this.vel = new float2(0, 0);
        this.acc = new float2(0, 0);
    }
}

class Hole {
    constructor(black = false, strength = 1.0, pos = new float2(0, 0)) {
        this.black = black;
        this.strength = strength;
        this.pos = pos;
        this.radius = Math.sqrt(this.strength);
    }

    pushPull(ball) {
        const distance = this.pos.distance(ball.pos) - this.radius;
        const direction = this.pos.direction(ball.pos);
        let force = this.strength / Math.pow(distance, 2);
        if (!this.black) {
            force = -force;
        }
        ball.acc = ball.acc.add(direction.multi(force));
    }
}
