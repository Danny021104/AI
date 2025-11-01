const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game constants
const GRID_SIZE = 20;
const GRID_COUNT = 30;
canvas.width = GRID_SIZE * GRID_COUNT;
canvas.height = GRID_SIZE * GRID_COUNT;

// Snake textures and patterns
const snakePatterns = {
    head: {
        normal: createSnakeHeadPattern('#2ecc71'),
        shield: createSnakeHeadPattern('#3498db')
    },
    body: createSnakeBodyGradient()
};

// Game variables
let snake = [];
let food = {};
let specialFood = null;
let powerUps = [];
let coins = [];
let particles = [];
let direction = 'right';
let nextDirection = 'right';
let score = 0;
let highScore = localStorage.getItem('snakeHighScore') || 0;
let gameLoop;
let gameSpeed = 100;
let coins_collected = parseInt(localStorage.getItem('snakeCoins')) || 0;

// Upgrade levels
let upgrades = {
    speed: parseInt(localStorage.getItem('upgradeSpeed')) || 0,
    magnet: parseInt(localStorage.getItem('upgradeMagnet')) || 0,
    shield: parseInt(localStorage.getItem('upgradeShield')) || 0
};

// Power-up states
let powerUpStates = {
    speedBoost: { active: false, timer: 0, duration: 5000 },
    shield: { active: false, timer: 0, duration: 3000 + (upgrades.shield * 1000) },
    magnet: { active: false, timer: 0, duration: 7000 }
};

// Helper functions
function createSnakeHeadPattern(color) {
    const patternCanvas = document.createElement('canvas');
    patternCanvas.width = GRID_SIZE;
    patternCanvas.height = GRID_SIZE;
    const patternCtx = patternCanvas.getContext('2d');

    // Draw head base
    patternCtx.fillStyle = color;
    patternCtx.beginPath();
    patternCtx.arc(GRID_SIZE/2, GRID_SIZE/2, GRID_SIZE/2, 0, Math.PI * 2);
    patternCtx.fill();

    // Draw eyes
    patternCtx.fillStyle = 'white';
    patternCtx.beginPath();
    patternCtx.arc(GRID_SIZE * 0.7, GRID_SIZE * 0.3, GRID_SIZE * 0.15, 0, Math.PI * 2);
    patternCtx.arc(GRID_SIZE * 0.7, GRID_SIZE * 0.7, GRID_SIZE * 0.15, 0, Math.PI * 2);
    patternCtx.fill();

    patternCtx.fillStyle = 'black';
    patternCtx.beginPath();
    patternCtx.arc(GRID_SIZE * 0.75, GRID_SIZE * 0.3, GRID_SIZE * 0.07, 0, Math.PI * 2);
    patternCtx.arc(GRID_SIZE * 0.75, GRID_SIZE * 0.7, GRID_SIZE * 0.07, 0, Math.PI * 2);
    patternCtx.fill();

    return patternCanvas;
}

function createSnakeBodyGradient() {
    const gradient = ctx.createLinearGradient(0, 0, GRID_SIZE, 0);
    gradient.addColorStop(0, '#27ae60');
    gradient.addColorStop(0.5, '#2ecc71');
    gradient.addColorStop(1, '#27ae60');
    return gradient;
}

function createParticle(x, y, color, type = 'collect') {
    const particle = {
        x: x * GRID_SIZE + GRID_SIZE/2,
        y: y * GRID_SIZE + GRID_SIZE/2,
        color: color,
        alpha: 1,
        scale: 1,
        type: type,
        velocity: {
            x: (Math.random() - 0.5) * 4,
            y: (Math.random() - 0.5) * 4
        }
    };
    particles.push(particle);
}

// Initialize game
function initGame() {
    // Reset variables
    snake = [
        { x: 5, y: 5 },
        { x: 4, y: 5 },
        { x: 3, y: 5 }
    ];
    direction = 'right';
    nextDirection = 'right';
    score = 0;
    powerUps = [];
    particles = [];
    specialFood = null;
    
    // Reset power-up states
    Object.keys(powerUpStates).forEach(key => {
        powerUpStates[key].active = false;
        powerUpStates[key].timer = 0;
    });

    // Update UI
    document.getElementById('scoreValue').textContent = score;
    document.getElementById('highScoreValue').textContent = highScore;
    document.getElementById('coinsValue').textContent = coins_collected;
    document.getElementById('gameOver').classList.add('hidden');
    
    // Generate first food and power-ups
    spawnFood();
    if (Math.random() < 0.3) spawnSpecialFood();
    if (Math.random() < 0.2) spawnPowerUp();
    
    // Start game loop
    if (gameLoop) clearInterval(gameLoop);
    gameLoop = setInterval(gameStep, gameSpeed);
}

