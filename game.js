// Canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game state
let gameState = 'menu'; // menu, playing, paused, gameOver, won
let score = 0;
let lives = 3;
let level = 1;

// Paddle
const paddle = {
    width: 100,
    height: 15,
    x: canvas.width / 2 - 50,
    y: canvas.height - 30,
    speed: 8,
    dx: 0
};

// Ball
const ball = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    radius: 8,
    speed: 4,
    dx: 4,
    dy: -4
};

// Bricks
const brickRowCount = 6;
const brickColumnCount = 10;
const brickWidth = 70;
const brickHeight = 20;
const brickPadding = 5;
const brickOffsetTop = 50;
const brickOffsetLeft = 35;

let bricks = [];

// Brick colors (classic Atari rainbow)
const brickColors = [
    '#FF0000', // Red
    '#FF7F00', // Orange
    '#FFFF00', // Yellow
    '#00FF00', // Green
    '#0000FF', // Blue
    '#8B00FF'  // Violet
];

// Initialize bricks
function initBricks() {
    bricks = [];
    for (let c = 0; c < brickColumnCount; c++) {
        bricks[c] = [];
        for (let r = 0; r < brickRowCount; r++) {
            bricks[c][r] = {
                x: c * (brickWidth + brickPadding) + brickOffsetLeft,
                y: r * (brickHeight + brickPadding) + brickOffsetTop,
                status: 1,
                color: brickColors[r]
            };
        }
    }
}

// Draw paddle
function drawPaddle() {
    ctx.fillStyle = '#00FF00';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#00FF00';
    ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
    ctx.shadowBlur = 0;
}

// Draw ball
function drawBall() {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#FFFFFF';
    ctx.fill();
    ctx.closePath();
    ctx.shadowBlur = 0;
}

// Draw bricks
function drawBricks() {
    for (let c = 0; c < brickColumnCount; c++) {
        for (let r = 0; r < brickRowCount; r++) {
            if (bricks[c][r].status === 1) {
                const brick = bricks[c][r];
                ctx.fillStyle = brick.color;
                ctx.fillRect(brick.x, brick.y, brickWidth, brickHeight);

                // Add a slight border for retro effect
                ctx.strokeStyle = '#000';
                ctx.lineWidth = 2;
                ctx.strokeRect(brick.x, brick.y, brickWidth, brickHeight);
            }
        }
    }
}

// Move paddle
function movePaddle() {
    paddle.x += paddle.dx;

    // Wall collision detection
    if (paddle.x < 0) {
        paddle.x = 0;
    }
    if (paddle.x + paddle.width > canvas.width) {
        paddle.x = canvas.width - paddle.width;
    }
}

// Move ball
function moveBall() {
    ball.x += ball.dx;
    ball.y += ball.dy;

    // Wall collision (left and right)
    if (ball.x + ball.radius > canvas.width || ball.x - ball.radius < 0) {
        ball.dx *= -1;
        playSound('wall');
    }

    // Wall collision (top)
    if (ball.y - ball.radius < 0) {
        ball.dy *= -1;
        playSound('wall');
    }

    // Ball falls below paddle
    if (ball.y + ball.radius > canvas.height) {
        lives--;
        updateLives();

        if (lives === 0) {
            gameOver();
        } else {
            resetBall();
            playSound('life');
        }
    }

    // Paddle collision
    if (
        ball.y + ball.radius > paddle.y &&
        ball.x > paddle.x &&
        ball.x < paddle.x + paddle.width
    ) {
        // Calculate where the ball hit the paddle
        const hitPos = (ball.x - paddle.x) / paddle.width;

        // Adjust ball angle based on where it hit the paddle
        const angle = (hitPos - 0.5) * Math.PI / 3; // -60 to 60 degrees
        const speed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy);

        ball.dx = speed * Math.sin(angle);
        ball.dy = -Math.abs(speed * Math.cos(angle)); // Always go up

        playSound('paddle');
    }
}

// Collision detection with bricks
function brickCollision() {
    for (let c = 0; c < brickColumnCount; c++) {
        for (let r = 0; r < brickRowCount; r++) {
            const brick = bricks[c][r];

            if (brick.status === 1) {
                if (
                    ball.x + ball.radius > brick.x &&
                    ball.x - ball.radius < brick.x + brickWidth &&
                    ball.y + ball.radius > brick.y &&
                    ball.y - ball.radius < brick.y + brickHeight
                ) {
                    ball.dy *= -1;
                    brick.status = 0;
                    score += 10;
                    updateScore();
                    playSound('brick');

                    // Check if all bricks are destroyed
                    if (checkWin()) {
                        winGame();
                    }
                }
            }
        }
    }
}

