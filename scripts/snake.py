from __future__ import annotations
from typing import Any
import random
import time


class int2:
    def __init__(self: int2, x: int | float, y: int | float) -> None:
        self.x: int = int(x)
        self.y: int = int(y)

    def __add__(self: int2, other: int2) -> int2:
        return int2(self.x + other.x, self.y + other.y)

    def __radd__(self: int2, other: int2) -> int2:
        return self.__add__(other)

    def __sub__(self: int2, other: int2) -> int2:
        return int2(self.x - other.x, self.y - other.y)

    def __rsub__(self: int2, other: int2) -> int2:
        return other.__sub__(self)


class Game:
    def __init__(self: Game, size: int) -> None:
        self.size: int = size
        r"""
        1 -> inf:
        snake's current step in size
        
        0:
        blank square
        
        -1:
        food
        
        -2:
        snake
        
        -3:
        if length needs to be added. Set snake back to -2
        
        Game Over:        
        after updating the length if there is a -3 anywhere, if the minVal != 2, end the game
        """
        self.createGame()

    def __str__(self: Game) -> str:
        r"""
        Snake Body:
        [][][]

        Snake Head:
        (> /\
        <) \/
        
        Empty:
        '. '
        
        Food:
        () or o'
        """
        text: str = ""
        for x in range(self.size):
            for y in range(self.size):
                val: int = self[int2(x, y)]
                if val == 0:  # empty
                    text += ". "  # checkers?
                elif val > 0:  # body
                    text += "[]"
                elif val == -1:  # food
                    text += "()"  # o'
                elif val == -2:  # head
                    if self.dir.y == 0:  # L or R
                        if self.dir.x == 1:
                            text += "(>"
                        else:
                            text += "<)"
                    else:  # U or D
                        if self.dir.y == 1:
                            text += r"/\\"
                        else:
                            text += r"\\/"
                else:  # other
                    text += "XX"
            text += "\n"
        return text

    def __len__(self: Game) -> int:
        return self.length

    def maxVal(self: Game) -> int:
        highest: int = -(self.size**3) - 64
        for x in range(self.size):
            for y in range(self.size):
                highest: int = max(self[int2(x, y)], highest)

    def minVal(self: Game) -> int:
        lowest: int = (self.size**3) + 64
        for x in range(self.size):
            for y in range(self.size):
                lowest: int = min(self[int2(x, y)], lowest)

    def maxLoc(self: Game) -> int2:
        highest: int = self.maxVal()
        for x in range(self.size):
            for y in range(self.size):
                if highest == self[int2(x, y)]:
                    return int2(x, y)

    def mimLoc(self: Game) -> int2:
        lowest: int = self.minVal()
        for x in range(self.size):
            for y in range(self.size):
                if lowest == self[int2(x, y)]:
                    return int2(x, y)

    def countAll(self: Game) -> dict[int, int]:
        nums: dict[int, int] = {}
        for x in range(self.size):
            for y in range(self.size):
                val: int = self[int2(x, y)]
                nums[val] = nums.get(val, 0) + 1
        return nums

    def count(self: Game, item: int) -> int:
        matches: int = 0
        for x in range(self.size):
            for y in range(self.size):
                if item == self[int2(x, y)]:
                    matches += 1
        return matches

    def find(self: Game, key: int) -> int2 | None:
        for x in range(self.size):
            for y in range(self.size):
                if key == self[int2(x, y)]:
                    return int2(x, y)
        return None

    def __contains__(self: Game, item) -> bool:
        for x in range(self.size):
            for y in range(self.size):
                if item == self[int2(x, y)]:
                    return True
        return False

    def __getitem__(self: Game, key: int2) -> int:
        return self.board[key.x][key.y]

    def __setitem__(self: Game, key: int2, value: Any) -> None:
        self.board[key.x][key.y] = value

    def feed(self: Game) -> None:
        if -3 not in self:
            return
        self[self.find(-3)] = 2
        self.length += 1

    def move(self: Game) -> None:
        self.feed()
        if -2 not in self:
            # game over
            self.createGame()
        head: int2 = self.find(-2)
        self[head] = self.length
        self[head + self.dir] = -2

    def relu(self: Game) -> None:
        for x in range(self.size):
            for y in range(self.size):
                if self[int2(x, y)] < 0:
                    continue
                self[int2(x, y)] = max(self[int2(x, y)] - 1, 0)

    def createSnake(self: Game) -> None:
        self.length: int = 3
        self[int2(self.size / 3, self.size / 2)] = -2

    def createFood(self: Game) -> None:
        self[int2(2 * (self.size / 3), self.size / 2)] = -1

    def createBoard(self: Game) -> None:
        self.board: list[list[int]] = [
            [0 for _ in range(self.size)] for _ in range(self.size)
        ]

    def createGame(self: Game) -> None:
        self.createBoard()
        self.createSnake()
        self.createFood()
        self.dir: int2 = int2(1, 0)


def main() -> None:
    snake: Game = Game(8)
    snake.feed()


if __name__ == "__main__":
    main()
