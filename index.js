const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { MongoClient, ServerApiVersion } = require("mongodb");
dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const uri = `mongodb://${process.env.DB_USER}:${process.env.DB_PASS}@ac-8majy7x-shard-00-00.z95nrcs.mongodb.net:27017,ac-8majy7x-shard-00-01.z95nrcs.mongodb.net:27017,ac-8majy7x-shard-00-02.z95nrcs.mongodb.net:27017/?ssl=true&replicaSet=atlas-xt6l7r-shard-0&authSource=admin&retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    const db = client.db("courtNestDB");
    const usersCollection = db.collection("users");

    // User GET Api
    app.get("/users/:email/role", async (req, res) => {
      const email = req.params.email;

      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      try {
        const user = await usersCollection.findOne({ email });

        if (!user) {
          return res
            .status(404)
            .json({ message: "User not found", role: null });
        }

        return res.status(200).json({ role: user.role || "user" });
      } catch (error) {
        console.error("GET /users/:email/role error:", error);
        res.status(500).json({ message: "Server error" });
      }
    });

    // User POST Api
    app.post("/users", async (req, res) => {
      const { name, email, photoURL } = req.body;

      if (!name || !email) {
        return res
          .status(400)
          .json({ message: "Name and email are required." });
      }

      try {
        const now = new Date();
        const existingUser = await usersCollection.findOne({ email });

        if (existingUser) {
          const updateData = { last_log_in: now };
          if (photoURL && photoURL !== existingUser.photoURL) {
            updateData.photoURL = photoURL;
          }

          await usersCollection.updateOne({ email }, { $set: updateData });

          return res.status(200).json({
            message: "Login time and photo updated if changed",
            userExists: true,
          });
        } else {
          const newUser = {
            name,
            email,
            photoURL: photoURL || "",
            role: "user",
            register_at: now,
            last_log_in: now,
          };
          await usersCollection.insertOne(newUser);
          return res
            .status(201)
            .json({ message: "User registered", userExists: false });
        }
      } catch (error) {
        console.error("POST /users error:", error);
        res.status(500).json({ message: "Server error" });
      }
    });

    await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
  }
}
run().catch(console.dir);
// Sample route
app.get("/", (req, res) => {
  res.send("CourtNest Sports club Server is running");
});

// Start the server
app.listen(port, () => {
  console.log(`CourtNest Sports club Server is running ${port}`);
});
