const {
    createBoard,
    move,
    hasValidMove,
    calculateScores,
    isBoardFull,
    getWinner
} = require("./board");

const { v4: uuid } = require("uuid");

const rooms = {};
const COLORS = ["black", "white", "red", "blue"];

function createRoom(players) {
    const id = uuid();

    rooms[id] = {
        id,
        board: createBoard(players),
        currentPlayer: 1,
        players: [],
        maxPlayers: players,
        started: false,
        winner: null
    };

    return rooms[id];
}

function getRoom(id) {
    return rooms[id];
}

// ✅ FIX: clone board khi gửi
function broadcast(room) {
    const scores = calculateScores(room.board);

    const payload = {
        type: room.started ? "update" : "waiting",
        id: room.id,

        // 🔥 QUAN TRỌNG
        board: room.board.map(row => [...row]),

        currentPlayer: room.currentPlayer,
        started: room.started,
        maxPlayers: room.maxPlayers,
        winner: room.winner,

        players: room.players.map(pl => ({
            player: pl.player,
            name: pl.name,
            color: pl.color,
            score: scores[pl.player] || 0
        }))
    };

    room.players.forEach(p => {
        if (p.ws.readyState === 1) {
            p.ws.send(JSON.stringify({
                ...payload,
                player: p.player
            }));
        }
    });
}

// ✅ FIX FULL LOGIC
function handleMove(ws, room, x, y, player) {
    if (!room.started) return;

    if (player !== room.currentPlayer) {
        return ws.send(JSON.stringify({
            type: "error",
            message: "❌ Chưa đến lượt!"
        }));
    }

    if (room.board?.[x]?.[y] !== null) {
        return ws.send(JSON.stringify({
            type: "error",
            message: "❌ Ô này đã có quân!"
        }));
    }

    const result = move(room.board, x, y, player);

    if (!result.valid) {
        return ws.send(JSON.stringify({
            type: "error",
            message: "❌ Nước đi không hợp lệ!"
        }));
    }

    room.board = result.board;

    // 🔄 NEXT PLAYER (chuẩn, không bug)
    let next = room.currentPlayer;
    let found = false;

    for (let i = 0; i < room.maxPlayers; i++) {
        next = (next % room.maxPlayers) + 1;
        if (hasValidMove(room.board, next)) {
            found = true;
            break;
        }
    }

    if (found) {
        room.currentPlayer = next;
    }

    // 🏁 END GAME chuẩn
    const scores = calculateScores(room.board);
    const noMoves = room.players.every(p => !hasValidMove(room.board, p.player));

    if (isBoardFull(room.board) || noMoves) {
        room.started = false;
        room.winner = getWinner(scores);
    }

    broadcast(room);
}

function removePlayer(ws) {
    for (const id in rooms) {
        const room = rooms[id];

        room.players = room.players.filter(p => p.ws !== ws);

        if (room.players.length === 0) {
            delete rooms[id];
        } else {
            room.started = false;
            broadcast(room);
        }
    }
}

module.exports = {
    createRoom,
    getRoom,
    broadcast,
    handleMove,
    removePlayer,
    COLORS
};