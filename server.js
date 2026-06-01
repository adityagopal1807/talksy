require("dotenv").config();
const express  = require("express");
const http     = require("http");
const socketio = require("socket.io");
const session  = require("express-session");

const app    = express();
const server = http.createServer(app);
const io     = socketio(server);

require("./sockets/socket")(io);

app.set("view engine", "ejs");
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));
app.use(session({
  secret: process.env.SESSION_SECRET || "talksy_secret",
  resave: false,
  saveUninitialized: true
}));

app.use("/", require("./routes/authRoutes"));
app.use("/", require("./routes/chatRoutes"));
app.use("/upload", require("./routes/uploadRoutes"));

app.get("/", (req, res) => res.redirect("/login"));
app.post("/logout", (req, res) => {
  req.session.destroy(() => res.sendStatus(200));
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Talksy running → http://localhost:${PORT}`));
