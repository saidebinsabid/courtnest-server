const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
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
    const courtsCollection = db.collection("courts");
    const bookingsCollection = db.collection("bookings");

    const verifyFBToken = async (req, res, next) => {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).send({ message: "unauthorized access" });
      }
      const token = authHeader.split(" ")[1];
      if (!token) {
        return res.status(401).send({ message: "unauthorized access" });
      }

      // verify the token
      try {
        const decoded = await admin.auth().verifyIdToken(token);
        req.decoded = decoded;
        next();
      } catch (error) {
        return res.status(403).send({ message: "forbidden access" });
      }
    };

    // GET user Info
app.get("/users/:email", async (req, res) => {
  const email = req.params.email;
  const user = await usersCollection.findOne({ email });
  res.send(user);
});

//GET admin Info
app.get("/admin-stats", async (req, res) => {
  try {
    const adminEmail = req.query?.email;

    // 1. Get admin info
    const admin = await usersCollection.findOne({ email: adminEmail });

    // 2. Count total users
    const totalUsers = await usersCollection.countDocuments();

    // 3. Count total members (assuming role is "member")
    const totalMembers = await usersCollection.countDocuments({ role: "member" });

    // 4. Count total courts
    const totalCourts = await courtsCollection.countDocuments();

    res.status(200).json({
      name: admin?.name,
      email: admin?.email,
      photoURL: admin?.photoURL,
      "registerd_at": { "$date": { "$numberLong": "1752085618436" } },
      totalUsers,
      totalMembers,
      totalCourts,
    });
  } catch (error) {
    console.error("GET /admin-stats error:", error);
    res.status(500).json({ message: "Server error" });
  }
});



    app.get("/courts/details", async (req, res) => {
      try {
        // Only fetch courts where status is 'Available'
        const courts = await courtsCollection
          .find({ status: "Available" })
          .toArray();

        res.status(200).json(courts);
      } catch (error) {
        console.error("GET /courts/details error:", error);
        res.status(500).json({ message: "Server error" });
      }
    });

    // GET /courts?category=some_category
    app.get("/courts", async (req, res) => {
      try {
        const category = req.query.category;

        // If category is "all" or not provided, return all courts
        let query = {};
        if (category && category !== "all") {
          // Note: You send categories like "tennis" => match with type case-insensitive
          query = { type: { $regex: new RegExp(`^${category}$`, "i") } };
        }

        const courts = await courtsCollection.find(query).toArray();
        res.status(200).json(courts);
      } catch (error) {
        console.error("GET /courts error:", error);
        res.status(500).json({ message: "Server error" });
      }
    });

    // POST /courts
    app.post("/courts", async (req, res) => {
      try {
        const {
          image,
          name,
          description,
          type,
          courtId,
          surface,
          environment,
          capacity,
          slotDuration,
          slots,
          closedDays,
          status,
          amenities,
          price,
        } = req.body;

        if (
          !image ||
          !name ||
          !description ||
          !type ||
          !courtId ||
          !surface ||
          !environment ||
          !capacity ||
          !slotDuration ||
          !slots ||
          !status ||
          !price
        ) {
          return res
            .status(400)
            .json({ message: "All required fields must be provided" });
        }

        if (!Array.isArray(slots) || slots.length === 0) {
          return res
            .status(400)
            .json({ message: "Slots must be a non-empty array" });
        }

        const newCourt = {
          image,
          name,
          description,
          type,
          courtId,
          surface,
          environment,
          capacity: parseInt(capacity),
          slotDuration,
          slots,
          closedDays: Array.isArray(closedDays) ? closedDays : [],
          status,
          amenities: Array.isArray(amenities) ? amenities : [],
          price: parseFloat(price),
          created_at: new Date(),
        };

        const result = await courtsCollection.insertOne(newCourt);
        res.status(201).json({
          message: "Court added successfully",
          courtId: result.insertedId,
        });
      } catch (error) {
        console.error("POST /courts error:", error);
        res.status(500).json({ message: "Server error" });
      }
    });

    //  PATCH /courts
    app.patch("/courts/:id", async (req, res) => {
      const courtId = req.params.id;
      const {
        image,
        name,
        description,
        type,
        surface,
        environment,
        capacity,
        slotDuration,
        slots,
        closedDays,
        amenities,
        status,
        price,
      } = req.body;

      try {
        const updateFields = {};

        if (image) updateFields.image = image;
        if (name) updateFields.name = name;
        if (description) updateFields.description = description;
        if (type) updateFields.type = type;
        if (surface) updateFields.surface = surface;
        if (environment) updateFields.environment = environment;
        if (capacity !== undefined) updateFields.capacity = parseInt(capacity);
        if (slotDuration) updateFields.slotDuration = slotDuration;
        if (slots) updateFields.slots = Array.isArray(slots) ? slots : [];
        if (closedDays)
          updateFields.closedDays = Array.isArray(closedDays) ? closedDays : [];
        if (amenities)
          updateFields.amenities = Array.isArray(amenities) ? amenities : [];
        if (status) updateFields.status = status;
        if (price !== undefined) updateFields.price = parseFloat(price);

        const result = await courtsCollection.updateOne(
          { _id: new ObjectId(courtId) },
          { $set: updateFields }
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({ message: "Court not found" });
        }

        res.status(200).json({ message: "Court updated successfully" });
      } catch (error) {
        console.error("PATCH /courts/:id error:", error);
        res.status(500).json({ message: "Server error" });
      }
    });

    app.delete("/courts/:id", async (req, res) => {
      const courtId = req.params.id;

      try {
        const result = await courtsCollection.deleteOne({
          _id: new ObjectId(courtId),
        });

        if (result.deletedCount === 0) {
          return res.status(404).json({ message: "Court not found" });
        }

        res.status(200).json({
          message: "Court deleted successfully",
          deletedCount: result.deletedCount,
        });
      } catch (error) {
        console.error("DELETE /courts/:id error:", error);
        res.status(500).json({ message: "Server error" });
      }
    });

    // GET bookings by email (if email query is provided)
