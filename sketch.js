// ============================================================
// sketch.js  —  Elite Employee  (main p5.js entry point)
// ============================================================

let gs, store, player, ui;
let keys = {};
let camX = 0,
  camY = 0;

// Sound
let winSound, loseSound, bgMusic, lvl2Music, lvl3Music, coinSound;
let winPlayed = false,
  losePlayed = false,
  bgPlaying = false;
let audioUnlocked = false;
let currentMusic = null;

// Assets
let assets = {};

// Character select state (managed here, not in GameState)
let selectedCharIndex = -1; // which card is selected (-1 = none)
let hoveredCharIndex = -1; // which card the mouse is over
let selectedCustomer = null; // persists across levels in a run

// ── p5 preload ────────────────────────────────────────────────
function preload() {
  winSound = loadSound("Assets/Correct.mp3");
  loseSound = loadSound("Assets/Incorrect.mp3");
  bgMusic = loadSound("Assets/ELEVATOR-MUSIC_AdobeStock_452587580.mp3");
  lvl2Music = loadSound("Assets/SPIRITED-STROLL_AdobeStock.mp3");
  lvl3Music = loadSound("Assets/CIRQUE_AdobeStock.mp3");
  coinSound = loadSound("Assets/Coins-Drop.wav");

  const productFiles = {
    // Bakery
    "White Bread": "White Bread.svg",
    "Wheat Bread": "Wheat Bread.svg",
    Sourdough: "Sourdough.svg",
    "Banana Muffin": "Banana Muffin.svg",
    "Berry Muffin": "Berry Muffin.svg",
    "Bran Muffin": "Bran Muffin.svg",
    "Cherry Donut": "Cherry donut.svg",
    "Confetti Donut": "Confetti donut.svg",
    "Strawberry Donut": "Strawberry donut.svg",

    // Dairy
    "1% Milk": "1% Milk.svg",
    "2% Milk": "2% Milk.svg",
    "Skim Milk": "Skim Milk.svg",
    "Coconut Icecream": "Coconut icecream.svg",
    "Marshmellow Icecream": "Marshmellow icecream.svg",
    "Vanilla Icecream": "Vanilla icecream.svg",
    "Brie Cheese": "Brie Cheese.svg",
    "Cheddar Cheese": "Cheddar cheese.svg",
    "Parmesan Cheese": "Parmesan cheese.svg",

    // Pantry
    "Avocado Oil": "Avocado oil.svg",
    "Olive Oil": "Olive oil.svg",
    "Sunflower Oil": "Sunflower oil.png",
    "Spicy Pickles": "Spicy pickles.svg",
    "Sweet Pickles": "Sweet pickles.svg",
    "Spicy Sweet Pickles": "spicy:sweet pickles.svg",
    "Baking Soda": "Baking Soda.svg",
    "White Flour": "White flour.svg",
    "White Sugar": "White sugar.svg",
  };

  for (let name in productFiles) {
    let url = encodeURI("Assets/" + productFiles[name]);
    assets[name] = loadImage(
      url,
      () => {},
      () => {
        assets[name] = null;
      },
    );
  }

  const splashFiles = {
    "Start Splash": "Game splash screen.png",
    "Lose Splash": "Lose Splash Screen_1 Star.png",
    "Win Splash L2": "Win splash screen 1 _Level 2_5 Stars.png",
    "Win Splash L3": "Win splash screen 1 _Level 3_5 Stars.png",
    "Win Splash End": "Win splash screen_ Game end.png",
  };

  for (let name in splashFiles) {
    let url = encodeURI("Assets/" + splashFiles[name]);
    assets[name] = loadImage(
      url,
      () => {},
      () => {
        assets[name] = null;
      },
    );
  }
}

// ── p5 setup ──────────────────────────────────────────────────
function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  gs = new GameState();
  ui = new UI();
  store = new Store();
  player = new Player(WORLD_W / 2, WORLD_H / 2 + 100);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// ── Draw loop ─────────────────────────────────────────────────
