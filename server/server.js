if (!process.env.VERCEL) {
  const dns = require("dns");
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();

app.use(cors());
app.use(express.json());

let connectPromise = null;
function connectDB() {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!connectPromise) {
    connectPromise = mongoose
      .connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 })
      .then(() => console.log("MongoDB connected"))
      .catch((err) => {
        connectPromise = null;
        console.log("MongoDB error:", err.message);
        throw err;
      });
  }
  return connectPromise;
}
connectDB().catch(() => {});

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ message: "Database connection failed" });
  }
});

if (!process.env.JWT_SECRET) {
  console.log("WARNING: JWT_SECRET is missing in .env");
}

// ---------- Models ----------
const jobSchema = new mongoose.Schema({
  title: String,
  company: String,
  date: String,
  link: String,
  notes: String,
  followUp: String,
  status: { type: String, default: "applied" },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
});

const Job = mongoose.model("Job", jobSchema);

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: { type: String, required: true },
});

const User = mongoose.model("User", userSchema);

function makeToken(user) {
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

// ---------- Login check (middleware) ----------
function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Not logged in" });
  }

  try {
    const data = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = data.id;
    next();
  } catch (err) {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}

// ---------- Auth routes ----------
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email and password are required" });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed });

    res.json({
      token: makeToken(user),
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.log("Register error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(400).json({ message: "Wrong email or password" });
    }

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      return res.status(400).json({ message: "Wrong email or password" });
    }

    res.json({
      token: makeToken(user),
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.log("Login error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------- Job routes (sirf login ke baad) ----------
app.get("/", (req, res) => {
  res.send("JobTrack API is running");
});

app.get("/api/jobs", auth, async (req, res) => {
  try {
    const jobs = await Job.find({ user: req.userId }).sort({ _id: -1 });
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/jobs", auth, async (req, res) => {
  try {
    const job = await Job.create({ ...req.body, user: req.userId });
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

app.put("/api/jobs/:id", auth, async (req, res) => {
  try {
    const { user, _id, ...updates } = req.body;
    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      updates,
      { new: true }
    );
    if (!job) return res.status(404).json({ message: "Job not found" });
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

app.delete("/api/jobs/:id", auth, async (req, res) => {
  try {
    await Job.findOneAndDelete({ _id: req.params.id, user: req.userId });
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log("Server running on port " + PORT);
  });
}

module.exports = app;