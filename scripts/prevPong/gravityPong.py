# very clearly AI
# this was used as a demo piece because Netwon's laws are weird
# no code used here will be used in the final product
# this is ONLY used as a demo to see what to aim for

"""Gravity Pong: a two-player Pygame experiment with moving gravity holes.

Install: python -m pip install pygame
Run:     python gravity_pong.py

Black holes attract and white holes repel. Waves of zero to two random holes
move through the arena, followed by a five-second gap. A zero-hole wave makes
the gap ten seconds in total. Every hole uses signed distance to its circular
surface for falloff.
"""

from __future__ import annotations

import math
import random
from collections import deque
from dataclasses import dataclass, field

import pygame


WIDTH, HEIGHT = 960, 600
FIELD_TOP, FIELD_BOTTOM = 75, 512
FPS, PHYSICS_HZ = 60, 120
FIXED_DT = 1.0 / PHYSICS_HZ

PADDLE_WIDTH, PADDLE_HEIGHT = 16, 88
PADDLE_SPEED = 480.0
BALL_RADIUS = 9
SERVE_SPEED = 350.0
MAX_BALL_SPEED = 760.0

HOLE_RADIUS = 19.0
DISTANCE_SCALE = 125.0
GLOBAL_ACCELERATION = 500.0
HOLE_INTERACTION_ACCELERATION = 6.0
HOLE_SPEED_CAP = 65.0
HOLE_TRAVEL_TIME = 20.0
WAVE_GAP = 5.0
HOLE_ZOOM_TIME = 0.75
HOLE_SHRINK_TIME = 0.65

BACKGROUND = (5, 8, 24)
TEXT = (232, 239, 250)
MUTED = (141, 157, 181)
BLACK_HOLE_COLOR = (170, 112, 255)
WHITE_HOLE_COLOR = (105, 225, 255)


@dataclass
class Hole:
    position: pygame.Vector2
    signed_strength: float
    velocity: pygame.Vector2 = field(default_factory=pygame.Vector2)
    exit_direction: pygame.Vector2 = field(default_factory=pygame.Vector2)
    radius: float = HOLE_RADIUS
    age: float = 0.0


@dataclass
class HoleEcho:
    position: pygame.Vector2
    velocity: pygame.Vector2
    signed_strength: float
    age: float = 0.0