// Check if player won
function checkWin() {
    for (let c = 0; c < brickColumnCount; c++) {
        for (let r = 0; r < brickRowCount; r++) {
            if (bricks[c][r].status === 1) {
                return false;
            }
        }
    }
    return true;
}

// Reset ball position
function resetBall() {
    ball.x = canvas.width / 2;
    ball.y = canvas.height / 2;
    ball.dx = 4 * (Math.random() > 0.5 ? 1 : -1);
    ball.dy = -4;
}

// Update score display
function updateScore() {
    document.getElementById('score').textContent = score;
}

// Update lives display
function updateLives() {
    document.getElementById('lives').textContent = lives;
}

// Update level display
function updateLevel() {
    document.getElementById('level').textContent = level;
}

// Game over
function gameOver() {
    gameState = 'gameOver';
    showOverlay('GAME OVER', `Final Score: ${score}\nClick to play again`, 'PLAY AGAIN');
}

// Win game
function winGame() {
    gameState = 'won';
    showOverlay('YOU WIN!', `Congratulations!\nFinal Score: ${score}`, 'PLAY AGAIN');
}

// Show overlay
function showOverlay(title, message, buttonText) {
    const overlay = document.getElementById('gameOverlay');
    const overlayTitle = document.getElementById('overlayTitle');
    const overlayMessage = document.getElementById('overlayMessage');
    const startButton = document.getElementById('startButton');

    overlayTitle.textContent = title;
    overlayMessage.textContent = message;
    startButton.textContent = buttonText;
    overlay.classList.remove('hidden');
}

// Hide overlay
function hideOverlay() {
    document.getElementById('gameOverlay').classList.add('hidden');
}

// Start game
function startGame() {
    gameState = 'playing';
    score = 0;
    lives = 3;
    level = 1;

    updateScore();
    updateLives();
    updateLevel();

    initBricks();
    resetBall();
    hideOverlay();
}

// Draw everything
function draw() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (gameState === 'playing') {
        drawBricks();
        drawPaddle();
        drawBall();
    }
}

// Update game state
function update() {
    if (gameState === 'playing') {
        movePaddle();
        moveBall();
        brickCollision();
    }
}

// Main game loop
function gameLoop() {
    draw();
    update();
    requestAnimationFrame(gameLoop);
}

// Sound effects (simple beep using Web Audio API)
let audioContext;
function playSound(type) {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    // Different frequencies for different sounds
    switch(type) {
        case 'brick':
            oscillator.frequency.value = 300;
            break;
        case 'paddle':
            oscillator.frequency.value = 200;
            break;
        case 'wall':
            oscillator.frequency.value = 150;
            break;
        case 'life':
            oscillator.frequency.value = 100;
            break;
    }

    oscillator.type = 'square'; // Retro square wave
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
}

// Keyboard controls
function keyDown(e) {
    if (e.key === 'Right' || e.key === 'ArrowRight') {
        paddle.dx = paddle.speed;
    } else if (e.key === 'Left' || e.key === 'ArrowLeft') {
        paddle.dx = -paddle.speed;
    }
}

function keyUp(e) {
    if (
        e.key === 'Right' ||
        e.key === 'ArrowRight' ||
        e.key === 'Left' ||
        e.key === 'ArrowLeft'
    ) {
        paddle.dx = 0;
    }
}

// Mouse controls
function mouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;

    if (mouseX > 0 && mouseX < canvas.width) {
        paddle.x = mouseX - paddle.width / 2;

        // Keep paddle in bounds
        if (paddle.x < 0) paddle.x = 0;
        if (paddle.x + paddle.width > canvas.width) {
            paddle.x = canvas.width - paddle.width;
        }
    }
}

// Event listeners
document.addEventListener('keydown', keyDown);
document.addEventListener('keyup', keyUp);
canvas.addEventListener('mousemove', mouseMove);

document.getElementById('startButton').addEventListener('click', () => {
    startGame();
});

// Initialize game
initBricks();
gameLoop();
