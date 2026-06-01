const db = require("../config/db");

exports.chatPage = (req, res) => {
  const user = req.session.user;

  db.query("SELECT * FROM users WHERE id != ?", [user.id], (err, users) => {
    res.render("chat", { user, users });
  });
};