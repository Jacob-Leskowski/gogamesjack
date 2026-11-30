class int2 {
    constructor(x, y) {
        this.x = Math.floor(x);
        this.y = Math.floor(y);
    }

    add(other) {
        return new int2(this.x + other.x, this.y + other.y);
    }

    subtract(other) {
        return new int2(this.x - other.x, this.y - other.y);
    }
}

function fDiv(a, b) {
    return Math.floor(a / b);
}

function fHalf(a) {
    return fDiv(a, 2);
}

class Game {
    constructor(size) {
        this.size = size;
        this.createGame();
    }

    relu() {
        for (var x = 0; x < this.size; x++) {
            for (var y = 0; y < this.size; y++) {
                this.board[x][y] = this.board[x][y] - 1;
                if (this.board[x][y] <= 0) {
                    this.board[x][y] = 0;
                }
            }
        }
    }

    createSnake() {
        this.length = 3;
        this.pos = new int2(this.size / 3, this.size / 2);
    }

    createFood() {
        this.food = [new int2(2 * (this.size / 3), this.size / 2)];
    }

    createBoard() {
        this.board = [];
        for (var i = 0; i < this.size; i++) {
            var row = [];
            for (var j = 0; j < this.size; j++) {
                row.push(0);
            }
            this.board.push(row);
        }
    }

    createGame() {
        this.createSnake();
        this.createFood();
        this.createBoard();
    }
}