function draw() {
  background(...PAL.floorA);

  switch (gs.current) {
    case STATE.START:
      drawStart();
      break;
    case STATE.CHARACTER:
      drawCharacterSelect();
      break;
    case STATE.PLAYING:
      drawPlaying();
      break;
    case STATE.SHELF:
      drawShelf();
      break;
    case STATE.INSTRUCTIONS:
      drawInstructions();
      break;
    case STATE.WIN:
      ui.drawWinScreen(gs);
      break;
    case STATE.LOSE:
      ui.drawLoseScreen(gs);
      break;
  }

  // Sound management if game is won
  if (gs.current === STATE.WIN && !winPlayed) {
    if (winSound && winSound.isLoaded()) winSound.play();
    winPlayed = true;
  } else if (gs.current !== STATE.WIN) {
    winPlayed = false;
  }

  if (gs.current === STATE.LOSE && !losePlayed) {
    if (loseSound && loseSound.isLoaded()) loseSound.play();
    losePlayed = true;
  } else if (gs.current !== STATE.LOSE) {
    losePlayed = false;
  }

  if (audioUnlocked && gs.current !== STATE.WIN && gs.current !== STATE.LOSE) {
    // Select music based on current level
    let targetMusic = bgMusic;
    if (gs.currentLevel === 2) targetMusic = lvl2Music;
    else if (gs.currentLevel === 3) targetMusic = lvl3Music;

    // If the music changed, stop the old one and start the new one
    if (currentMusic !== targetMusic) {
      if (currentMusic) currentMusic.stop();
      currentMusic = targetMusic;
      bgPlaying = false; // Reset flag so it will start playing below
    }

    if (!bgPlaying && currentMusic && currentMusic.isLoaded()) {
      currentMusic.loop();
      bgPlaying = true;
    }
  } else if (
    (gs.current === STATE.WIN || gs.current === STATE.LOSE) &&
    bgPlaying
  ) {
    if (currentMusic) currentMusic.stop();
    currentMusic = null;
    bgPlaying = false;
  }
}

// ── Audio helpers ─────────────────────────────────────────────
function startAudio() {
  audioUnlocked = true;
  if (typeof userStartAudio === "function") userStartAudio();
  let ctx = getAudioContext();
  if (ctx && ctx.state !== "running") ctx.resume();
  if (!gs) return;
  if (!bgPlaying && gs.current !== STATE.WIN && gs.current !== STATE.LOSE) {
    // Select music based on current level
    let targetMusic = bgMusic;
    if (gs.currentLevel === 2) targetMusic = lvl2Music;
    else if (gs.currentLevel === 3) targetMusic = lvl3Music;
    currentMusic = targetMusic;
    if (currentMusic && currentMusic.isLoaded()) {
      currentMusic.loop();
      bgPlaying = true;
    }
  }
}

// ── Viewport ──────────────────────────────────────────────────
function viewportW() {
  return width - RIGHT_PANEL_W;
}
function viewportH() {
  return height - TOP_BAR_H;
}

// ── Camera ───────────────────────────────────────────────────
function updateCamera() {
  let vpW = viewportW(),
    vpH = viewportH();
  let tx = constrain(player.cx() - vpW / 2, 0, max(0, WORLD_W - vpW));
  let ty = constrain(player.cy() - vpH / 2, 0, max(0, WORLD_H - vpH));
  camX = lerp(camX, tx, 0.1);
  camY = lerp(camY, ty, 0.1);
}

function applyCamera() {
  translate(-camX, -camY + TOP_BAR_H);
}

// ── State: START ──────────────────────────────────────────────
function drawStart() {
  ui.drawStartScreen();
}

// ── State: CHARACTER SELECT ───────────────────────────────────
function drawCharacterSelect() {
  hoveredCharIndex = ui.characterHoveredIndex(mouseX, mouseY);
  ui.drawCharacterScreen(selectedCharIndex, hoveredCharIndex);
}

