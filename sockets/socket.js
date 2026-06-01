// sockets/socket.js
let roomMembers = {};
let activeCalls = {};
let gameState   = {};

module.exports = (io) => {
  io.on("connection", (socket) => {

    // JOIN
    socket.on("joinRoom", ({ roomId, userId, username }) => {
      socket.join("room_" + roomId);
      socket.roomId = roomId; socket.userId = userId; socket.username = username;
      if (!roomMembers[roomId]) roomMembers[roomId] = [];
      roomMembers[roomId] = roomMembers[roomId].filter(u => u.userId !== userId);
      roomMembers[roomId].push({ userId, username, socketId: socket.id });
      io.to("room_" + roomId).emit("roomMembers", roomMembers[roomId]);
    });

    // DISCONNECT
    socket.on("disconnect", () => {
      const { roomId } = socket;
      if (!roomId || !roomMembers[roomId]) return;
      roomMembers[roomId] = roomMembers[roomId].filter(u => u.socketId !== socket.id);
      if (roomMembers[roomId].length === 0) {
        delete roomMembers[roomId]; delete activeCalls[roomId]; delete gameState[roomId];
      } else {
        io.to("room_" + roomId).emit("roomMembers", roomMembers[roomId]);
      }
      if (activeCalls[roomId]?.callerId === socket.id) {
        delete activeCalls[roomId];
        io.to("room_" + roomId).emit("callEnded");
      }
    });

    // MESSAGES
    socket.on("sendRoomMessage", ({ room_id, sender_id, message, file_url, type }) => {
      const time = new Date().toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" });
      io.to("room_" + room_id).emit("roomMessage", {
        sender_id, username: socket.username || "User",
        message: message||"", file_url: file_url||null,
        type: type||"text", time,
        messageId: Date.now() + "_" + Math.random()
      });
    });

    // EDIT — broadcast to whole room
    socket.on("editMessage", ({ roomId, messageId, newText }) => {
      io.to("room_" + roomId).emit("messageEdited", { messageId, newText });
    });

    // PIN — broadcast to whole room
    socket.on("pinMessage", ({ roomId, messageId, pinned, text, username }) => {
      io.to("room_" + roomId).emit("messagePinned", { messageId, pinned, text, username });
    });

    // TYPING
    socket.on("typing",     ({ roomId, username }) => socket.to("room_"+roomId).emit("userTyping", username));
    socket.on("stopTyping", ({ roomId })           => socket.to("room_"+roomId).emit("userStopTyping"));

    // CALL — KEY FIX: acceptCall returns calleeId so caller knows where to send offer
    socket.on("startCall", ({ roomId, type, username }) => {
      if (activeCalls[roomId]) { socket.emit("callBusy"); return; }
      activeCalls[roomId] = { callerId: socket.id };
      socket.to("room_"+roomId).emit("incomingCall", { from: socket.id, type, username: username||socket.username });
    });

    socket.on("acceptCall", ({ to }) => {
      if (!to) return;
      io.to(to).emit("callAccepted", { calleeId: socket.id });
    });

    socket.on("rejectCall", ({ to }) => {
      if (!to) return;
      io.to(to).emit("callRejected");
      if (socket.roomId) delete activeCalls[socket.roomId];
    });

    socket.on("signal", ({ to, data }) => {
      if (!to || !data) return;
      io.to(to).emit("signal", { from: socket.id, data });
    });

    socket.on("endCall", ({ roomId }) => {
      delete activeCalls[roomId];
      io.to("room_"+roomId).emit("callEnded");
    });

    // GAMES
    socket.on("gameInvite", ({ roomId, game }) => {
      socket.to("room_"+roomId).emit("gameInvite", { from: socket.id, username: socket.username, game });
    });

    socket.on("gameAccept", ({ roomId, to, game }) => {
      const state = game==="ttt"
        ? { board: Array(9).fill(null), turn: to, winner: null }
        : { choices: {}, result: null };
      gameState[roomId] = { game, state, players: [to, socket.id] };
      io.to(to).emit("gameStart", { game, state, role:"X", oppId: socket.id });
      socket.emit("gameStart",    { game, state, role:"O", oppId: to });
    });

    socket.on("gameMove", ({ roomId, move }) => {
      const gs = gameState[roomId]; if (!gs) return;
      if (gs.game==="ttt") {
        if (gs.state.board[move.i] || gs.state.winner) return;
        gs.state.board[move.i] = move.mark;
        gs.state.winner = checkTTT(gs.state.board);
        gs.state.turn = move.mark==="X" ? gs.players[1] : gs.players[0];
      } else {
        gs.state.choices[socket.id] = move.choice;
        if (Object.keys(gs.state.choices).length===2) {
          const [p1,p2] = gs.players;
          gs.state.result = rpsResult(gs.state.choices[p1], gs.state.choices[p2], p1, p2);
        }
      }
      io.to("room_"+roomId).emit("gameState", gs.state);
    });

    socket.on("gameReset", ({ roomId }) => {
      if (!gameState[roomId]) return;
      const { game, players } = gameState[roomId];
      gameState[roomId].state = game==="ttt"
        ? { board: Array(9).fill(null), turn: players[0], winner: null }
        : { choices: {}, result: null };
      io.to("room_"+roomId).emit("gameState", gameState[roomId].state);
    });

    socket.on("gameEnd", ({ roomId }) => {
      delete gameState[roomId];
      io.to("room_"+roomId).emit("gameClosed");
    });

  });
};

function checkTTT(b) {
  for (const [a,c,d] of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]])
    if (b[a] && b[a]===b[c] && b[a]===b[d]) return b[a];
  return b.every(Boolean) ? "draw" : null;
}
function rpsResult(c1,c2,p1,p2) {
  const beats = { rock:"scissors", scissors:"paper", paper:"rock" };
  if (c1===c2) return { winner:"draw", c1, c2 };
  return { winner: beats[c1]===c2 ? p1 : p2, c1, c2 };
}
