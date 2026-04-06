const DIRECTIONS = [
    [-1,-1],[-1,0],[-1,1],
    [0,-1],       [0,1],
    [1,-1],[1,0],[1,1]
];
function getBalancedPositions(size, playerIndex, totalPlayers) {
    const mid = Math.floor(size / 2);

    if (totalPlayers === 2) {
        if (playerIndex === 0) return [[mid - 1, mid - 1], [mid, mid]];
        if (playerIndex === 1) return [[mid - 1, mid], [mid, mid - 1]];
    }

    if (totalPlayers === 3) {
        if (playerIndex === 0) return [[mid - 1, mid - 1], [mid, mid]];
        if (playerIndex === 1) return [[mid - 1, mid], [mid, mid - 1]];
        if (playerIndex === 2) return [[mid - 2, mid], [mid + 1, mid]];
    }

    if (totalPlayers === 4) {
        if (playerIndex === 0) return [[mid - 1, mid - 1], [mid - 1, mid]];
        if (playerIndex === 1) return [[mid, mid - 1], [mid, mid]];
        if (playerIndex === 2) return [[mid - 2, mid - 1], [mid - 2, mid]];
        if (playerIndex === 3) return [[mid + 1, mid - 1], [mid + 1, mid]];
    }

    return [];
}
function createBoard(players) {
    const size = 8;

    const board = Array.from({ length: size }, () =>
        Array(size).fill(null)
    );

    for (let p = 0; p < players; p++) {
        const positions = getBalancedPositions(size, p, players);

        positions.forEach(([x, y]) => {
            if (
                Number.isInteger(x) &&
                Number.isInteger(y) &&
                x >= 0 && y >= 0 &&
                x < size && y < size
            ) {
                board[x][y] = p + 1;
            }
        });
    }

    return board;
}// ====== HÀM KIỂM TRA NƯỚC ĐI ======
function hasValidMove(board, player) {
    for (let i = 0; i < board.length; i++)
        for (let j = 0; j < board.length; j++)
            if (isValidMove(board, i, j, player)) return true;
    return false;
}

function isValidMove(board, x, y, player) {
    if (board[x][y] !== null) return false;
    const size = board.length;

    for (let [dx, dy] of DIRECTIONS) {
        let i = x + dx;
        let j = y + dy;
        let found = false;

        while (i >= 0 && i < size && j >= 0 && j < size &&
        board[i][j] !== null && board[i][j] !== player) {
            found = true;
            i += dx; j += dy;
        }

        if (found && i >= 0 && i < size && j >= 0 && j < size &&
            board[i][j] === player) return true;
    }

    return false;
}

function move(board, x, y, player) {
    if (!isValidMove(board, x, y, player)) return { valid: false };
    const newBoard = board.map(r => [...r]);
    newBoard[x][y] = player;
    const size = board.length;

    for (let [dx, dy] of DIRECTIONS) {
        let i = x + dx, j = y + dy, cells = [];
        while (i >= 0 && i < size && j >= 0 && j < size &&
        newBoard[i][j] !== null && newBoard[i][j] !== player) {
            cells.push([i, j]);
            i += dx; j += dy;
        }
        if (cells.length && i >= 0 && i < size && j >= 0 && j < size &&
            newBoard[i][j] === player)
            cells.forEach(([cx, cy]) => newBoard[cx][cy] = player);
    }

    return { valid: true, board: newBoard };
}

function calculateScores(board) {
    const scores = {};
    board.forEach(row => row.forEach(c => {
        if (c !== null) scores[c] = (scores[c] || 0) + 1;
    }));
    return scores;
}

function isBoardFull(board) {
    return board.every(row => row.every(c => c !== null));
}

function getWinner(scores) {
    const max = Math.max(...Object.values(scores));
    const winners = Object.keys(scores).filter(k => scores[k] === max);
    return winners.length === 1 ? Number(winners[0]) : winners.map(Number);
}

module.exports = {
    createBoard,
    move,
    hasValidMove,
    calculateScores,
    isBoardFull,
    getWinner
};