// ── State: PLAYING ────────────────────────────────────────────
function drawPlaying() {
  gs.tickTimer(1 / max(frameRate(), 1));
  gs.tickHint();
  ui.tick();
  store.update();
  player.update(keys, store.getPlayerColliders());
  updateCamera();

  push();
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(0, TOP_BAR_H, viewportW(), viewportH());
  drawingContext.clip();
  applyCamera();
  store.draw(gs);
  player.draw();
  drawCheckoutGuide();
  drawInteractIndicators();
  pop();
  drawingContext.restore();

  drawLevelLightingFX();

  ui.drawHUD(gs);
  let ns = store.getNearbyShelf(player.cx(), player.cy());
  let nc = store.isPlayerNearCheckout(player.cx(), player.cy());
  if (ns) ui.drawInteractPrompt("Open Shelf");
  if (nc) ui.drawInteractPrompt("Checkout");
}

// ── State: SHELF ──────────────────────────────────────────────
function drawShelf() {
  gs.tickTimer(1 / max(frameRate(), 1));
  gs.tickHint();
  ui.tick();

  push();
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(0, TOP_BAR_H, viewportW(), viewportH());
  drawingContext.clip();
  applyCamera();
  store.draw(gs);
  player.draw();
  pop();
  drawingContext.restore();

  ui.drawHUD(gs);
  if (gs.activeShelf) {
    gs.activeShelf.drawOverlay(gs);
    gs.activeShelf.updateHover(mouseX, mouseY);
  }

  // Apply level lighting after shelf overlay so the flicker is visible in shelf view too.
  drawLevelLightingFX();
}

// ── State: INSTRUCTIONS ───────────────────────────────────────
function drawInstructions() {
  push();
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(0, TOP_BAR_H, viewportW(), viewportH());
  drawingContext.clip();
  applyCamera();
  store.draw(gs);
  player.draw();
  pop();
  drawingContext.restore();
  drawLevelLightingFX();
  ui.drawHUD(gs);
  ui.drawInstructions();
}

function drawLevelLightingFX() {
  if (!gs) return;

  // Level 3: darker and more frequent flickering.
  if (gs.currentLevel === 3) {
    const fastPulse =
      0.55 + 0.45 * sin(frameCount * 0.8) + 0.22 * sin(frameCount * 3.0);
    let darkA = constrain(80 + 40 * fastPulse, 60, 140);
    noStroke();
    fill(0, 0, 0, darkA);
    rect(0, TOP_BAR_H, viewportW(), viewportH());
    return;
  }

  if (gs.currentLevel !== 2) return;

  // Burst flicker every few seconds instead of constant wobble.
  const cycleFrames = 240; // ~4 seconds at 60fps
  const burstFrames = 34; // ~0.55 seconds of flicker activity
  const phase = frameCount % cycleFrames;
  if (phase >= burstFrames) return;

  const burstT = phase / burstFrames;
  const envelope = sin(burstT * PI);
  const fastPulse =
    0.55 + 0.45 * sin(frameCount * 0.42) + 0.22 * sin(frameCount * 1.7);
  let darkA = constrain(30 + envelope * (34 + 22 * fastPulse), 20, 92);

  // A few stronger dips inside each burst.
  if (phase === 7 || phase === 15 || phase === 24) darkA = 106;

  noStroke();
  fill(0, 0, 0, darkA);
  rect(0, TOP_BAR_H, viewportW(), viewportH());

  // Quick bright snap inside burst gives a convincing fluorescent pop.
  if (phase === 10 || phase === 26) {
    fill(255, 255, 220, 26);
    rect(0, TOP_BAR_H, viewportW(), viewportH());
  }
}

