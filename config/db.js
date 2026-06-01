const mysql = require("mysql2");

const db = mysql.createConnection({
  host: "localhost",
  user: "chatuser",
  password: "1234",
  database: "talksy_db1"
});

db.connect(err => {
  if (err) throw err;
  console.log("MySQL Connected...");
});

module.exports = db;