app.get('/bookings', async (req, res) => {
  const email = req.query.email;
  let filter = {};
  if (email) {
    filter = { userEmail: email };
  }

  try {
    const bookings = await bookingsCollection.find(filter).toArray();
    res.status(200).json(bookings);
  } catch (error) {
    console.error("Error fetching bookings:", error);
    res.status(500).json({ message: "Server error" });
  }
});


// GET single approved booking
app.get("/bookings/approved", async (req, res) => {
  try {
    const approvedBookings = await bookingsCollection
      .find({ status: "approved" })
      .toArray();

    res.status(200).json(approvedBookings);
  } catch (error) {
    console.error("GET all approved bookings error:", error);
    res.status(500).json({ message: "Server error" });
  }
});


// GET approved booking by ID for payment
app.get("/bookings/approved/:id", async (req, res) => {
  const { id } = req.params;
  const booking = await bookingsCollection.findOne({ _id: new ObjectId(id), status: "approved" });
  res.send(booking);
});


// DELETE specific booking
app.delete("/bookings/:id", async (req, res) => {
  const bookingId = req.params.id;
  try {
    const result = await bookingsCollection.deleteOne({
      _id: new ObjectId(bookingId),
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "Booking not found." });
    }

    res.status(200).json({ message: "Booking deleted successfully." });
  } catch (error) {
    console.error("Error deleting booking:", error);
    res.status(500).json({ message: "Server error" });
  }
});


    // GET /bookings
