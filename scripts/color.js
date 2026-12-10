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