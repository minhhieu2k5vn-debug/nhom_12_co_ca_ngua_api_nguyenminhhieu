const express = require("express");
const cors = require("cors");
const WebSocket = require("ws");
const jwt = require("jsonwebtoken");

const { register, login } = require("./user");
const { createRoom, getRoom, broadcast, removePlayer, COLORS, startGame} = require("./room");
const { hasValidMove, isBoardFull, calculateScores, getWinner, createBoard, move} = require("./board");

const app = express();
app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

/* AUTH */
app.post("/register", async (req, res) => {
    await register(req.body.username, req.body.password);
    res.json({ ok: true });
});

app.post("/login", async (req, res) => {
    const user = await login(req.body.username, req.body.password);
    if (!user) return res.status(401).json({ err: true });

    const token = jwt.sign(
        { id: user.id },
        "SECRET_KEY"
    );

    res.status(200).json({ token });
});

/* ROOM */
app.post("/create-room",async (req, res) => {
    console.log(req.body)
    console.log("Hi")
    const room = createRoom(req.body.players);
    res.json(room);
});

const server = app.listen(3001, () => {
    console.log("🚀 Server running at http://localhost:3001");
});

/* WS */
const wss = new WebSocket.Server({ server });


wss.on("connection", (ws) => {
    console.log("🟢 Client connected");

    ws.on("message", (msg) => {
        try {
            const data = JSON.parse(msg);
            const room = getRoom(data.roomId);

            if (!room) return;

            // ================= JOIN =================
            if (data.type === "join") {
                if (room.players.length >= room.maxPlayers) return;

                const playerId = room.players.length + 1;

                const playerObj = {
                    ws,
                    player: playerId,
                    name: data.name,
                    color: COLORS[playerId - 1],
                    dead:false
                };

                room.players.push(playerObj);

                ws.playerId = playerId;
                ws.roomId = data.roomId;

                console.log("JOIN:", data.name, "-> player", playerId);


                if (room.players.length === room.maxPlayers) {
                    console.log("🔥 GAME START WITH:", room.maxPlayers);

                    room.started = true;

                    room.board = createBoard(room.maxPlayers);

                    console.log("🧠 INIT BOARD:", room.board);


                    room.currentPlayer =
                        Math.floor(Math.random() * room.players.length) + 1;


                    room.winner = undefined;
                    room.scores = undefined;
                }

                broadcast(room);
            }

            // ================= MOVE =================
            if (data.type === "move") {

                if (!room.started) return;
                if (!room.board) return;

                // ❌ chưa tới lượt
                if (room.currentPlayer !== data.player) {
                    ws.send(JSON.stringify({
                        type: "error",
                        message: "❌ Chưa đến lượt của bạn!"
                    }));
                    return;
                }

                // ❌ ô đã có quân
                if (room.board?.[data.x]?.[data.y] !== null) {
                    ws.send(JSON.stringify({
                        type: "error",
                        message: "❌ Ô này đã có quân!"
                    }));
                    return;
                }

                // 💀 đã chết (không còn quân)
                const isDead = !room.board.flat().includes(data.player);
                if (isDead) {
                    ws.send(JSON.stringify({
                        type: "error",
                        message: "❌ Bạn đã thua!"
                    }));
                    return;
                }

                // ✅ FIX QUAN TRỌNG: move phải trả {valid, board}
                const result = move(
                    room.board,
                    data.x,
                    data.y,
                    data.player
                );

                // ❌ nước đi không hợp lệ (🔥 FIX CHỖ NÀY)
                if (!result || !result.valid) {
                    ws.send(JSON.stringify({
                        type: "error",
                        message: "❌ Nước đi không hợp lệ!"
                    }));
                    return;
                }

                // ✅ update board
                room.board = result.board;

                // ================= 💀 CHECK PLAYER =================
                room.players.forEach(p => {
                    const hasPiece = room.board.flat().includes(p.player);
                    const hasMove = hasValidMove(room.board, p.player);

                    p.dead = !hasPiece || !hasMove;
                });

                // ================= 🔄 CHỌN NGƯỜI TIẾP =================
                let currentIndex = room.players.findIndex(
                    p => p.player === room.currentPlayer
                );

                let found = false;

                for (let i = 1; i <= room.players.length; i++) {
                    const idx = (currentIndex + i) % room.players.length;
                    const next = room.players[idx];

                    if (next.dead) continue;

                    room.currentPlayer = next.player;
                    found = true;
                    break;
                }

                // ================= 🏁 GAME LOGIC =================
                const alivePlayers = room.players.filter(p => !p.dead);

                // 🎯 CASE 1: chỉ còn 1 người sống
                if (alivePlayers.length === 1) {
                    room.started = false;
                    room.winner = alivePlayers[0].player;
                }

                // 🎯 CASE 2: không còn ai đi được
                else if (!found) {
                    const scores = calculateScores(room.board);
                    room.started = false;
                    room.scores = scores;
                    room.winner = getWinner(scores);
                }

                // 🎯 CASE 3: board full
                else if (isBoardFull(room.board)) {
                    const scores = calculateScores(room.board);
                    room.started = false;
                    room.scores = scores;
                    room.winner = getWinner(scores);
                }

                broadcast(room);
            }            // ================= 🔄 RESTART =================
            if (data.type === "restart") {
                if (!room) return;

                console.log("🔄 RESTART ROOM:", room.id);

                // reset game
                room.board = createBoard(room.maxPlayers);
                room.currentPlayer =
                    Math.floor(Math.random() * room.players.length) + 1;

                room.started = true;
                room.winner = undefined;
                room.scores = undefined;

                // reset trạng thái player
                room.players.forEach(p => {
                    p.dead = false;
                });

                broadcast(room);
            }
        } catch
            (err) {
            console.log("❌ Error:", err);
        }
    });

    ws.on("close", () => {
        console.log("🔴 Client disconnected");
        removePlayer(ws);
    });
});