@dataclass
class WaveCycle:
    holes: list[Hole] = field(default_factory=list)
    echoes: list[HoleEcho] = field(default_factory=list)
    phase: str = "active"
    timer: float = 0.0
    spawned_count: int = 0
    wave_number: int = 0

    def start_wave(self) -> None:
        self.holes.clear()
        self.wave_number += 1
        # 0:1:2 weights make two-hole waves twice as frequent as one-hole waves.
        self.spawned_count = random.choices((0, 1, 2), weights=(1, 1, 2))[0]
        self.phase = "gap" if self.spawned_count == 0 else "active"
        self.timer = 0.0
        for _ in range(self.spawned_count):
            # Start near the middle and drift toward an arena edge in roughly
            # 20 seconds. The exit zoom then carries it out of view.
            for _attempt in range(100):
                position = pygame.Vector2(
                    random.uniform(260, WIDTH - 260),
                    random.uniform(FIELD_TOP + 105, FIELD_BOTTOM - 105),
                )
                if all(
                    position.distance_to(other.position) > 145 for other in self.holes
                ):
                    break
            edge = random.randrange(4)
            if edge == 0:
                target = pygame.Vector2(HOLE_RADIUS - 2, position.y)
            elif edge == 1:
                target = pygame.Vector2(WIDTH - HOLE_RADIUS + 2, position.y)
            elif edge == 2:
                target = pygame.Vector2(position.x, FIELD_TOP + HOLE_RADIUS - 2)
            else:
                target = pygame.Vector2(position.x, FIELD_BOTTOM - HOLE_RADIUS + 2)
            displacement = target - position
            travel_time = random.uniform(18.0, 22.0)
            magnitude = 1.0 + random.uniform(-0.2, 0.2)
            if self.spawned_count == 1:
                magnitude *= 2.0
            signed_strength = random.choice((-1.0, 1.0)) * magnitude
            self.holes.append(
                Hole(
                    position,
                    signed_strength,
                    displacement / travel_time,
                    displacement.normalize(),
                )
            )

    def retire(self, hole: Hole) -> None:
        self.echoes.append(
            HoleEcho(hole.position.copy(), hole.velocity.copy(), hole.signed_strength)
        )
        self.holes.remove(hole)

    def skip_wave(self) -> None:
        if self.phase == "active":
            for hole in self.holes[:]:
                self.retire(hole)
            self.phase = "gap"
            self.timer = 0.0

    def update(self, dt: float) -> None:
        for echo in self.echoes:
            echo.age += dt
            echo.position += echo.velocity * dt
        self.echoes[:] = [echo for echo in self.echoes if echo.age < HOLE_SHRINK_TIME]
        self.timer += dt
        if self.phase == "gap":
            if self.timer >= WAVE_GAP:
                self.start_wave()
            return

        # Compute forces from the old positions so neither hole gets an
        # update-order advantage. A hole's sign determines its effect on its
        # neighbor, just as it does on the ball.
        accelerations = []
        for hole in self.holes:
            others = [other for other in self.holes if other is not hole]
            acceleration = hole_acceleration(hole.position, others)
            acceleration *= HOLE_INTERACTION_ACCELERATION / GLOBAL_ACCELERATION
            # Once the planned travel time has passed, a small outward push
            # prevents a pair from lingering indefinitely in the arena.
            if self.timer > HOLE_TRAVEL_TIME:
                acceleration += hole.exit_direction * 12.0
            accelerations.append(acceleration)

        for hole, acceleration in zip(self.holes, accelerations):
            hole.age += dt
            hole.velocity += acceleration * dt
            if hole.velocity.length_squared() > HOLE_SPEED_CAP**2:
                hole.velocity.scale_to_length(HOLE_SPEED_CAP)
            hole.position += hole.velocity * dt

        if (
            len(self.holes) == 2
            and self.holes[0].position.distance_to(self.holes[1].position)
            <= 2 * HOLE_RADIUS
        ):
            for hole in self.holes[:]:
                self.retire(hole)
        for hole in self.holes[:]:
            if (
                hole.position.x < hole.radius
                or hole.position.x > WIDTH - hole.radius
                or hole.position.y < FIELD_TOP + hole.radius
                or hole.position.y > FIELD_BOTTOM - hole.radius
            ):
                self.retire(hole)
        if not self.holes:
            self.phase = "gap"
            self.timer = 0.0


@dataclass
class Paddle:
    x: float
    y: float = (FIELD_TOP + FIELD_BOTTOM - PADDLE_HEIGHT) / 2
    velocity: float = 0.0

    @property
    def rect(self) -> pygame.Rect:
        return pygame.Rect(round(self.x), round(self.y), PADDLE_WIDTH, PADDLE_HEIGHT)

    def move(self, direction: int, dt: float) -> None:
        old_y = self.y
        self.y = max(
            FIELD_TOP,
            min(FIELD_BOTTOM - PADDLE_HEIGHT, self.y + direction * PADDLE_SPEED * dt),
        )
        self.velocity = (self.y - old_y) / dt


@dataclass
class Ball:
    position: pygame.Vector2 = field(
        default_factory=lambda: pygame.Vector2(
            WIDTH / 2, (FIELD_TOP + FIELD_BOTTOM) / 2
        )
    )
    velocity: pygame.Vector2 = field(
        default_factory=lambda: pygame.Vector2(SERVE_SPEED, 0)
    )
    trail: deque = field(default_factory=lambda: deque(maxlen=32))

    def serve(self, direction: int) -> None:
        self.position.update(WIDTH / 2, (FIELD_TOP + FIELD_BOTTOM) / 2)
        angle = random.uniform(-0.35, 0.35)
        self.velocity.update(
            direction * SERVE_SPEED * math.cos(angle), SERVE_SPEED * math.sin(angle)
        )
        self.trail.clear()


