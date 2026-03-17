// backend/server.js
// Node + Express backend with MongoDB (Mongoose) and bcryptjs for hashing

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");

const app = express();
app.use(cors());
app.use(express.json());

// ----- MongoDB Connection -----
// Make sure your local MongoDB is running on default port 27017.
const MONGO_URI = "mongodb://127.0.0.1:27017/studentAuthDB";

mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log("✅ MongoDB connected"))
.catch(err => {
  console.error("MongoDB connection error:", err.message);
  process.exit(1);
});

// ----- Schema -----
const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName:  { type: String, required: true },
  email:     { type: String, required: true, unique: true },
  phone:     { type: String },
  address:   { type: String },
  cnic:      { type: String },
  message:   { type: String },
  course:    { type: String },
  education: { type: String },
  password:  { type: String, required: true } // hashed password
}, { timestamps: true });

const User = mongoose.model("User", userSchema);

// ----- Routes -----

// Register (Create)
app.post("/register", async (req, res) => {
  try {
    const {
      firstName, lastName, email, phone, address,
      cnic, message, course, education, password
    } = req.body;

    // Basic validation
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    // Check existing
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: "Email already registered." });

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    const user = new User({
      firstName, lastName, email, phone, address,
      cnic, message, course, education, password: hashed
    });

    await user.save();
    res.json({ message: "✅ Registered Successfully!" });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ message: "Server error on register." });
  }
});

// Login (Authenticate)
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Email and password required." });

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "User not found." });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials." });

    // For demo we return success and basic user info (no token)
    res.json({ message: "✅ Login Successful!", user: { id: user._id, firstName: user.firstName, email: user.email } });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error on login." });
  }
});

// Read all users (for CRUD table)
app.get("/users", async (_req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: "Server error getting users." });
  }
});

// Read single
app.get("/users/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found." });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Error fetching user." });
  }
});

// Update (if password provided, re-hash)
app.put("/users/:id", async (req, res) => {
  try {
    const updateData = { ...req.body };
    if (updateData.password) {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(updateData.password, salt);
    }
    const updated = await User.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!updated) return res.status(404).json({ message: "User not found." });
    res.json({ message: "✅ User updated.", user: updated });
  } catch (err) {
    res.status(500).json({ message: "Error updating user." });
  }
});

// Delete
app.delete("/users/:id", async (req, res) => {
  try {
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "User not found." });
    res.json({ message: "✅ User deleted." });
  } catch (err) {
    res.status(500).json({ message: "Error deleting user." });
  }
});

// Simple health
app.get("/", (_req, res) => res.send("Student CRUD API is up."));

const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Backend listening on http://localhost:${PORT}`));