// Spawn items
function spawnFood() {
    food = {
        x: Math.floor(Math.random() * GRID_COUNT),
        y: Math.floor(Math.random() * GRID_COUNT),
        type: Math.random() < 0.2 ? 'golden' : 'normal'
    };
    // Make sure food doesn't spawn on snake or other items
    while (snake.some(segment => segment.x === food.x && segment.y === food.y) ||
           powerUps.some(pu => pu.x === food.x && pu.y === food.y)) {
        food = {
            x: Math.floor(Math.random() * GRID_COUNT),
            y: Math.floor(Math.random() * GRID_COUNT),
            type: Math.random() < 0.2 ? 'golden' : 'normal'
        };
    }
}

function spawnSpecialFood() {
    specialFood = {
        x: Math.floor(Math.random() * GRID_COUNT),
        y: Math.floor(Math.random() * GRID_COUNT),
        timer: 10000, // 10 seconds lifetime
        points: 50
    };
}

function spawnPowerUp() {
    const types = ['speed', 'shield', 'magnet'];
    const type = types[Math.floor(Math.random() * types.length)];
    const powerUp = {
        x: Math.floor(Math.random() * GRID_COUNT),
        y: Math.floor(Math.random() * GRID_COUNT),
        type: type
    };
    powerUps.push(powerUp);
}

// Game step
function gameStep() {
    // Update direction and power-ups
    direction = nextDirection;
    updatePowerUps();
    
    // Calculate new head position with speed boost
    const head = { ...snake[0] };
    const moveSpeed = powerUpStates.speedBoost.active ? 2 : 1;
    for (let i = 0; i < moveSpeed; i++) {
        switch (direction) {
            case 'up': head.y--; break;
            case 'down': head.y++; break;
            case 'left': head.x--; break;
            case 'right': head.x++; break;
        }
    }
    
    // Check for collisions
    if ((head.x < 0 || head.x >= GRID_COUNT || 
         head.y < 0 || head.y >= GRID_COUNT ||
         snake.some(segment => segment.x === head.x && segment.y === head.y)) &&
        !powerUpStates.shield.active) {
        gameOver();
        return;
    }
    
    // Add new head
    snake.unshift(head);
    
    // Handle magnet power-up
    if (powerUpStates.magnet.active) {
        const magnetRange = 5 + upgrades.magnet;
        const dx = food.x - head.x;
        const dy = food.y - head.y;
        if (Math.abs(dx) <= magnetRange && Math.abs(dy) <= magnetRange) {
            food.x -= Math.sign(dx);
            food.y -= Math.sign(dy);
        }
    }
    
    // Check for item collections
    checkItemCollections(head);
    
    // Update special food timer
    if (specialFood) {
        specialFood.timer -= gameLoop.interval;
        if (specialFood.timer <= 0) {
            specialFood = null;
        }
    }
    
    // Update particles
    updateParticles();
    
    // Spawn new items
    if (Math.random() < 0.005) spawnPowerUp();
    if (!specialFood && Math.random() < 0.002) spawnSpecialFood();
    
    // Draw game state
    draw();
}

function checkItemCollections(head) {
    // Check food collection
    if (head.x === food.x && head.y === food.y) {
        const points = food.type === 'golden' ? 5 : 1;
        score += points;
        coins_collected += food.type === 'golden' ? 3 : 1;
        
        // Create collection particles
        for (let i = 0; i < (food.type === 'golden' ? 10 : 5); i++) {
            createParticle(food.x, food.y, food.type === 'golden' ? '#ffd700' : '#e74c3c');
        }
        
        document.getElementById('scoreValue').textContent = score;
        document.getElementById('coinsValue').textContent = coins_collected;
        localStorage.setItem('snakeCoins', coins_collected);
        
        if (score > highScore) {
            highScore = score;
            document.getElementById('highScoreValue').textContent = highScore;
            localStorage.setItem('snakeHighScore', highScore);
        }
        
        spawnFood();
    } else {
        snake.pop();
    }
    
    // Check special food collection
    if (specialFood && head.x === specialFood.x && head.y === specialFood.y) {
        score += specialFood.points;
        coins_collected += 10;
        document.getElementById('scoreValue').textContent = score;
        document.getElementById('coinsValue').textContent = coins_collected;
        for (let i = 0; i < 15; i++) {
            createParticle(specialFood.x, specialFood.y, '#ff00ff', 'special');
        }
        specialFood = null;
    }
    
    // Check power-up collection
    powerUps.forEach((powerUp, index) => {
        if (head.x === powerUp.x && head.y === powerUp.y) {
            activatePowerUp(powerUp.type);
            powerUps.splice(index, 1);
            for (let i = 0; i < 8; i++) {
                createParticle(powerUp.x, powerUp.y, '#3498db', 'powerup');
            }
        }
    });
}

