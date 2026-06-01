const express = require("express");
const router = express.Router();
const chat = require("../controllers/chatController");
const db = require("../config/db");

// 🔐 Middleware
function isAuth(req, res, next) {
  if (!req.session.user) return res.redirect("/");
  next();
}

// CHAT (old one-to-one)
router.get("/chat", isAuth, chat.chatPage);

// HOME PAGE
router.get("/home", isAuth, (req, res) => {
  res.render("home", { user: req.session.user });
});

// CREATE ROOM
router.post("/create-room", isAuth, (req, res) => {
  const user = req.session.user;

  const code = Math.random().toString(36).substring(2, 8);

  db.query(
    "INSERT INTO rooms (room_code, created_by) VALUES (?,?)",
    [code, user.id],
    (err, result) => {

      if (err) {
        console.log(err);
        return res.send("Error creating room");
      }

      const roomId = result.insertId;

      db.query(
        "INSERT INTO room_members (room_id, user_id) VALUES (?,?)",
        [roomId, user.id]
      );

      res.json({ code });
    }
  );
});

// JOIN ROOM PAGE
router.get("/room/:code", isAuth, (req, res) => {
  const code = req.params.code;
  const user = req.session.user;

  db.query(
    "SELECT * FROM rooms WHERE room_code=?",
    [code],
    (err, result) => {

      if (!result.length) return res.send("Room not found");

      const room = result[0];

      // add user to room
      db.query(
        "INSERT IGNORE INTO room_members (room_id, user_id) VALUES (?,?)",
        [room.id, user.id]
      );

      res.render("room", { user, room });
    }
  );
});

module.exports = router;