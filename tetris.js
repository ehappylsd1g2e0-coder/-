// ゲーム設定
const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const BLOCK_SIZE = 30;

// テトリミノの形状定義
const TETROMINOS = {
    I: [
        [[1, 1, 1, 1]],
        [[1], [1], [1], [1]]
    ],
    O: [
        [[1, 1], [1, 1]]
    ],
    T: [
        [[0, 1, 0], [1, 1, 1]],
        [[1, 0], [1, 1], [1, 0]],
        [[1, 1, 1], [0, 1, 0]],
        [[0, 1], [1, 1], [0, 1]]
    ],
    S: [
        [[0, 1, 1], [1, 1, 0]],
        [[1, 0], [1, 1], [0, 1]]
    ],
    Z: [
        [[1, 1, 0], [0, 1, 1]],
        [[0, 1], [1, 1], [1, 0]]
    ],
    J: [
        [[1, 0, 0], [1, 1, 1]],
        [[1, 1], [1, 0], [1, 0]],
        [[1, 1, 1], [0, 0, 1]],
        [[0, 1], [0, 1], [1, 1]]
    ],
    L: [
        [[0, 0, 1], [1, 1, 1]],
        [[1, 0], [1, 0], [1, 1]],
        [[1, 1, 1], [1, 0, 0]],
        [[1, 1], [0, 1], [0, 1]]
    ]
};

// テトリミノの色
const COLORS = {
    I: '#00f0f0',
    O: '#f0f000',
    T: '#a000f0',
    S: '#00f000',
    Z: '#f00000',
    J: '#0000f0',
    L: '#f0a000'
};

// 動物の絵文字マッピング
const ANIMALS = {
    I: '🐱', // 猫
    O: '🐶', // 犬
    T: '🐰', // うさぎ
    S: '🐸', // カエル
    Z: '🐧', // ペンギン
    J: '🐻', // クマ
    L: '🦊'  // キツネ
};