function updatePowerUps() {
    Object.keys(powerUpStates).forEach(key => {
        if (powerUpStates[key].active) {
            powerUpStates[key].timer -= gameLoop.interval;
            
            // Update UI timer
            const element = document.getElementById(key);
            const seconds = Math.ceil(powerUpStates[key].timer / 1000);
            element.querySelector('.power-up-timer').textContent = seconds;
            
            if (powerUpStates[key].timer <= 0) {
                powerUpStates[key].active = false;
                element.classList.remove('active');
                element.querySelector('.power-up-timer').textContent = '';
            }
        }
    });
}

function activatePowerUp(type) {
    const powerUpKey = type + 'Boost';
    powerUpStates[type] = {
        ...powerUpStates[type],
        active: true,
        timer: powerUpStates[type].duration
    };
    
    const element = document.getElementById(type);
    element.classList.add('active');
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const particle = particles[i];
        
        // Update position
        particle.x += particle.velocity.x;
        particle.y += particle.velocity.y;
        
        // Update appearance
        particle.alpha -= 0.02;
        particle.scale += particle.type === 'special' ? 0.1 : 0.02;
        
        if (particle.alpha <= 0) {
            particles.splice(i, 1);
        }
    }
}

// Draw game state
function draw() {
    // Clear canvas
    ctx.fillStyle = '#34495e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw particles
    particles.forEach(particle => {
        ctx.save();
        ctx.globalAlpha = particle.alpha;
        ctx.translate(particle.x, particle.y);
        ctx.scale(particle.scale, particle.scale);
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });
    
    // Draw special food
    if (specialFood) {
        const glowSize = 5 * Math.sin(Date.now() / 200) + 10;
        ctx.save();
        ctx.shadowColor = '#ff00ff';
        ctx.shadowBlur = glowSize;
        ctx.fillStyle = '#ff00ff';
        ctx.fillRect(
            specialFood.x * GRID_SIZE,
            specialFood.y * GRID_SIZE,
            GRID_SIZE - 1,
            GRID_SIZE - 1
        );
        ctx.restore();
    }
    
    // Draw power-ups
    powerUps.forEach(powerUp => {
        ctx.save();
        ctx.fillStyle = powerUp.type === 'speed' ? '#f1c40f' :
                       powerUp.type === 'shield' ? '#3498db' : '#e67e22';
        const glow = 5 * Math.sin(Date.now() / 200) + 5;
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = glow;
        ctx.beginPath();
        ctx.arc(
            powerUp.x * GRID_SIZE + GRID_SIZE/2,
            powerUp.y * GRID_SIZE + GRID_SIZE/2,
            GRID_SIZE/2 - 2,
            0,
            Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
    });
    
    // Draw food
    ctx.save();
    ctx.fillStyle = food.type === 'golden' ? '#ffd700' : '#e74c3c';
    if (food.type === 'golden') {
        ctx.shadowColor = '#ffd700';
        ctx.shadowBlur = 10;
    }
    ctx.beginPath();
    ctx.arc(
        food.x * GRID_SIZE + GRID_SIZE/2,
        food.y * GRID_SIZE + GRID_SIZE/2,
        GRID_SIZE/2 - 2,
        0,
        Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
    
    // Draw snake
    snake.forEach((segment, index) => {
        ctx.save();
        if (index === 0) {
            // Draw head
            const pattern = powerUpStates.shield.active ? 
                          snakePatterns.head.shield : 
                          snakePatterns.head.normal;
            
            ctx.translate(
                segment.x * GRID_SIZE + GRID_SIZE/2,
                segment.y * GRID_SIZE + GRID_SIZE/2
            );
            
            // Rotate head based on direction
            const rotation = direction === 'right' ? 0 :
                           direction === 'down' ? Math.PI/2 :
                           direction === 'left' ? Math.PI :
                           -Math.PI/2;
            ctx.rotate(rotation);
            
            ctx.drawImage(
                pattern,
                -GRID_SIZE/2,
                -GRID_SIZE/2,
                GRID_SIZE,
                GRID_SIZE
            );
        } else {
            // Draw body
            ctx.fillStyle = snakePatterns.body;
            if (powerUpStates.shield.active) {
                ctx.shadowColor = '#3498db';
                ctx.shadowBlur = 10;
            }
            ctx.fillRect(
                segment.x * GRID_SIZE,
                segment.y * GRID_SIZE,
                GRID_SIZE - 1,
                GRID_SIZE - 1
            );
        }
        ctx.restore();
    });
    
    // Draw power-up effects
    if (powerUpStates.speedBoost.active) {
        ctx.save();
        ctx.strokeStyle = '#f1c40f';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        snake.forEach((segment, index) => {
            if (index === 0) {
                ctx.moveTo(segment.x * GRID_SIZE + GRID_SIZE/2, segment.y * GRID_SIZE + GRID_SIZE/2);
            } else {
                ctx.lineTo(segment.x * GRID_SIZE + GRID_SIZE/2, segment.y * GRID_SIZE + GRID_SIZE/2);
            }
        });
        ctx.stroke();
        ctx.restore();
    }
}

// Upgrade system
function updateUpgradeUI() {
    document.getElementById('speedLevel').textContent = upgrades.speed;
    document.getElementById('magnetLevel').textContent = upgrades.magnet;
    document.getElementById('shieldLevel').textContent = upgrades.shield;
    document.getElementById('coinsValue').textContent = coins_collected;
}

function purchaseUpgrade(type) {
    const costs = {
        speed: 50,
        magnet: 75,
        shield: 100
    };
    
    const cost = costs[type] * (upgrades[type] + 1);
    
    if (coins_collected >= cost) {
        coins_collected -= cost;
        upgrades[type]++;
        localStorage.setItem('upgrade' + type.charAt(0).toUpperCase() + type.slice(1), upgrades[type]);
        localStorage.setItem('snakeCoins', coins_collected);
        updateUpgradeUI();
        
        // Create purchase effect
        createParticle(
            canvas.width / (2 * GRID_SIZE),
            canvas.height / (2 * GRID_SIZE),
            '#ffd700',
            'upgrade'
        );
    }
}

// Game over
function gameOver() {
    clearInterval(gameLoop);
    document.getElementById('gameOver').classList.remove('hidden');
    document.getElementById('finalScore').textContent = score;
    updateUpgradeUI();
}

// Handle keyboard input
document.addEventListener('keydown', (event) => {
    switch (event.key) {
        case 'ArrowUp':
            if (direction !== 'down') nextDirection = 'up';
            break;
        case 'ArrowDown':
            if (direction !== 'up') nextDirection = 'down';
            break;
        case 'ArrowLeft':
            if (direction !== 'right') nextDirection = 'left';
            break;
        case 'ArrowRight':
            if (direction !== 'left') nextDirection = 'right';
            break;
    }
});

// Mobile controls
function setupMobileControls() {
    if ('ontouchstart' in window) {
        document.querySelector('.touch-controls').classList.remove('hidden');
        
        ['upBtn', 'downBtn', 'leftBtn', 'rightBtn'].forEach(id => {
            const btn = document.getElementById(id);
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                const dir = id.replace('Btn', '');
                switch (dir) {
                    case 'up':
                        if (direction !== 'down') nextDirection = 'up';
                        break;
                    case 'down':
                        if (direction !== 'up') nextDirection = 'down';
                        break;
                    case 'left':
                        if (direction !== 'right') nextDirection = 'left';
                        break;
                    case 'right':
                        if (direction !== 'left') nextDirection = 'right';
                        break;
                }
            });
        });
    }
}

// Restart game function
function restartGame() {
    initGame();
}

// Set up upgrade buttons
document.getElementById('speedUpgrade').addEventListener('click', () => purchaseUpgrade('speed'));
document.getElementById('magnetUpgrade').addEventListener('click', () => purchaseUpgrade('magnet'));
document.getElementById('shieldUpgrade').addEventListener('click', () => purchaseUpgrade('shield'));

// Start the game when the page loads
window.onload = () => {
    setupMobileControls();
    initGame();
};