app.get('/bookings', async (req, res) => {
  try {
    const bookings = await bookingsCollection.find().sort({ created_at: -1 }).toArray();
    res.status(200).json(bookings);
  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

    // Booking post api
    app.post("/bookings", async (req, res) => {
  try {
    const {
      courtId,
      courtName,
      userEmail,
      userName,
      courtType,
      date,
      slots,
      totalPrice,
    } = req.body;

    // Check required fields
    if (
      !courtId ||
      !courtName ||
      !userEmail ||
      !userName ||
      !courtType ||
      !date ||
      !Array.isArray(slots) ||
      slots.length === 0 ||
      !totalPrice
    ) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    const newBooking = {
      courtId: new ObjectId(courtId),
      courtName,
      userEmail,
      userName,
      courtType,
      date,
      slots,
      totalPrice: parseFloat(totalPrice),
      status: "pending", // initial status before admin approval
      created_at: new Date(),
    };

    const result = await bookingsCollection.insertOne(newBooking);

    res.status(201).json({
      message: "Booking request submitted.",
      bookingId: result.insertedId,
    });
  } catch (error) {
    console.error("POST /bookings error:", error);
    res.status(500).json({ message: "Server error" });
  }
});


//PATCH upadte booking status
app.patch("/bookings/approve/:id", async (req, res) => {
  const bookingId = req.params.id;
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: "User email is required." });
  }

  try {
    // Update booking status
    const bookingUpdate = await bookingsCollection.updateOne(
      { _id: new ObjectId(bookingId) },
      { $set: { status: "approved" } }
    );

    // Update user role to "member" and set member_since
    const userUpdate = await usersCollection.updateOne(
      { email },
      {
        $set: {
          role: "member",
          member_since: new Date().toISOString() // ✅ Universal date
        },
      }
    );

    res.status(200).json({
      message: "Booking approved and user promoted to member.",
      bookingUpdate,
      userUpdate,
    });
  } catch (error) {
    console.error("Error approving booking:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// PATCH: Reject booking request
app.patch("/bookings/reject/:id", async (req, res) => {
  const bookingId = req.params.id;

  try {
    const result = await bookingsCollection.updateOne(
      { _id: new ObjectId(bookingId) },
      { $set: { status: "rejected" } }
    );

    if (result.modifiedCount === 0) {
      return res.status(404).json({ message: "Booking not found or already rejected." });
    }

    res.status(200).json({ message: "Booking status updated to rejected." });
  } catch (error) {
    console.error("Error rejecting booking:", error);
    res.status(500).json({ message: "Server error" });
  }
});


// Get all users
app.get("/users", async (req, res) => {
  const role = req.query.role;
  const query = role ? { role } : {};
  const users = await usersCollection.find(query).toArray();
  res.json(users);
});

// Delete a user
app.delete("/users/:id", async (req, res) => {
  const id = req.params.id;
  const result = await usersCollection.deleteOne({ _id: new ObjectId(id) });
  res.json(result);
});







    // User GET Api
    app.get("/users/:email/role", async (req, res) => {
      const email = req.params.email;
      // console.log(email);

      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      try {
        const user = await usersCollection.findOne({ email });
        // console.log(user);

        if (!user) {
          return res
            .status(404)
            .json({ message: "User not found", role: null });
        }

        const role =
          user.role === "admin" || user.role === "member" ? user.role : "user";
        return res.status(200).json({ role });
      } catch (error) {
        console.error("GET /users/:email/role error:", error);
        res.status(500).json({ message: "Server error" });
      }
    });

    // User POST Api
    app.post("/users", async (req, res) => {
      const { name, email, photoURL } = req.body;

      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      try {
        const existingUser = await usersCollection.findOne({ email });

        if (existingUser) {
          // Only update last login time
          await usersCollection.updateOne(
            { email },
            { $set: { last_log_in: new Date() } }
          );
        } else {
          // Insert new user
          await usersCollection.insertOne({
            name: name || "No Name",
            email,
            photoURL: photoURL || "",
            role: "user",
            registerd_at: new Date(),
            last_log_in: new Date(),
          });
        }

        res.status(200).json({ message: "User saved or updated" });
      } catch (error) {
        console.error("User save error:", error);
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
