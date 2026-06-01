const db = require("../config/db");
const bcrypt = require("bcrypt");

/* ================= REGISTER ================= */
exports.register = async (req, res) => {
  const { name, email, password } = req.body;

  const hash = await bcrypt.hash(password, 10);

  db.query(
    "INSERT INTO users (name,email,password) VALUES (?,?,?)",
    [name, email, hash],
    (err) => {
      if (err) return res.send("Error registering user");
      res.redirect("/login");
    }
  );
};

/* ================= LOGIN (PRO VERSION) ================= */
exports.login = (req, res) => {
  const { email, password } = req.body;

  db.query("SELECT * FROM users WHERE email=?", [email], async (err, result) => {
    if (err) return res.json({ success: false, message: "Server error" });

    if (!result.length) {
      return res.json({ success: false, message: "Account not found" });
    }

    const user = result[0];
    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.json({ success: false, message: "Incorrect password" });
    }

    req.session.user = user;
    res.json({ success: true });
  });
};

/* ================= RESET PASSWORD ================= */
exports.resetPassword = async (req, res) => {
  const { email, newPassword } = req.body;

  try {
    const hash = await bcrypt.hash(newPassword, 10);

    db.query(
      "UPDATE users SET password=? WHERE email=?",
      [hash, email],
      (err, result) => {
        if (err) return res.send("Error resetting password");

        if (result.affectedRows === 0) {
          return res.send("Email not found");
        }

        res.redirect("/login");
      }
    );
  } catch (err) {
    res.send("Server error");
  }
};