// ── Interact indicators ───────────────────────────────────────
function drawInteractIndicators() {
  let nearShelf = store.getNearbyShelf(player.cx(), player.cy());
  let nearCheckout = store.isPlayerNearCheckout(player.cx(), player.cy());
  if (nearShelf) {
    noFill();
    stroke(...PAL.yellow, 160 + 60 * sin(frameCount * 0.15));
    strokeWeight(3);
    rect(nearShelf.x - 4, nearShelf.y - 4, nearShelf.w + 8, nearShelf.h + 8, 6);
    noStroke();
  }
  if (nearCheckout) {
    noFill();
    stroke(...PAL.green, 160 + 60 * sin(frameCount * 0.15));
    strokeWeight(3);
    rect(
      store.checkoutX - 4,
      store.checkoutY - 4,
      store.checkoutW + 8,
      store.checkoutH + 8,
      8,
    );
    noStroke();
  }
}

function drawCheckoutGuide() {
  if (!gs.allItemsCollected()) return;
  let px = player.cx();
  let py = player.cy();
  if (store.isPlayerNearCheckout(px, py, 110)) return;

  let tx = store.checkoutX + store.checkoutW / 2;
  let ty = store.checkoutY + store.checkoutH / 2;
  let angle = atan2(ty - py, tx - px);
  let distance = dist(px, py, tx, ty);
  let arrowDist = min(120, distance * 0.3);
  let ax = px + cos(angle) * arrowDist;
  let ay = py + sin(angle) * arrowDist;

  let size = 50;

  noStroke();
  fill(255, 0, 0);
  textSize(14);
  textAlign(CENTER, BOTTOM);
  text("GO TO CHECKOUT", px, py - 40);

  push();
  translate(ax, ay);
  rotate(angle);
  fill(255, 0, 0);
  beginShape();
  vertex(-size * 0.5, -size * 0.25);
  vertex(size * 0.5, -size * 0.25);
  vertex(0, size * 0.5);
  endShape(CLOSE);
  pop();
}

// ── Key input ─────────────────────────────────────────────────
function keyPressed() {
  startAudio();
  keys[key] = true;
  keys[keyCode] = true;

  if (gs.current === STATE.START) {
    if (keyCode === ENTER || keyCode === 32) {
      // Go to character select instead of directly starting
      gs.setState(STATE.CHARACTER);
      selectedCharIndex = -1;
    }
    return;
  }

  if (gs.current === STATE.CHARACTER) {
    // Arrow keys to cycle through characters
    if (keyCode === LEFT_ARROW) {
      selectedCharIndex = (selectedCharIndex <= 0 ? 3 : selectedCharIndex) - 1;
    } else if (keyCode === RIGHT_ARROW) {
      selectedCharIndex = (selectedCharIndex + 1) % 3;
    } else if (keyCode === ENTER && selectedCharIndex >= 0) {
      launchWithCharacter(selectedCharIndex);
    }
    return;
  }

  if (gs.current === STATE.WIN || gs.current === STATE.LOSE) {
    if (keyCode === ENTER || keyCode === 32) handleEndScreenAdvance();
    return;
  }

  if (key === "i" || key === "I") {
    if (gs.current === STATE.INSTRUCTIONS) gs.setState(STATE.PLAYING);
    else if (gs.current === STATE.PLAYING) gs.setState(STATE.INSTRUCTIONS);
    return;
  }

  if (key === "h" || key === "H") {
    if (gs.current === STATE.PLAYING || gs.current === STATE.SHELF) {
      if (gs.hints > 0) {
        gs.useHint();
        ui.showMessage("💡 Hint Active!", PAL.yellow);
      } else {
        ui.showMessage("No hints left!", PAL.orange);
      }
    }
    return;
  }

  if (keyCode === ESCAPE) {
    if (gs.current === STATE.INSTRUCTIONS) {
      gs.setState(STATE.PLAYING);
    }
    return;
  }

  if (key === "e" || key === "E") handleInteract();
}

function keyReleased() {
  keys[key] = false;
  keys[keyCode] = false;
}

// ── Interact ──────────────────────────────────────────────────
function handleInteract() {
  if (gs.current !== STATE.PLAYING) return;
  let nearShelf = store.getNearbyShelf(player.cx(), player.cy());
  let nearCheckout = store.isPlayerNearCheckout(player.cx(), player.cy());
  if (nearShelf) {
    gs.activeShelf = nearShelf;
    gs.setState(STATE.SHELF);
    return;
  }
  if (nearCheckout) handleCheckout();
}

