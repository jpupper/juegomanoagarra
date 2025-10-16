// Hand tracking
let handPose;
let video;
let hands = [];

// Game state
let score = 0;
let lives = 3;
let gameOver = false;
let gameOverTime = 0;

// Game objects
let coins = [];
let bombs = [];
let particles = [];
let flashEffect = null;

// Game settings
const COIN_SPAWN_RATE = 60; // frames
const BOMB_SPAWN_RATE = 90; // frames
const FALL_SPEED = 3;
const COLLISION_RADIUS = 30;

function preload() {
    handPose = ml5.handPose();
}

function setup() {
    let canvas = createCanvas(windowWidth, windowHeight);
    canvas.parent('canvas-container');
    
    video = createCapture(VIDEO);
    video.size(windowWidth, windowHeight);
    video.hide();
    
    handPose.detectStart(video, gotHands);
}

function draw() {
    // Draw video background
    push();
    translate(width, 0);
    scale(-1, 1);
    image(video, 0, 0, width, height);
    pop();
    
    if (!gameOver) {
        // Spawn coins and bombs
        if (frameCount % COIN_SPAWN_RATE === 0) {
            spawnCoin();
        }
        if (frameCount % BOMB_SPAWN_RATE === 0) {
            spawnBomb();
        }
        
        // Update and draw coins
        updateAndDrawCoins();
        
        // Update and draw bombs
        updateAndDrawBombs();
        
        // Check collisions
        checkCollisions();
        
        // Draw hand points with improved style
        drawHandPoints();
        
        // Update and draw particles
        updateAndDrawParticles();
        
        // Draw flash effect
        if (flashEffect) {
            drawFlashEffect();
        }
        
        // Draw UI
        drawUI();
    } else {
        // Draw game over screen
        drawGameOver();
        
        // Auto reset after 5 seconds
        if (millis() - gameOverTime > 5000) {
            resetGame();
        }
    }
}

function spawnCoin() {
    coins.push({
        x: random(50, width - 50),
        y: -30,
        size: 40,
        rotation: 0
    });
}

function spawnBomb() {
    bombs.push({
        x: random(50, width - 50),
        y: -30,
        size: 45,
        rotation: 0
    });
}

function updateAndDrawCoins() {
    for (let i = coins.length - 1; i >= 0; i--) {
        let coin = coins[i];
        coin.y += FALL_SPEED;
        coin.rotation += 0.1;
        
        // Draw coin
        push();
        translate(coin.x, coin.y);
        rotate(coin.rotation);
        
        // Coin body
        fill(255, 215, 0);
        stroke(218, 165, 32);
        strokeWeight(3);
        ellipse(0, 0, coin.size, coin.size);
        
        // Coin shine
        fill(255, 235, 100);
        noStroke();
        ellipse(-8, -8, 12, 12);
        
        // Dollar sign
        fill(218, 165, 32);
        textSize(24);
        textAlign(CENTER, CENTER);
        text('$', 0, 0);
        
        pop();
        
        // Remove if off screen
        if (coin.y > height + 50) {
            coins.splice(i, 1);
        }
    }
}

function updateAndDrawBombs() {
    for (let i = bombs.length - 1; i >= 0; i--) {
        let bomb = bombs[i];
        bomb.y += FALL_SPEED;
        bomb.rotation += 0.05;
        
        // Draw bomb
        push();
        translate(bomb.x, bomb.y);
        
        // Bomb body
        fill(50, 50, 50);
        stroke(30, 30, 30);
        strokeWeight(3);
        ellipse(0, 5, bomb.size, bomb.size);
        
        // Fuse
        stroke(139, 69, 19);
        strokeWeight(4);
        line(0, -bomb.size/2 + 5, 0, -bomb.size/2 - 10);
        
        // Spark at fuse tip
        let sparkSize = 8 + sin(frameCount * 0.3) * 3;
        fill(255, 100 + sin(frameCount * 0.5) * 50, 0);
        noStroke();
        ellipse(0, -bomb.size/2 - 10, sparkSize, sparkSize);
        
        // Highlight
        fill(80, 80, 80);
        noStroke();
        ellipse(-10, 0, 12, 12);
        
        pop();
        
        // Remove if off screen
        if (bomb.y > height + 50) {
            bombs.splice(i, 1);
        }
    }
}