// 動物画像のキャンバス要素を作成する関数
function createAnimalImage(animal, size) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = size;
    canvas.height = size;
    
    // 背景色を設定
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    
    // 絵文字を描画
    ctx.font = `${size * 0.7}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000000';
    ctx.fillText(animal, size / 2, size / 2);
    
    return canvas;
}

// ゲーム状態
class TetrisGame {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.nextCanvas = document.getElementById('next-canvas');
        this.nextCtx = this.nextCanvas.getContext('2d');
        
        this.board = this.createBoard();
        this.currentPiece = null;
        this.nextPiece = null;
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.gameOver = false;
        this.paused = false;
        this.dropTime = 0;
        this.dropInterval = 1000;
        
        // 動物画像を事前に作成
        this.animalImages = {};
        Object.keys(ANIMALS).forEach(type => {
            this.animalImages[type] = createAnimalImage(ANIMALS[type], BLOCK_SIZE);
        });
        
        this.init();
    }
    
    createBoard() {
        return Array(BOARD_HEIGHT).fill().map(() => Array(BOARD_WIDTH).fill(0));
    }
    
    init() {
        this.currentPiece = this.createPiece();
        this.nextPiece = this.createPiece();
        this.updateDisplay();
        this.draw();
        this.gameLoop();
    }
    
    createPiece() {
        const types = Object.keys(TETROMINOS);
        const type = types[Math.floor(Math.random() * types.length)];
        return {
            type: type,
            shape: TETROMINOS[type][0],
            x: Math.floor(BOARD_WIDTH / 2) - Math.floor(TETROMINOS[type][0][0].length / 2),
            y: 0,
            rotation: 0
        };
    }
    
    rotatePiece(piece) {
        const type = piece.type;
        const rotations = TETROMINOS[type];
        const nextRotation = (piece.rotation + 1) % rotations.length;
        return {
            ...piece,
            shape: rotations[nextRotation],
            rotation: nextRotation
        };
    }
    
    isValidMove(piece, dx = 0, dy = 0) {
        for (let y = 0; y < piece.shape.length; y++) {
            for (let x = 0; x < piece.shape[y].length; x++) {
                if (piece.shape[y][x]) {
                    const newX = piece.x + x + dx;
                    const newY = piece.y + y + dy;
                    
                    if (newX < 0 || newX >= BOARD_WIDTH || 
                        newY >= BOARD_HEIGHT || 
                        (newY >= 0 && this.board[newY][newX])) {
                        return false;
                    }
                }
            }
        }
        return true;
    }
    
    placePiece() {
        for (let y = 0; y < this.currentPiece.shape.length; y++) {
            for (let x = 0; x < this.currentPiece.shape[y].length; x++) {
                if (this.currentPiece.shape[y][x]) {
                    const boardY = this.currentPiece.y + y;
                    const boardX = this.currentPiece.x + x;
                    if (boardY >= 0) {
                        this.board[boardY][boardX] = this.currentPiece.type;
                    }
                }
            }
        }
        
        this.clearLines();
        this.currentPiece = this.nextPiece;
        this.nextPiece = this.createPiece();
        
        if (!this.isValidMove(this.currentPiece)) {
            this.gameOver = true;
            this.showGameOver();
        }
    }
    
    clearLines() {
        let linesCleared = 0;
        
        for (let y = BOARD_HEIGHT - 1; y >= 0; y--) {
            if (this.board[y].every(cell => cell !== 0)) {
                this.board.splice(y, 1);
                this.board.unshift(Array(BOARD_WIDTH).fill(0));
                linesCleared++;
                y++; // 同じ行を再チェック
            }
        }
        
        if (linesCleared > 0) {
            this.lines += linesCleared;
            this.score += this.calculateScore(linesCleared);
            this.level = Math.floor(this.lines / 10) + 1;
            this.dropInterval = Math.max(50, 1000 - (this.level - 1) * 100);
            this.updateDisplay();
        }
    }
    
    calculateScore(lines) {
        const baseScore = [0, 100, 300, 500, 800];
        return baseScore[lines] * this.level;
    }
    
    movePiece(dx, dy) {
        if (this.isValidMove(this.currentPiece, dx, dy)) {
            this.currentPiece.x += dx;
            this.currentPiece.y += dy;
            return true;
        }
        return false;
    }
    
    rotatePieceIfValid() {
        const rotated = this.rotatePiece(this.currentPiece);
        if (this.isValidMove(rotated)) {
            this.currentPiece = rotated;
        }
    }
    
    drop() {
        if (!this.movePiece(0, 1)) {
            this.placePiece();
        }
    }
    
    hardDrop() {
        while (this.movePiece(0, 1)) {
            this.score += 2;
        }
        this.placePiece();
        this.updateDisplay();
    }
    
    draw() {
        // ボードをクリア
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // グリッドを描画
        this.drawGrid();
        
        // 配置済みのブロックを描画
        this.drawBoard();
        
        // 現在のピースを描画
        if (this.currentPiece) {
            this.drawPiece(this.currentPiece);
        }
        
        // 次のピースを描画
        this.drawNextPiece();
    }
    
    drawGrid() {
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 1;
        
        for (let x = 0; x <= BOARD_WIDTH; x++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x * BLOCK_SIZE, 0);
            this.ctx.lineTo(x * BLOCK_SIZE, BOARD_HEIGHT * BLOCK_SIZE);
            this.ctx.stroke();
        }
        
        for (let y = 0; y <= BOARD_HEIGHT; y++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y * BLOCK_SIZE);
            this.ctx.lineTo(BOARD_WIDTH * BLOCK_SIZE, y * BLOCK_SIZE);
            this.ctx.stroke();
        }
    }
    
    drawBoard() {
        for (let y = 0; y < BOARD_HEIGHT; y++) {
            for (let x = 0; x < BOARD_WIDTH; x++) {
                if (this.board[y][x]) {
                    this.drawBlock(x, y, this.board[y][x]);
                }
            }
        }
    }
    
    drawPiece(piece) {
        for (let y = 0; y < piece.shape.length; y++) {
            for (let x = 0; x < piece.shape[y].length; x++) {
                if (piece.shape[y][x]) {
                    this.drawBlock(piece.x + x, piece.y + y, piece.type);
                }
            }
        }
    }
    
    drawBlock(x, y, type) {
        const pixelX = x * BLOCK_SIZE;
        const pixelY = y * BLOCK_SIZE;
        
        // 背景色を描画
        this.ctx.fillStyle = COLORS[type];
        this.ctx.fillRect(pixelX, pixelY, BLOCK_SIZE, BLOCK_SIZE);
        
        // 動物画像を描画
        if (this.animalImages[type]) {
            this.ctx.drawImage(this.animalImages[type], pixelX, pixelY, BLOCK_SIZE, BLOCK_SIZE);
        }
        
        // ブロックの境界線
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(pixelX, pixelY, BLOCK_SIZE, BLOCK_SIZE);
    }
    
    drawNextPiece() {
        this.nextCtx.fillStyle = '#000';
        this.nextCtx.fillRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        
        if (this.nextPiece) {
            const shape = this.nextPiece.shape;
            const blockSize = 20;
            const offsetX = (this.nextCanvas.width - shape[0].length * blockSize) / 2;
            const offsetY = (this.nextCanvas.height - shape.length * blockSize) / 2;
            
            // 次のピース用の小さい動物画像を作成
            const nextAnimalImage = createAnimalImage(ANIMALS[this.nextPiece.type], blockSize);
            
            for (let y = 0; y < shape.length; y++) {
                for (let x = 0; x < shape[y].length; x++) {
                    if (shape[y][x]) {
                        const pixelX = offsetX + x * blockSize;
                        const pixelY = offsetY + y * blockSize;
                        
                        // 背景色を描画
                        this.nextCtx.fillStyle = COLORS[this.nextPiece.type];
                        this.nextCtx.fillRect(pixelX, pixelY, blockSize, blockSize);
                        
                        // 動物画像を描画
                        this.nextCtx.drawImage(nextAnimalImage, pixelX, pixelY, blockSize, blockSize);
                        
                        // 境界線を描画
                        this.nextCtx.strokeStyle = '#fff';
                        this.nextCtx.lineWidth = 1;
                        this.nextCtx.strokeRect(pixelX, pixelY, blockSize, blockSize);
                    }
                }
            }
        }
    }
    
    updateDisplay() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('level').textContent = this.level;
        document.getElementById('lines').textContent = this.lines;
    }
    
    showGameOver() {
        document.getElementById('final-score').textContent = this.score;
        document.getElementById('game-over').style.display = 'block';
    }
    
    gameLoop() {
        if (this.gameOver || this.paused) {
            return;
        }
        
        const now = Date.now();
        if (now - this.dropTime > this.dropInterval) {
            this.drop();
            this.dropTime = now;
        }
        
        this.draw();
        requestAnimationFrame(() => this.gameLoop());
    }
    
    pause() {
        this.paused = !this.paused;
        if (!this.paused && !this.gameOver) {
            this.gameLoop();
        }
    }
}

// ゲームインスタンス
let game;

// ゲーム開始
function startNewGame() {
    document.getElementById('game-over').style.display = 'none';
    game = new TetrisGame();
}

// キーボード操作
document.addEventListener('keydown', (e) => {
    if (!game || game.gameOver || game.paused) {
        if (e.code === 'Space') {
            if (game) game.pause();
        }
        return;
    }
    
    switch (e.code) {
        case 'ArrowLeft':
            game.movePiece(-1, 0);
            break;
        case 'ArrowRight':
            game.movePiece(1, 0);
            break;
        case 'ArrowDown':
            game.drop();
            game.score += 1;
            game.updateDisplay();
            break;
        case 'ArrowUp':
            game.rotatePieceIfValid();
            break;
        case 'Space':
            game.pause();
            break;
    }
    
    game.draw();
});

// ゲーム開始
window.addEventListener('load', () => {
    startNewGame();
});