def hole_acceleration(
    ball_position: pygame.Vector2, holes: list[Hole]
) -> pygame.Vector2:
    """Sum a_i = G * direction_i * strength_i / (1 + max(sdf_i, 0) / scale)^2.

    sdf_i = |hole_position_i - ball_position| - hole_radius_i. Positive
    strength pulls toward the hole; negative strength pushes away. The zero
    distance case has no defined direction and contributes zero acceleration.
    """
    acceleration = pygame.Vector2()
    for hole in holes:
        delta = hole.position - ball_position
        center_distance = delta.length()
        if center_distance < 1e-9:
            continue
        sdf = center_distance - hole.radius
        falloff = (1.0 + max(sdf, 0.0) / DISTANCE_SCALE) ** 2
        acceleration += (delta / center_distance) * (
            GLOBAL_ACCELERATION
            * hole.signed_strength
            * min(1.0, hole.age / HOLE_ZOOM_TIME)
            / falloff
        )
    return acceleration


def bounce_from_paddle(ball: Ball, paddle: Paddle, direction: int) -> None:
    """Aim the return using hit position and a little of the paddle's motion."""
    hit = (ball.position.y - (paddle.y + PADDLE_HEIGHT / 2)) / (PADDLE_HEIGHT / 2)
    slope = max(
        -1.6, min(1.6, hit * 1.25 + ball.velocity.y / 650 + paddle.velocity / 1300)
    )
    speed = min(MAX_BALL_SPEED, max(SERVE_SPEED, ball.velocity.length() * 1.035))
    ball.velocity = pygame.Vector2(direction, slope).normalize() * speed
    ball.position.x = (
        paddle.x + PADDLE_WIDTH + BALL_RADIUS
        if direction > 0
        else paddle.x - BALL_RADIUS
    )


def update_ball(
    ball: Ball,
    left: Paddle,
    right: Paddle,
    holes: list[Hole],
    scores: list[int],
    dt: float,
) -> None:
    previous_x = ball.position.x
    ball.velocity += hole_acceleration(ball.position, holes) * dt
    if ball.velocity.length_squared() > MAX_BALL_SPEED**2:
        ball.velocity.scale_to_length(MAX_BALL_SPEED)
    ball.position += ball.velocity * dt

    if ball.position.y - BALL_RADIUS < FIELD_TOP:
        ball.position.y = FIELD_TOP + BALL_RADIUS
        ball.velocity.y = abs(ball.velocity.y)
    elif ball.position.y + BALL_RADIUS > FIELD_BOTTOM:
        ball.position.y = FIELD_BOTTOM - BALL_RADIUS
        ball.velocity.y = -abs(ball.velocity.y)

    left_rect, right_rect = left.rect, right.rect
    if (
        ball.velocity.x < 0
        and previous_x - BALL_RADIUS >= left_rect.right
        and ball.position.x - BALL_RADIUS <= left_rect.right
        and left_rect.top - BALL_RADIUS
        <= ball.position.y
        <= left_rect.bottom + BALL_RADIUS
    ):
        bounce_from_paddle(ball, left, 1)
    elif (
        ball.velocity.x > 0
        and previous_x + BALL_RADIUS <= right_rect.left
        and ball.position.x + BALL_RADIUS >= right_rect.left
        and right_rect.top - BALL_RADIUS
        <= ball.position.y
        <= right_rect.bottom + BALL_RADIUS
    ):
        bounce_from_paddle(ball, right, -1)

    if ball.position.x < -BALL_RADIUS:
        scores[1] += 1
        ball.serve(-1)
    elif ball.position.x > WIDTH + BALL_RADIUS:
        scores[0] += 1
        ball.serve(1)
    else:
        ball.trail.append(ball.position.copy())


def draw_text(
    surface: pygame.Surface,
    font: pygame.font.Font,
    message: str,
    color: tuple[int, int, int],
    position: tuple[int, int],
    anchor: str = "topleft",
) -> None:
    image = font.render(message, True, color)
    rect = image.get_rect()
    setattr(rect, anchor, position)
    surface.blit(image, rect)