function checkCollisions() {
    if (hands.length === 0) return;
    
    // Check all hand keypoints against all coins
    for (let i = coins.length - 1; i >= 0; i--) {
        let coin = coins[i];
        let collected = false;
        
        for (let hand of hands) {
            for (let keypoint of hand.keypoints) {
                // Mirror x coordinate to match flipped video
                let handX = width - keypoint.x;
                let handY = keypoint.y;
                let d = dist(handX, handY, coin.x, coin.y);
                
                if (d < COLLISION_RADIUS) {
                    collected = true;
                    break;
                }
            }
            if (collected) break;
        }
        
        if (collected) {
            score += 10;
            createCoinParticles(coin.x, coin.y);
            flashEffect = { type: 'success', alpha: 255, time: millis() };
            coins.splice(i, 1);
        }
    }
    
    // Check all hand keypoints against all bombs
    for (let i = bombs.length - 1; i >= 0; i--) {
        let bomb = bombs[i];
        let hit = false;
        
        for (let hand of hands) {
            for (let keypoint of hand.keypoints) {
                // Mirror x coordinate to match flipped video
                let handX = width - keypoint.x;
                let handY = keypoint.y;
                let d = dist(handX, handY, bomb.x, bomb.y);
                
                if (d < COLLISION_RADIUS) {
                    hit = true;
                    break;
                }
            }
            if (hit) break;
        }
        
        if (hit) {
            lives--;
            createBombParticles(bomb.x, bomb.y);
            flashEffect = { type: 'damage', alpha: 255, time: millis() };
            bombs.splice(i, 1);
            
            if (lives <= 0) {
                gameOver = true;
                gameOverTime = millis();
            }
        }
    }
}

function createCoinParticles(x, y) {
    for (let i = 0; i < 20; i++) {
        particles.push({
            x: x,
            y: y,
            vx: random(-5, 5),
            vy: random(-8, -3),
            life: 255,
            size: random(5, 12),
            color: color(255, 215, 0),
            type: 'coin'
        });
    }
}

function createBombParticles(x, y) {
    for (let i = 0; i < 30; i++) {
        particles.push({
            x: x,
            y: y,
            vx: random(-8, 8),
            vy: random(-10, -2),
            life: 255,
            size: random(8, 20),
            color: color(255, random(50, 150), 0),
            type: 'bomb'
        });
    }
}

function updateAndDrawParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        
        // Update
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.3; // gravity
        p.life -= 5;
        
        // Draw
        push();
        fill(red(p.color), green(p.color), blue(p.color), p.life);
        noStroke();
        
        if (p.type === 'coin') {
            ellipse(p.x, p.y, p.size);
        } else {
            // Bomb particles are more irregular
            ellipse(p.x, p.y, p.size, p.size * 0.8);
        }
        pop();
        
        // Remove dead particles
        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

function drawFlashEffect() {
    if (!flashEffect) return;
    
    let elapsed = millis() - flashEffect.time;
    if (elapsed > 300) {
        flashEffect = null;
        return;
    }
    
    flashEffect.alpha = map(elapsed, 0, 300, 255, 0);
    
    push();
    if (flashEffect.type === 'success') {
        fill(0, 255, 0, flashEffect.alpha * 0.3);
    } else {
        fill(255, 0, 0, flashEffect.alpha * 0.5);
    }
    noStroke();
    rect(0, 0, width, height);
    pop();
}

