type Flake = { x: number; y: number; vx: number; vy: number; depth: number; phase: number };
type Crumb = { x: number; y: number; vx: number; vy: number; radius: number; area: number };
type Spot = { angle: number; distance: number; size: number };
type Grain = { x: number; lift: number };
type Ball = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  outline: number[];
  spots: Spot[];
};

// Every other frame of a 120 Hz screen is enough for drifting snow, and costs half the power.
const MIN_FRAME_MS = 10;
const COLUMN = 3;
const GRAVITY = 1800;
const MAX_BALLS = 12;
const MAX_THROW = 2400;
const SHATTER_SPEED = 1000;
// Neighbouring columns slide once they differ by more than this, about 37 degrees.
const REPOSE = COLUMN * 0.75;
const SLIDES_PER_FRAME = 6;
// Loose snow keeps this share of its area when it is pressed into a ball.
const PACKING = 0.55;
const KERNEL = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((offset) => ({
  offset,
  weight: (1 + Math.cos((Math.PI * offset) / 5)) / 10,
}));

const between = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function startSnow(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("The snow canvas has no 2D context");
  const root = document.documentElement;

  let width = 0;
  let height = 0;
  let depthLimit = 0;
  let drift = new Float32Array(0);
  let grains: Grain[] = [];
  let flakes: Flake[] = [];
  let crumbs: Crumb[] = [];
  let balls: Ball[] = [];
  let held: { ball: Ball; pointerId: number } | null = null;
  let lastFrame = performance.now();
  const pointer = { x: -1000, y: -1000, vx: 0, vy: 0, time: 0 };

  const readColors = () => {
    const styles = getComputedStyle(root);
    const token = (name: string) => {
      const color = styles.getPropertyValue(name).trim();
      if (color === "") throw new Error(`The ${name} colour token is not defined`);
      return color;
    };
    return {
      flake: token("--snow-flake"),
      crest: token("--snow-crest"),
      body: token("--snow"),
      shade: token("--snow-shade"),
      ballLight: token("--snowball-light"),
      ball: token("--snowball"),
      ballShade: token("--snowball-shade"),
    };
  };
  let colors = readColors();

  const columnAt = (x: number) => clamp(Math.floor(x / COLUMN), 0, drift.length - 1);
  const depthOf = (column: number) => {
    const depth = drift[column];
    if (depth === undefined) throw new Error(`There is no snow column ${column}`);
    return depth;
  };
  const surfaceAt = (x: number) => height - depthOf(columnAt(x));

  const deposit = (x: number, area: number) => {
    const center = Math.floor(x / COLUMN);
    for (const { offset, weight } of KERNEL) {
      // Snow that lands past an edge folds back, so the walls do not collect a spike.
      const target = Math.abs(center + offset + 0.5) - 0.5;
      const beyond = Math.max(0, target - drift.length + 0.5) * 2;
      const column = clamp(Math.round(target - beyond), 0, drift.length - 1);
      drift[column] = depthOf(column) + (area * weight) / COLUMN;
    }
  };

  const createFlake = (y: number): Flake => {
    const depth = between(0.3, 1);
    return {
      x: between(-60, width + 60),
      y,
      vx: 0,
      vy: 35 + 80 * depth,
      depth,
      phase: between(0, Math.PI * 2),
    };
  };

  const settle = (dt: number) => {
    const pairs = drift.length - 1;
    const smoothing = (0.35 * dt) / SLIDES_PER_FRAME;
    for (let slide = 0; slide < SLIDES_PER_FRAME; slide++) {
      for (let step = 0; step < pairs; step++) {
        // Alternating the direction keeps the sweep from pushing snow to one side.
        const column = slide % 2 === 0 ? step : pairs - 1 - step;
        const left = depthOf(column);
        const right = depthOf(column + 1);
        const difference = left - right;
        const excess = Math.max(0, Math.abs(difference) - REPOSE);
        const flow = difference * smoothing + (Math.sign(difference) * excess) / 3;
        drift[column] = left - flow;
        drift[column + 1] = right + flow;
      }
    }
    for (const [column, depth] of drift.entries()) {
      if (depth > depthLimit) drift[column] = depth - (depth - depthLimit) * 0.2 * dt;
    }
  };

  const moveFlakes = (dt: number, time: number) => {
    const wind = Math.sin(time * 0.13) * 22 + Math.sin(time * 0.37 + 2) * 12;
    const blend = Math.min(1, 2 * dt);
    for (const [index, flake] of flakes.entries()) {
      const drag = (wind + Math.sin(time * 1.3 + flake.phase) * 16) * flake.depth;
      flake.vx += (drag - flake.vx) * blend;
      flake.vy += (35 + 80 * flake.depth - flake.vy) * blend;
      const distance = Math.hypot(flake.x - pointer.x, flake.y - pointer.y);
      if (distance < 110) {
        const push = (1 - distance / 110) * 6 * dt;
        flake.vx += pointer.vx * push;
        flake.vy += pointer.vy * push;
      }
      flake.x += flake.vx * dt;
      flake.y += flake.vy * dt;
      if (flake.x < -80 || flake.x > width + 80) {
        flakes[index] = createFlake(-10);
      } else if (flake.y >= surfaceAt(flake.x)) {
        const room = Math.max(0, 1 - depthOf(columnAt(flake.x)) / depthLimit);
        if (flake.x >= 0 && flake.x <= width) {
          deposit(flake.x, (1 + 2.6 * flake.depth) ** 2 * 9 * room);
        }
        flakes[index] = createFlake(-10);
      }
    }
  };

  const moveCrumbs = (dt: number) => {
    crumbs = crumbs.filter((crumb) => {
      crumb.vy += GRAVITY * 0.6 * dt;
      crumb.x += crumb.vx * dt;
      if (crumb.x < 0 || crumb.x > width) {
        crumb.x = clamp(crumb.x, 0, width);
        crumb.vx *= -0.3;
      }
      crumb.y += crumb.vy * dt;
      if (crumb.y < surfaceAt(crumb.x)) return true;
      deposit(crumb.x, crumb.area);
      return false;
    });
  };

  const shatter = (ball: Ball) => {
    if (!balls.includes(ball)) return;
    balls = balls.filter((other) => other !== ball);
    const loose = (Math.PI * ball.radius ** 2) / PACKING;
    const count = Math.round(12 + ball.radius * 0.6);
    for (let index = 0; index < count; index++) {
      deposit(ball.x + between(-1, 1) * between(0, 1.6) * ball.radius, loose / count / 2);
      const angle = between(-Math.PI, 0);
      const speed = between(80, 420);
      crumbs.push({
        x: ball.x + Math.cos(angle) * ball.radius * 0.6,
        y: ball.y + Math.sin(angle) * ball.radius * 0.6,
        vx: Math.cos(angle) * speed + ball.vx * 0.25,
        vy: Math.sin(angle) * speed,
        radius: between(1.4, 2 + ball.radius * 0.08),
        area: loose / count / 2,
      });
    }
  };

  const gather = (ball: Ball, travel: number) => {
    if (ball.radius >= Math.min(44, width * 0.12)) return;
    let taken = 0;
    const last = columnAt(ball.x + ball.radius);
    for (let column = columnAt(ball.x - ball.radius); column <= last; column++) {
      const across = (column + 0.5) * COLUMN - ball.x;
      const underside = ball.y + Math.sqrt(Math.max(0, ball.radius ** 2 - across ** 2));
      const depth = depthOf(column);
      const amount = Math.min(depth, travel * 0.35, underside - (height - depth));
      if (amount <= 0) continue;
      drift[column] = depth - amount;
      taken += amount * COLUMN;
    }
    ball.radius = Math.sqrt(ball.radius ** 2 + (taken * PACKING) / Math.PI);
  };

  const restingHeight = (ball: Ball) => {
    let rest = height - ball.radius;
    const last = columnAt(ball.x + ball.radius);
    for (let column = columnAt(ball.x - ball.radius); column <= last; column++) {
      const across = (column + 0.5) * COLUMN - ball.x;
      const reach = Math.sqrt(Math.max(0, ball.radius ** 2 - across ** 2));
      rest = Math.min(rest, height - depthOf(column) - reach);
    }
    const sink = Math.min(ball.radius * 0.2, depthOf(columnAt(ball.x)));
    return Math.min(height - ball.radius, rest + sink);
  };

  const carry = (ball: Ball, dt: number) => {
    const follow = 1 - Math.exp((-32 / (1 + ball.radius / 30)) * dt);
    const dx = (clamp(pointer.x, ball.radius, width - ball.radius) - ball.x) * follow;
    const dy = (Math.min(pointer.y, height - ball.radius) - ball.y) * follow;
    ball.x += dx;
    ball.y += dy;
    ball.vx += (dx / dt - ball.vx) * 0.4;
    ball.vy += (dy / dt - ball.vy) * 0.4;
    if (ball.y + ball.radius > surfaceAt(ball.x)) ball.angle += dx / ball.radius;
    gather(ball, Math.hypot(dx, dy));
  };

  const roll = (ball: Ball, dt: number) => {
    ball.vy += GRAVITY * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.x < ball.radius || ball.x > width - ball.radius) {
      if (Math.abs(ball.vx) > SHATTER_SPEED) {
        shatter(ball);
        return;
      }
      ball.x = clamp(ball.x, ball.radius, width - ball.radius);
      ball.vx *= -0.35;
    }
    const rest = restingHeight(ball);
    if (ball.y < rest) return;
    if (ball.vy > SHATTER_SPEED) {
      shatter(ball);
      return;
    }
    ball.y = rest;
    ball.vy = ball.vy > 160 ? ball.vy * -0.2 : 0;
    const slope =
      (surfaceAt(ball.x + ball.radius) - surfaceAt(ball.x - ball.radius)) / (ball.radius * 2);
    if (Math.abs(slope) < 0.3 && Math.abs(ball.vx) < 12) {
      ball.vx = 0;
      return;
    }
    ball.vx = (ball.vx + GRAVITY * 0.5 * slope * dt) * Math.exp(-1.4 * dt);
    const travel = ball.vx * dt;
    ball.angle += travel / ball.radius;
    gather(ball, Math.abs(travel));
  };

  const collide = (first: Ball, second: Ball) => {
    const dx = second.x - first.x;
    const dy = second.y - first.y;
    const distance = Math.hypot(dx, dy);
    const reach = first.radius + second.radius;
    if (distance === 0 || distance >= reach) return;
    const nx = dx / distance;
    const ny = dy / distance;
    const carried = held === null ? null : held.ball;
    const relative = Math.hypot(second.vx - first.vx, second.vy - first.vy);
    // Snow sticks: a ball set down gently near the top of another one stays there.
    if (Math.abs(nx) < 0.55 && relative < 240) {
      const [upper, lower] = dy > 0 ? [first, second] : [second, first];
      if (upper === carried || lower === carried) return;
      upper.y = lower.y - Math.sqrt(reach ** 2 - dx ** 2);
      upper.vx = lower.vx;
      upper.vy = Math.min(upper.vy, lower.vy);
      return;
    }
    const closing = (first.vx - second.vx) * nx + (first.vy - second.vy) * ny;
    if (closing > SHATTER_SPEED && first !== carried && second !== carried) {
      shatter(first.radius < second.radius ? first : second);
      return;
    }
    const firstMass = first === carried ? Infinity : first.radius ** 2;
    const secondMass = second === carried ? Infinity : second.radius ** 2;
    const firstShare = 1 / (1 + firstMass / secondMass);
    const secondShare = 1 / (1 + secondMass / firstMass);
    const overlap = reach - distance;
    const impulse = Math.max(0, closing) * 1.2;
    first.x -= nx * overlap * firstShare;
    first.y -= ny * overlap * firstShare;
    first.vx -= nx * impulse * firstShare;
    first.vy -= ny * impulse * firstShare;
    second.x += nx * overlap * secondShare;
    second.y += ny * overlap * secondShare;
    second.vx += nx * impulse * secondShare;
    second.vy += ny * impulse * secondShare;
  };

  const moveBalls = (dt: number) => {
    for (const ball of balls) {
      if (held !== null && held.ball === ball) carry(ball, dt);
      else roll(ball, dt);
    }
    for (const [index, first] of balls.entries()) {
      for (const second of balls.slice(index + 1)) collide(first, second);
    }
  };

  const drawBall = (ball: Ball) => {
    const { x, y, radius } = ball;
    const light = context.createRadialGradient(
      x - radius * 0.35,
      y - radius * 0.4,
      radius * 0.1,
      x,
      y,
      radius,
    );
    light.addColorStop(0, colors.ballLight);
    light.addColorStop(0.6, colors.ball);
    light.addColorStop(1, colors.ballShade);
    context.fillStyle = light;
    context.beginPath();
    const rim = ball.outline.map((reach, index) => {
      const angle = ball.angle + (index / ball.outline.length) * Math.PI * 2;
      return { x: x + Math.cos(angle) * radius * reach, y: y + Math.sin(angle) * radius * reach };
    });
    let previous = rim.at(-1);
    if (previous === undefined) throw new Error("The snowball has no outline");
    for (const point of [...rim, ...rim.slice(0, 1)]) {
      const middleX = (previous.x + point.x) / 2;
      const middleY = (previous.y + point.y) / 2;
      context.quadraticCurveTo(previous.x, previous.y, middleX, middleY);
      previous = point;
    }
    context.closePath();
    context.fill();
    context.fillStyle = colors.ballShade;
    context.globalAlpha = 0.2;
    context.beginPath();
    for (const spot of ball.spots) {
      const spotX = x + Math.cos(ball.angle + spot.angle) * spot.distance * radius;
      const spotY = y + Math.sin(ball.angle + spot.angle) * spot.distance * radius;
      context.moveTo(spotX + spot.size * radius, spotY);
      context.arc(spotX, spotY, spot.size * radius, 0, Math.PI * 2);
    }
    context.fill();
    context.globalAlpha = 1;
  };

  const drawDrift = (inset: number) => {
    context.beginPath();
    context.moveTo(0, height + 2);
    context.lineTo(0, height - Math.max(0, depthOf(0) - inset));
    for (const [column, depth] of drift.entries()) {
      context.lineTo((column + 0.5) * COLUMN, height - Math.max(0, depth - inset));
    }
    context.lineTo(width, height - Math.max(0, depthOf(drift.length - 1) - inset));
    context.lineTo(width, height + 2);
    context.fill();
  };

  const draw = () => {
    context.clearRect(0, 0, width, height);
    context.fillStyle = colors.flake;
    for (const flake of flakes) {
      context.globalAlpha = 0.35 + 0.6 * flake.depth;
      context.beginPath();
      context.arc(flake.x, flake.y, 1 + 2.6 * flake.depth, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    for (const ball of balls) drawBall(ball);

    context.fillStyle = colors.crest;
    drawDrift(0);
    const packed = context.createLinearGradient(0, height - depthLimit, 0, height);
    packed.addColorStop(0, colors.body);
    packed.addColorStop(1, colors.shade);
    context.fillStyle = packed;
    drawDrift(1.5);
    context.fillStyle = colors.ballShade;
    context.globalAlpha = 0.6;
    for (const grain of grains) {
      if (grain.lift < depthOf(columnAt(grain.x)) - 3) {
        context.fillRect(grain.x, height - grain.lift, 1.2, 1.2);
      }
    }
    context.globalAlpha = 1;

    context.fillStyle = colors.flake;
    context.beginPath();
    for (const crumb of crumbs) {
      context.moveTo(crumb.x + crumb.radius, crumb.y);
      context.arc(crumb.x, crumb.y, crumb.radius, 0, Math.PI * 2);
    }
    context.fill();
  };

  const resize = () => {
    const previous = drift;
    const lift = canvas.clientHeight - height;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    depthLimit = Math.min(64, height * 0.08);
    const scale = Math.min(2, window.devicePixelRatio);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    drift = new Float32Array(Math.ceil(width / COLUMN));
    drift.set(previous.subarray(0, drift.length));
    grains = Array.from({ length: Math.round((width * depthLimit) / 180) }, () => ({
      x: between(0, width),
      lift: between(1, depthLimit * 1.5),
    }));
    for (const ball of balls) {
      ball.x = clamp(ball.x, ball.radius, width - ball.radius);
      ball.y += lift;
    }
    const count = Math.round(clamp((width * height) / 9000, 40, 180));
    flakes = flakes.slice(0, count);
    while (flakes.length < count) flakes.push(createFlake(between(-0.2, 0.95) * height));
    draw();
  };

  const frame = (now: number) => {
    requestAnimationFrame(frame);
    if (now - lastFrame < MIN_FRAME_MS) return;
    const dt = clamp((now - lastFrame) / 1000, 0.001, 1 / 30);
    lastFrame = now;
    const calm = Math.exp(-6 * dt);
    pointer.vx *= calm;
    pointer.vy *= calm;
    moveFlakes(dt, now / 1000);
    moveCrumbs(dt);
    moveBalls(dt);
    settle(dt);
    draw();
  };

  const ballAt = (x: number, y: number) =>
    balls.findLast((ball) => Math.hypot(ball.x - x, ball.y - y) < ball.radius + 6);
  const isOnSnow = (x: number, y: number) => {
    const depth = depthOf(columnAt(x));
    return depth > 4 && y > height - depth - 4;
  };
  const isControl = (target: EventTarget | null) =>
    target instanceof Element && target.closest("a, button") !== null;

  const trackPointer = (event: PointerEvent) => {
    const elapsed = Math.max(1, event.timeStamp - pointer.time) / 1000;
    if (elapsed < 0.1) {
      pointer.vx = clamp((event.pageX - pointer.x) / elapsed, -MAX_THROW, MAX_THROW);
      pointer.vy = clamp((event.pageY - pointer.y) / elapsed, -MAX_THROW, MAX_THROW);
    }
    pointer.x = event.pageX;
    pointer.y = event.pageY;
    pointer.time = event.timeStamp;
  };

  const grab = (event: PointerEvent) => {
    if (held !== null || event.button !== 0 || isControl(event.target)) return;
    trackPointer(event);
    let ball = ballAt(pointer.x, pointer.y);
    if (ball === undefined) {
      if (!isOnSnow(pointer.x, pointer.y)) return;
      const [oldest] = balls;
      if (oldest !== undefined && balls.length >= MAX_BALLS) shatter(oldest);
      ball = {
        x: pointer.x,
        y: pointer.y,
        vx: 0,
        vy: 0,
        radius: 7,
        angle: 0,
        outline: Array.from({ length: 16 }, () => between(0.97, 1.06)),
        spots: Array.from({ length: 9 }, () => ({
          angle: between(0, Math.PI * 2),
          distance: between(0.15, 0.8),
          size: between(0.04, 0.12),
        })),
      };
      balls.push(ball);
    }
    held = { ball, pointerId: event.pointerId };
    root.style.cursor = "grabbing";
  };

  const release = (event: PointerEvent) => {
    if (held === null || held.pointerId !== event.pointerId) return;
    held.ball.vx = clamp(held.ball.vx, -MAX_THROW, MAX_THROW);
    held.ball.vy = clamp(held.ball.vy, -MAX_THROW, MAX_THROW);
    held = null;
    root.style.cursor = "";
  };

  window.addEventListener("pointerdown", grab);
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  window.addEventListener("pointermove", (event) => {
    if (held !== null && held.pointerId !== event.pointerId) return;
    trackPointer(event);
    if (held !== null) return;
    const canGrab =
      !isControl(event.target) &&
      (ballAt(pointer.x, pointer.y) !== undefined || isOnSnow(pointer.x, pointer.y));
    root.style.cursor = canGrab ? "grab" : "";
  });
  // Holding snow must not select text or scroll the page.
  const blockWhileHolding = (event: Event) => {
    if (held !== null) event.preventDefault();
  };
  document.addEventListener("selectstart", blockWhileHolding);
  window.addEventListener("touchstart", blockWhileHolding, { passive: false });

  new MutationObserver(() => {
    colors = readColors();
  }).observe(root, { attributeFilter: ["class"] });
  new ResizeObserver(resize).observe(canvas);
  resize();
  requestAnimationFrame(frame);
}