function handleCheckout() {
  if (gs.allItemsCollected()) {
    gs.setState(STATE.WIN);
  } else {
    let missing = gs.getRequiredItems().filter((n) => !gs.isItemCollected(n));
    ui.showMessage("Missing: " + missing.join(", "), PAL.pink);
    gs.loseLife();
    player.flash();
  }
}

// ── Mouse ─────────────────────────────────────────────────────
function mousePressed() {
  startAudio();

  if (gs.current === STATE.START) {
    if (ui.isStartClicked()) {
      gs.setState(STATE.CHARACTER);
      selectedCharIndex = -1;
    }
    return;
  }

  if (gs.current === STATE.CHARACTER) {
    // Click a character card to select it
    let hit = ui.characterCardHit(mouseX, mouseY);
    if (hit >= 0) {
      selectedCharIndex = hit;
      return;
    }
    // Click confirm button to launch
    if (ui.characterConfirmHit(mouseX, mouseY) && selectedCharIndex >= 0) {
      launchWithCharacter(selectedCharIndex);
    }
    return;
  }

  if (gs.current === STATE.WIN || gs.current === STATE.LOSE) {
    if (ui.isRestartClicked()) handleEndScreenAdvance();
    return;
  }

  if (gs.current === STATE.SHELF && gs.activeShelf) {
    let result = gs.activeShelf.handleClick(mouseX, mouseY, gs);
    if (result === "close") {
      gs.activeShelf = null;
      gs.setState(STATE.PLAYING);
    } else if (result) {
      collectItem(result);
    }
  }
}

// ── Collect item ──────────────────────────────────────────────
function collectItem(item) {
  if (gs.isItemCollected(item.name)) {
    ui.showMessage("Already in cart!", PAL.amber);
    return;
  }
  if (gs.isItemRequired(item.name)) {
    item.collected = true;
    gs.cart.push({ name: item.name });
    ui.showMessage("✓  " + item.name + " added!", PAL.green);
    for (let s of store.shelves)
      for (let i of s.items) if (i.name === item.name) i.collected = true;
  } else {
    gs.loseLife();
    player.flash();
    ui.showMessage("✗  Wrong item!", PAL.pink);
  }
}

// ── Launch game with chosen character ─────────────────────────
function launchWithCharacter(charIndex) {
  let chars = ui._characterDefs(); // reuse UI's character data
  selectedCustomer = chars[charIndex];
  startLevel(gs.currentLevel || 1);
  startAudio();
}

function startLevel(level) {
  if (!selectedCustomer) return;
  gs.currentLevel = constrain(level, 1, gs.maxLevel);
  gs.reset();
  gs.shoppingList = [
    {
      customer: selectedCustomer.name + "  •  Level " + gs.currentLevel,
      items: selectedCustomer.items.slice(),
    },
  ];
  store = new Store();
  player = new Player(WORLD_W / 2, WORLD_H / 2 + 100);
  keys = {};
  camX = 0;
  camY = 0;
}

function handleEndScreenAdvance() {
  if (gs.current === STATE.LOSE) {
    // Replay the same level after a loss.
    startLevel(gs.currentLevel);
    return;
  }

  if (gs.current === STATE.WIN) {
    if (gs.currentLevel < gs.maxLevel) {
      // Advance level number, then pick a new shopper for next level.
      gs.currentLevel += 1;
      selectedCustomer = null;
      selectedCharIndex = -1;
      gs.setState(STATE.CHARACTER);
    } else {
      // Finished level 3: end run and return to level 1/start flow.
      returnToStart();
    }
  }
}

// ── Return to start (from win/lose) ───────────────────────────
function returnToStart() {
  gs.currentLevel = 1;
  gs.setState(STATE.START);
  selectedCharIndex = -1;
  selectedCustomer = null;
  keys = {};
}