function drawHandPoints() {
    for (let hand of hands) {
        for (let j = 0; j < hand.keypoints.length; j++) {
            let keypoint = hand.keypoints[j];
            
            // Mirror x coordinate
            let x = width - keypoint.x;
            let y = keypoint.y;
            
            push();
            // Outer glow
            fill(0, 255, 255, 100);
            noStroke();
            circle(x, y, 25);
            
            // Main point
            fill(0, 255, 255);
            stroke(255);
            strokeWeight(2);
            circle(x, y, 15);
            
            // Inner highlight
            fill(255, 255, 255, 200);
            noStroke();
            circle(x - 3, y - 3, 6);
            pop();
        }
        
        // Draw connections between points
        drawHandConnections(hand);
    }
}

function drawHandConnections(hand) {
    const connections = [
        [0, 1], [1, 2], [2, 3], [3, 4], // thumb
        [0, 5], [5, 6], [6, 7], [7, 8], // index
        [0, 9], [9, 10], [10, 11], [11, 12], // middle
        [0, 13], [13, 14], [14, 15], [15, 16], // ring
        [0, 17], [17, 18], [18, 19], [19, 20], // pinky
        [5, 9], [9, 13], [13, 17] // palm
    ];
    
    push();
    stroke(0, 255, 255, 150);
    strokeWeight(3);
    
    for (let conn of connections) {
        let p1 = hand.keypoints[conn[0]];
        let p2 = hand.keypoints[conn[1]];
        line(width - p1.x, p1.y, width - p2.x, p2.y);
    }
    pop();
}

function drawUI() {
    push();
    
    // Score
    fill(0, 0, 0, 180);
    noStroke();
    rect(20, 20, 200, 100, 15);
    
    fill(255, 215, 0);
    textSize(24);
    textAlign(LEFT, TOP);
    text('SCORE', 40, 35);
    
    fill(255);
    textSize(36);
    text(score, 40, 65);
    
    // Lives
    fill(0, 0, 0, 180);
    rect(width - 220, 20, 200, 100, 15);
    
    fill(255, 100, 100);
    textSize(24);
    textAlign(LEFT, TOP);
    text('LIVES', width - 200, 35);
    
    // Draw hearts
    for (let i = 0; i < 3; i++) {
        if (i < lives) {
            fill(255, 50, 50);
        } else {
            fill(80, 80, 80);
        }
        
        let heartX = width - 190 + i * 50;
        let heartY = 75;
        drawHeart(heartX, heartY, 20);
    }
    
    pop();
}

function drawHeart(x, y, size) {
    push();
    translate(x, y);
    noStroke();
    beginShape();
    vertex(0, size * 0.3);
    bezierVertex(-size * 0.5, -size * 0.3, -size * 0.8, size * 0.1, 0, size * 0.8);
    bezierVertex(size * 0.8, size * 0.1, size * 0.5, -size * 0.3, 0, size * 0.3);
    endShape(CLOSE);
    pop();
}

function drawGameOver() {
    // Darken background
    push();
    fill(0, 0, 0, 200);
    noStroke();
    rect(0, 0, width, height);
    pop();
    
    // Game over text
    push();
    fill(255, 50, 50);
    textAlign(CENTER, CENTER);
    textSize(80);
    textStyle(BOLD);
    text('GAME OVER', width / 2, height / 2 - 100);
    
    fill(255);
    textSize(40);
    text('Final Score: ' + score, width / 2, height / 2);
    
    textSize(30);
    let timeLeft = 5 - floor((millis() - gameOverTime) / 1000);
    text('Restarting in ' + timeLeft + '...', width / 2, height / 2 + 80);
    pop();
}

function resetGame() {
    score = 0;
    lives = 3;
    gameOver = false;
    coins = [];
    bombs = [];
    particles = [];
    flashEffect = null;
}

function gotHands(results) {
    hands = results;
}

function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
    video.size(windowWidth, windowHeight);
}