def build_backdrop() -> pygame.Surface:
    """Make a reusable nebula and star field without external image assets."""
    backdrop = pygame.Surface((WIDTH, HEIGHT))
    for y in range(HEIGHT):
        blend = y / HEIGHT
        color = (round(5 + blend * 5), round(8 + blend * 5), round(24 + blend * 14))
        pygame.draw.line(backdrop, color, (0, y), (WIDTH, y))

    nebula = pygame.Surface((WIDTH, HEIGHT), pygame.SRCALPHA)
    for center, color, size in (
        ((155, 235), (78, 45, 145), 270),
        ((755, 340), (20, 105, 145), 290),
        ((490, 455), (77, 34, 109), 245),
    ):
        for radius in range(size, 20, -25):
            alpha = round(5 + 17 * (1 - radius / size))
            pygame.draw.circle(nebula, (*color, alpha), center, radius)
    backdrop.blit(nebula, (0, 0))

    stars = random.Random(62024)
    for _ in range(190):
        x, y = stars.randrange(WIDTH), stars.randrange(HEIGHT)
        radius = stars.choices((1, 2, 3), weights=(15, 4, 1))[0]
        brightness = stars.randrange(90, 210)
        pygame.draw.circle(
            backdrop,
            (brightness, brightness, min(255, brightness + 25)),
            (x, y),
            radius,
        )
        if radius == 3:
            pygame.draw.line(backdrop, (brightness // 2,) * 3, (x - 5, y), (x + 5, y))
            pygame.draw.line(backdrop, (brightness // 2,) * 3, (x, y - 5), (x, y + 5))

    pygame.draw.rect(
        backdrop,
        (
            7,
            12,
            30,
        ),
        (0, 0, WIDTH, FIELD_TOP),
    )
    pygame.draw.rect(
        backdrop,
        (
            7,
            12,
            30,
        ),
        (0, FIELD_BOTTOM, WIDTH, HEIGHT - FIELD_BOTTOM),
    )
    pygame.draw.line(backdrop, (66, 104, 153), (0, FIELD_TOP), (WIDTH, FIELD_TOP), 2)
    pygame.draw.line(
        backdrop, (66, 104, 153), (0, FIELD_BOTTOM), (WIDTH, FIELD_BOTTOM), 2
    )
    pygame.draw.circle(
        backdrop, (30, 54, 87), (WIDTH // 2, (FIELD_TOP + FIELD_BOTTOM) // 2), 167, 1
    )
    pygame.draw.circle(
        backdrop, (25, 45, 76), (WIDTH // 2, (FIELD_TOP + FIELD_BOTTOM) // 2), 103, 1
    )
    for y in range(FIELD_TOP + 11, FIELD_BOTTOM - 10, 26):
        pygame.draw.line(
            backdrop, (64, 83, 112), (WIDTH // 2, y), (WIDTH // 2, y + 10), 1
        )
    return backdrop


def draw_holes(
    surface: pygame.Surface, cycle: WaveCycle, font: pygame.font.Font, elapsed: float
) -> None:
    previous_clip = surface.get_clip()
    surface.set_clip(pygame.Rect(0, FIELD_TOP, WIDTH, FIELD_BOTTOM - FIELD_TOP))
    glow = pygame.Surface((WIDTH, HEIGHT), pygame.SRCALPHA)
    visuals = []
    for echo in cycle.echoes:
        progress = min(1.0, echo.age / HOLE_SHRINK_TIME)
        visuals.append(
            (echo.position, echo.signed_strength, (1 - progress) ** 2, progress, False)
        )
    for hole in cycle.holes:
        progress = min(1.0, hole.age / HOLE_ZOOM_TIME)
        zoom = 1 - (1 - progress) ** 3
        visuals.append((hole.position, hole.signed_strength, zoom, 0.0, True))

    for position, strength, scale, burst, _active in visuals:
        if scale < 0.01:
            continue
        center = (round(position.x), round(position.y))
        black = strength > 0
        color = BLACK_HOLE_COLOR if black else WHITE_HOLE_COLOR
        power = min(2.4, abs(strength))
        spread = scale * (0.85 + power * 0.16)
        for radius, alpha in ((115, 12), (88, 19), (62, 28), (42, 45), (29, 68)):
            pygame.draw.circle(
                glow, (*color, alpha), center, max(1, round(radius * spread))
            )
        pulse = 5 * math.sin(elapsed * 3.2 + center[0] * 0.02)
        for radius, alpha, width in (
            (44, 105, 2),
            (76, 72, 2),
            (112, 40, 2),
            (162, 20, 1),
        ):
            ring_radius = max(2, round((radius + pulse) * spread * (1 + burst * 0.32)))
            pygame.draw.circle(glow, (*color, alpha), center, ring_radius, width)
        for index in range(18):
            theta = index * math.tau / 18 + elapsed * (0.75 if black else -0.75)
            orbit = (33 + (index % 6) * 12) * spread
            point = (
                round(center[0] + math.cos(theta) * orbit),
                round(center[1] + math.sin(theta) * orbit * 0.72),
            )
            pygame.draw.circle(
                glow,
                (*color, 100 + (index % 3) * 35),
                point,
                max(1, round((1 + index % 3) * scale)),
            )
    surface.blit(glow, (0, 0))

    for position, strength, scale, _burst, active in visuals:
        if scale < 0.01:
            continue
        center = (round(position.x), round(position.y))
        black = strength > 0
        color = BLACK_HOLE_COLOR if black else WHITE_HOLE_COLOR
        radius = max(1, round(HOLE_RADIUS * scale))
        pygame.draw.circle(surface, color, center, radius + max(1, round(4 * scale)), 2)
        pygame.draw.circle(
            surface, (4, 4, 12) if black else (223, 252, 255), center, radius
        )
        pygame.draw.circle(
            surface,
            (60, 29, 105) if black else (112, 218, 250),
            center,
            max(1, round(5 * scale)),
            2 if black else 0,
        )
        if active and scale > 0.8:
            draw_text(
                surface,
                font,
                f"{abs(strength):.2f}x",
                color,
                (center[0], center[1] + 29),
                "midtop",
            )
    surface.set_clip(previous_clip)


def draw_ball(surface: pygame.Surface, ball: Ball) -> None:
    glow = pygame.Surface((WIDTH, HEIGHT), pygame.SRCALPHA)
    trail = list(ball.trail)
    for index, point in enumerate(trail):
        fraction = (index + 1) / max(1, len(trail))
        pygame.draw.circle(
            glow,
            (149, 240, 208, round(8 + 95 * fraction)),
            (round(point.x), round(point.y)),
            round(2 + 5 * fraction),
        )
    center = (round(ball.position.x), round(ball.position.y))
    pygame.draw.circle(glow, (95, 245, 190, 45), center, BALL_RADIUS + 14)
    surface.blit(glow, (0, 0))
    pygame.draw.circle(surface, (101, 243, 190), center, BALL_RADIUS + 2)
    pygame.draw.circle(surface, (238, 255, 248), center, BALL_RADIUS)


def draw_scene(
    screen: pygame.Surface,
    ball: Ball,
    left: Paddle,
    right: Paddle,
    cycle: WaveCycle,
    scores: list[int],
    paused: bool,
    fonts: tuple[pygame.font.Font, ...],
    elapsed: float,
    backdrop: pygame.Surface,
) -> None:
    small, medium, large = fonts
    screen.blit(backdrop, (0, 0))
    draw_holes(screen, cycle, small, elapsed)
    for paddle, color in ((left, (133, 227, 255)), (right, (255, 188, 151))):
        pygame.draw.rect(screen, color, paddle.rect, border_radius=7)
        pygame.draw.rect(
            screen, (245, 250, 255), paddle.rect.inflate(-8, -14), border_radius=3
        )
        pygame.draw.line(
            screen,
            color,
            (round(paddle.x + 8), round(paddle.y - 8)),
            (round(paddle.x + 8), round(paddle.y - 3)),
            2,
        )
        pygame.draw.line(
            screen,
            color,
            (round(paddle.x + 8), round(paddle.y + PADDLE_HEIGHT + 3)),
            (round(paddle.x + 8), round(paddle.y + PADDLE_HEIGHT + 8)),
            2,
        )
    draw_ball(screen, ball)

    draw_text(
        screen, large, str(scores[0]), (133, 227, 255), (WIDTH // 2 - 45, 31), "center"
    )
    draw_text(
        screen, large, str(scores[1]), (255, 188, 151), (WIDTH // 2 + 45, 31), "center"
    )
    draw_text(screen, medium, "GRAVITY PONG", TEXT, (22, 10))
    draw_text(screen, small, "COSMIC ARENA", (143, 116, 209), (23, 39))
    if cycle.phase == "gap":
        label = "Quiet wave" if cycle.spawned_count == 0 else "Next wave"
        wave_status = f"{label}  {max(0, WAVE_GAP - cycle.timer):.1f}s"
    else:
        wave_status = f"WAVE {cycle.wave_number}   {len(cycle.holes)} ACTIVE"
    draw_text(screen, small, wave_status, (177, 211, 251), (WIDTH - 22, 25), "topright")

    draw_text(
        screen,
        small,
        "W / S  left paddle     UP / DOWN  right paddle     0-2 gravity holes per wave",
        TEXT,
        (18, 529),
    )
    draw_text(
        screen,
        small,
        "Single holes have double power  |  Empty waves add 5 seconds to the gap",
        TEXT,
        (18, 551),
    )
    draw_text(
        screen,
        small,
        "MIDDLE CLICK  remove nearest     C  skip wave     SPACE  pause     R  reset     ESC  quit",
        MUTED,
        (18, 575),
    )
    if paused:
        shade = pygame.Surface((WIDTH, FIELD_BOTTOM - FIELD_TOP), pygame.SRCALPHA)
        shade.fill((3, 7, 15, 145))
        screen.blit(shade, (0, FIELD_TOP))
        draw_text(
            screen,
            large,
            "PAUSED",
            TEXT,
            (WIDTH // 2, (FIELD_TOP + FIELD_BOTTOM) // 2),
            "center",
        )
    pygame.display.flip()


def main() -> None:
    pygame.init()
    screen = pygame.display.set_mode((WIDTH, HEIGHT))
    pygame.display.set_caption("Gravity Pong")
    clock = pygame.time.Clock()
    backdrop = build_backdrop()
    fonts = (
        pygame.font.SysFont("arial", 17),
        pygame.font.SysFont("arial", 24, bold=True),
        pygame.font.SysFont("arial", 35, bold=True),
    )

    left = Paddle(38)
    right = Paddle(WIDTH - 38 - PADDLE_WIDTH)
    ball = Ball()
    ball.serve(random.choice((-1, 1)))
    cycle = WaveCycle()
    cycle.start_wave()
    scores = [0, 0]
    paused = False
    accumulator = 0.0
    elapsed = 0.0
    running = True

    while running:
        frame_time = min(clock.tick(FPS) / 1000.0, 0.25)
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
            elif event.type == pygame.KEYDOWN:
                if event.key == pygame.K_ESCAPE:
                    running = False
                elif event.key == pygame.K_SPACE:
                    paused = not paused
                    accumulator = 0.0
                elif event.key == pygame.K_c:
                    cycle.skip_wave()
                elif event.key == pygame.K_r:
                    scores[:] = [0, 0]
                    cycle = WaveCycle()
                    cycle.start_wave()
                    left.y = right.y = (FIELD_TOP + FIELD_BOTTOM - PADDLE_HEIGHT) / 2
                    left.velocity = right.velocity = 0.0
                    ball.serve(random.choice((-1, 1)))
                    paused = False
                    accumulator = 0.0
            elif event.type == pygame.MOUSEBUTTONDOWN:
                if event.button == 2 and cycle.holes:
                    position = pygame.Vector2(event.pos)
                    nearest = min(
                        cycle.holes,
                        key=lambda hole: hole.position.distance_squared_to(position),
                    )
                    cycle.retire(nearest)

        if not paused and running:
            accumulator += frame_time
            elapsed += frame_time
            keys = pygame.key.get_pressed()
            left_direction = int(keys[pygame.K_s]) - int(keys[pygame.K_w])
            right_direction = int(keys[pygame.K_DOWN]) - int(keys[pygame.K_UP])
            while accumulator >= FIXED_DT:
                left.move(left_direction, FIXED_DT)
                right.move(right_direction, FIXED_DT)
                cycle.update(FIXED_DT)
                update_ball(ball, left, right, cycle.holes, scores, FIXED_DT)
                accumulator -= FIXED_DT
        draw_scene(
            screen, ball, left, right, cycle, scores, paused, fonts, elapsed, backdrop
        )

    pygame.quit()


if __name__ == "__main__":
    main()
