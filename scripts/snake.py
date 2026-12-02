from __future__ import annotations
from typing import Any

# lazy import pyperclip as ppc
import random
import math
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

    def __eq__(self: int2, other: int2) -> bool:
        return self.x == other.x and self.y == other.y

    def __str__(self: int2) -> str:
        return f"({self.x}, {self.y})"

    def distance(self: int2, other: int2 | None = None) -> float:
        if other is None:
            other = int2(0, 0)
        return math.sqrt(((self.x - other.x) ** 2) + ((self.y - other.y) ** 2))

    def length(self: int2) -> float:
        return self.distance()

    def copy(self: int2) -> int2:
        return int2(self.x, self.y)


class Game:
    def __init__(self: Game, size: int2) -> None:
        self.size: int2 = size
        self.badApple()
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

    def badApple(self: Game) -> None:
        board_scale: float = math.sqrt(self.size.y * self.size.x)
        self.maxApple: int = max(round(-10.2043 + (5.53669 * math.log(board_scale))), 1)
        self.maxApple *= 3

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
        text: str = f"Score: {self.length - 3}\n"
        for y in range(self.size.y):
            for x in range(self.size.x):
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
                            text += r"\/"
                        else:
                            text += "/\\"
                else:  # other
                    text += "XX"
            text += "\n"
        return text

    def __repr__(self: Game) -> str:
        text: str = ""
        for y in range(self.size.y):
            for x in range(self.size.x):
                val: int = self[int2(x, y)]
                text += str(val).zfill(2) + " "
            text += "\n"
        return text

    def __len__(self: Game) -> int:
        return self.length

    def maxVal(self: Game) -> int:
        highest: int = -(self.size.y * self.size.x) - 64
        for x in range(self.size.x):
            for y in range(self.size.y):
                highest: int = max(self[int2(x, y)], highest)
        return highest

    def minVal(self: Game) -> int:
        lowest: int = (self.size.y * self.size.x) + 64
        for x in range(self.size.x):
            for y in range(self.size.y):
                lowest: int = min(self[int2(x, y)], lowest)
        return lowest

    def maxLoc(self: Game) -> int2:
        highest: int = self.maxVal()
        for x in range(self.size.x):
            for y in range(self.size.y):
                if highest == self[int2(x, y)]:
                    return int2(x, y)

    def mimLoc(self: Game) -> int2:
        lowest: int = self.minVal()
        for x in range(self.size.x):
            for y in range(self.size.y):
                if lowest == self[int2(x, y)]:
                    return int2(x, y)

    def countAll(self: Game) -> dict[int, int]:
        nums: dict[int, int] = {}
        for x in range(self.size.x):
            for y in range(self.size.y):
                val: int = self[int2(x, y)]
                nums[val] = nums.get(val, 0) + 1
        return nums

    def count(self: Game, item: int) -> int:
        matches: int = 0
        for x in range(self.size.x):
            for y in range(self.size.y):
                if item == self[int2(x, y)]:
                    matches += 1
        return matches

    def find(self: Game, key: int) -> int2 | None:
        for x in range(self.size.x):
            for y in range(self.size.y):
                if key == self[int2(x, y)]:
                    return int2(x, y)
        return None

    def findAll(self: Game, key: int) -> list[int2]:
        basket: list[int2] = []
        for x in range(self.size.x):
            for y in range(self.size.y):
                if key == self[int2(x, y)]:
                    basket.append(int2(x, y))
        return basket

    def __contains__(self: Game, item) -> bool:
        for x in range(self.size.x):
            for y in range(self.size.y):
                if item == self[int2(x, y)]:
                    return True
        return False

    def __getitem__(self: Game, key: int2) -> int:
        return self.board[key.y % self.size.y][key.x % self.size.x]

    def __setitem__(self: Game, key: int2, value: Any) -> None:
        self.board[key.y % self.size.y][key.x % self.size.x] = value

    def feed(self: Game) -> None:
        if -3 not in self:
            return
        self[self.find(-3)] = -2
        self.length += 1
        self.elivate()

    def populate(self: Game) -> None:
        basket: list[int2] = self.findAll(0)
        while self.count(-1) < self.maxApple and len(basket) != 0:
            idx: int = random.randint(0, len(basket) - 1)
            self[basket.pop(idx)] = -1

    def changeDir(self: Game, dir: int2) -> bool:
        dir = int2(dir.x, -dir.y)
        if (dir + self.dir) == int2(0, 0):
            return False
        self.dir = dir
        return True

    def move(self: Game) -> None:
        head: int2 = self.find(-2)
        self[head] = self.length
        self[head + self.dir] -= 2

    def winCondition(self: Game) -> bool | None:
        fullBoard: dict[int, int] = self.countAll()
        if fullBoard.get(-2, 0) == 0:
            return False
        if fullBoard.get(-1, 0) == 0 and fullBoard.get(0, 0) == 0:
            return True
        return None

    def update(self: Game) -> None:
        self.move()
        self.feed()
        self.relu()
        self.populate()
        running: bool | None = self.winCondition()
        if running is not None:
            if running:
                # winner!
                self.createGame()
            else:
                # game over
                self.createGame()

    def elivate(self: Game) -> None:
        for x in range(self.size.x):
            for y in range(self.size.y):
                if self[int2(x, y)] >= 0:
                    self[int2(x, y)] = self[int2(x, y)] + 1

    def relu(self: Game) -> None:
        for x in range(self.size.x):
            for y in range(self.size.y):
                if self[int2(x, y)] >= 0:
                    self[int2(x, y)] = max(self[int2(x, y)] - 1, 0)

    def createSnake(self: Game) -> None:
        self.length: int = 3
        self[int2(self.size.x / 3, self.size.y / 2)] = -2

    def createFood(self: Game) -> None:
        self[int2(2 * (self.size.x / 3), self.size.y / 2)] = -1
        self.populate()

    def createBoard(self: Game) -> None:
        self.board: list[list[int]] = [
            [0 for _ in range(self.size.x)] for _ in range(self.size.y)
        ]

    def createGame(self: Game) -> None:
        self.createBoard()
        self.createSnake()
        self.createFood()
        self.dir: int2 = int2(1, 0)

    def flatten(self: Game) -> list[int]:
        arr: list[int] = []
        # arr: list[int] = [*item for item in self.board]
        for y in range(self.size.y):
            for x in range(self.size.x):
                arr.append(self[int2(x, y)])
        return arr

    def clip(self: Game) -> None:
        if self.size.y > 100 or self.size.x > 100:
            raise ValueError("Game Board Too Large")
        text: str = r"""{
  "version": 11,
  "randomSeed": "01b8ea11992b33d1319345a000bc7cef",
  "userLockedViewport": true,
  "graph": {
    "viewport": {
      "xmin": 0,
      "ymin": 0,
      "zmin": -3,
      "xmax": COLS,
      "ymax": ROWS,
      "zmax": UPPER
    },
    "perspectiveDistortion": 6.25,
    "showPlane3D": false,
    "squareAxes": false,
    "product": "graphing-3d",
    "threeDMode": true,
    "__v12ViewportLatexStash": {
      "xmin": "0",
      "xmax": "COLS",
      "ymin": "0",
      "ymax": "ROWS",
      "zmin": "-3",
      "zmax": "UPPER"
    }
  },
  "expressions": {
    "list": [
      {
        "type": "expression",
        "id": "1",
        "color": "#c74440",
        "latex": "Z=\\left[LIST\\right]"
      },
      {
        "type": "expression",
        "id": "14",
        "color": "#388c46",
        "latex": "\\left(\\operatorname{triangle}\\left(p_{os}+\\left(0,0,N\\right),p_{os}+\\left(1,0,0\\right),p_{os}+\\left(0,1,0\\right)\\right)\\right)\\operatorname{for}p_{os}=\\left(\\operatorname{mod}\\left(\\left[1...\\operatorname{count}\\left(Z\\right)\\right]-1,COLS\\right),\\operatorname{floor}\\left(\\frac{\\left[1...\\operatorname{count}\\left(Z\\right)\\right]-1}{COLS}\\right),Z\\right)"
      },
      {
        "type": "expression",
        "id": "16",
        "color": "#388c30",
        "latex": "\\left(\\operatorname{triangle}\\left(p_{os}+\\left(1,1,-N\\right),p_{os}+\\left(1,0,0\\right),p_{os}+\\left(0,1,0\\right)\\right)\\right)\\operatorname{for}p_{os}=\\left(\\operatorname{mod}\\left(\\left[1...\\operatorname{count}\\left(Z\\right)\\right]-1,COLS\\right),\\operatorname{floor}\\left(\\frac{\\left[1...\\operatorname{count}\\left(Z\\right)\\right]-1}{COLS}\\right),Z\\right)"
      },
      {
        "type": "expression",
        "id": "18",
        "color": "#c74440",
        "latex": "N=0",
        "slider": {
          "hardMin": true,
          "hardMax": true,
          "min": "-0.5",
          "max": "0.5",
          "step": "0.25"
        }
      }
    ]
  },
  "includeFunctionParametersInRandomSeed": true,
  "doNotMigrate3dLineWidthZero": true,
  "doNotMigrateMovablePointStyle": true
}"""
        text = text.replace("COLS", str(self.size.x))
        text = text.replace("ROWS", str(self.size.y))
        text = text.replace("UPPER", str(self.maxVal()))
        text = text.replace("LIST", ",".join(map(str, self.flatten())))
        # ppc.copy(text)


def main() -> None:
    snake: Game = Game(14, 28)
    dirMap: dict[str, int2] = {
        "w": int2(0, 1),
        "a": int2(-1, 0),
        "s": int2(0, -1),
        "d": int2(1, 0),
    }
    while True:
        userInput: str = input(str(snake) + "\nDir: ").lower()
        if userInput == "e":
            print(snake.__repr__())
            continue
        snake.changeDir(dirMap.get(userInput, snake.dir))
        snake.update()
        # snake.clip()


if __name__ == "__main__":
    main()
