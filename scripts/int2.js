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
