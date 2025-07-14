const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
dotenv.config();
const admin = require("firebase-admin");

const jwt = require("jsonwebtoken");
const secret = process.env.JWT_SECRET;
const expiresIn = "7d";
const cookieParser = require("cookie-parser");

// const crypto = require('crypto');
// const secret = crypto.randomBytes(65).toString('hex');
// console.log('Your 65-byte secret:', secret);

const stripe = require("stripe")(process.env.PAYMENT_GATEWAY_KEY);

const app = express();
const port = process.env.PORT || 3000;

app.use(
  cors({
    origin: "https://courtnest.netlify.app/",
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

const serviceAccount = require("./courtnest-client-firebase-adminsdk-fbsvc-486992b5eb.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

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
    const couponsCollection = db.collection("coupons");
    const announcementCollection = db.collection("newAnnouncement");

    //   const authHeader = req.headers.authorization;
    //   if (!authHeader) {
    //     console.log("No Authorization header");
    //     return res.status(401).send({ message: "unauthorized access" });
    //   }

    //   const token = authHeader.split(" ")[1];
    //   if (!token) {
    //     console.log("No token found in header");
    //     return res.status(401).send({ message: "unauthorized access" });
    //   }

    //   try {
    //     const decoded = await admin.auth().verifyIdToken(token);
    //     console.log("Token decoded:", decoded);
    //     if (!decoded.email) {
    //       const firebaseUser = await admin.auth().getUser(decoded.uid);
    //       req.decoded = { email: firebaseUser.email, uid: decoded.uid };
    //     } else {
    //       req.decoded = decoded;
    //     }
    //     next();
    //   } catch (error) {
    //     console.error("Token verification failed:", error.message);
    //     return res.status(403).send({ message: "forbidden access" });
    //   }
    // };

    // const verifyFBToken = async (req, res, next) => {
    //   const authHeader = req.headers.authorization;
    //   if (!authHeader) {
    //     return res.status(401).send({ message: "unauthorized access" });
    //   }
    //   const token = authHeader.split(" ")[1];
    //   if (!token) {
    //     return res.status(401).send({ message: "unauthorized access" });
    //   }

    //   // verify the token
    //   try {
    //     const decoded = await admin.auth().verifyIdToken(token);
    //     req.decoded = decoded;
    //     next();
    //   } catch (error) {
    //     return res.status(403).send({ message: "forbidden access" });
    //   }
    // };

    const verifyJWT = (req, res, next) => {
      const token = req.cookies?.accessToken;
      if (!token) {
        return res.status(401).send({ message: "unauthorized access" });
      }

      jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) {
          return res.status(403).send({ message: "forbidden access" });
        }
        req.decoded = decoded;
        next();
      });
    };

    const verifyAdmin = async (req, res, next) => {
      const email = req.decoded.email;
      // console.log("Decoded email:", email);
      const query = { email };
      const user = await usersCollection.findOne(query);
      if (!user || user.role !== "admin") {
        return res.status(403).send({ message: "forbidden access" });
      }
      next();
    };
    const verifyMember = async (req, res, next) => {
      const email = req.decoded.email;
      const query = { email };
      const user = await usersCollection.findOne(query);
      if (!user || user.role !== "member") {
        return res.status(403).send({ message: "forbidden access" });
      }
      next();
    };
    const verifyUserOrMember = async (req, res, next) => {
      const email = req.decoded.email;
      const query = { email };
      const user = await usersCollection.findOne(query);
      if (!user || (user.role !== "user" && user.role !== "member")) {
        return res.status(403).send({ message: "forbidden access" });
      }
      next();
    };
    const verifyAdminOrMember = async (req, res, next) => {
      const email = req.decoded.email;
      const query = { email };
      const user = await usersCollection.findOne(query);
      if (!user || (user.role !== "admin" && user.role !== "member")) {
        return res.status(403).send({ message: "forbidden access" });
      }
      next();
    };

    app.get("/logout", (req, res) => {
  res
    .clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "Lax", // or "None" if using cross-origin cookies
    })
    .json({ message: "Logged out successfully" });
});

    // Endpoint to issue JWT after Firebase login
    app.post("/jwt", async (req, res) => {
      const { email } = req.body;
      const user = await usersCollection.findOne({ email });
      if (!user) {
        return res.status(401).send({ message: "User not found" });
      }

      const token = jwt.sign({ email }, secret, { expiresIn });

      res
        .cookie("accessToken", token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
        })
        .send({ success: true });
    });

    // GET user Info(common all)
    app.get("/users/:email", verifyJWT, async (req, res) => {
      const email = req.params.email;
      const user = await usersCollection.findOne({ email });
      res.send(user);
    });

    //GET admin Info for profile(admin)
    app.get("/admin-stats", verifyJWT, verifyAdmin, async (req, res) => {
      try {
        const adminEmail = req.query?.email;
        const admin = await usersCollection.findOne({ email: adminEmail });
        const totalUsers = await usersCollection.countDocuments();
        const totalMembers = await usersCollection.countDocuments({
          role: "member",
        });
        const totalCourts = await courtsCollection.countDocuments();

        res.status(200).json({
          name: admin?.name,
          email: admin?.email,
          photoURL: admin?.photoURL,
          registerd_at: { $date: { $numberLong: "1752085618436" } },
          totalUsers,
          totalMembers,
          totalCourts,
        });
      } catch (error) {
        console.error("GET /admin-stats error:", error);
        res.status(500).json({ message: "Server error" });
      }
    });

    //GET All court details(common)
    app.get("/courts/details", async (req, res) => {
      try {
        const courts = await courtsCollection
          .find({ status: "Available" })
          .toArray();

        res.status(200).json(courts);
      } catch (error) {
        console.error("GET /courts/details error:", error);
        res.status(500).json({ message: "Server error" });
      }
    });



// GET announcements with optional filtering by category and startDate(common)
app.get("/recent-event-announcements", async (req, res) => {
  try {
    const { category, startDate } = req.query;

    const query = {};

    if (category) {
      query.category = category;
    }

    if (startDate) {
      query.startDate = { $gte: startDate };
    }

    const events = await announcementCollection
      .find(query)
      .sort({ startDate: 1 }) // Ascending: soonest first
      .limit(10)
      .toArray();

    res.status(200).json(events);
  } catch (error) {
    console.error("Error fetching announcements:", error);
    res.status(500).json({ message: "Server error" });
  }
});


    //GET All coupon details(common)
app.get("/active-coupon", async (req, res) => {
  try {
    const today = new Date();
    let coupons = await couponsCollection.find({ status: "active" }).toArray();
    coupons = coupons.map(coupon => {
      return {
        ...coupon,
        startDate:
          typeof coupon.startDate === "string"
            ? new Date(coupon.startDate)
            : coupon.startDate,
        endDate:
          typeof coupon.endDate === "string"
            ? new Date(coupon.endDate)
            : coupon.endDate,
      };
    });
    coupons = coupons.filter(coupon => coupon.endDate >= today);
    coupons.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    res.json(coupons);
  } catch (err) {
    console.error("Error fetching active coupons:", err.message);
    res.status(500).json({ error: "Server Error" });
  }
});

//GET All Announcement(common)
app.get('/public-announcements', async (req, res) => {
  try {
    const category = req.query.category;
    const filter = {};

    if (category && category !== "All") {
      filter.category = category;
    }

    const announcements = await db
      .collection("newAnnouncement")
      .find(filter)
      .sort({ created_at: -1 })
      .toArray();

    const count = announcements.length;

    res.status(200).json({
      count,
      data: announcements,
    });
  } catch (error) {
    console.error("Error fetching announcements:", error);
    res.status(500).json({ message: "Server error" });
  }
});



    // GET courts category(admin)
    app.get("/courts", verifyJWT, verifyAdmin, async (req, res) => {
      try {
        const category = req.query.category;
        let query = {};
        if (category && category !== "all") {
          query = { type: { $regex: new RegExp(`^${category}$`, "i") } };
        }
        const courts = await courtsCollection.find(query).toArray();
        res.status(200).json(courts);
      } catch (error) {
        console.error("GET /courts error:", error);
        res.status(500).json({ message: "Server error" });
      }
    });

    // POST add a new court(admin)
    app.post("/courts", verifyJWT, verifyAdmin, async (req, res) => {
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

    //  PATCH update a courts(admin)
    app.patch("/courts/:id", verifyJWT, verifyAdmin, async (req, res) => {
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

    // DELETE a court(admin)
    app.delete("/courts/:id", verifyJWT, verifyAdmin, async (req, res) => {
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

    // GET bookings by email (if email query is provided)(user/member)
    app.get("/bookings", verifyJWT, async (req, res) => {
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

    // GET single approved booking(admin)
    app.get("/bookings/approved", verifyJWT, verifyAdmin, async (req, res) => {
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

    // GET All confirmed bookings(Admin)
    app.get("/bookings/confirmed", verifyJWT, verifyAdmin, async (req, res) => {
      try {
        const confirmed = await bookingsCollection
          .find({ status: "confirmed" })
          .toArray();
        res.status(200).json(confirmed);
      } catch (error) {
        console.error("GET /bookings/confirmed error:", error);
        res.status(500).json({ message: "Server error" });
      }
    });

    // GET All his/her confirmed bookings(Member)
    app.get(
      "/bookings/member-confirmed",
      verifyJWT,
      verifyMember,
      async (req, res) => {
        const email = req.query.email;

        if (!email) {
          return res.status(400).json({ message: "User email is required" });
        }

        try {
          const confirmedBookings = await bookingsCollection
            .find({ status: "confirmed", userEmail: email })
            .sort({ created_at: -1 })
            .toArray();

          res.status(200).json(confirmedBookings);
        } catch (error) {
          console.error("GET /bookings/confirmed error:", error);
          res.status(500).json({ message: "Server error" });
        }
      }
    );

    // GET approved booking by ID for payment(member)
    app.get(
      "/bookings/approved/:id",
      verifyJWT,
      verifyMember,
      async (req, res) => {
        const { id } = req.params;
        const booking = await bookingsCollection.findOne({
          _id: new ObjectId(id),
          status: "approved",
        });
        res.send(booking);
      }
    );

    // POST coupon to get discount (member)
    app.post("/apply-coupon", verifyJWT, verifyMember, async (req, res) => {
      try {
        const { code, bookingAmount } = req.body;

        if (!code || !bookingAmount) {
          return res
            .status(400)
            .json({ valid: false, message: "Invalid input." });
        }

        const coupon = await couponsCollection.findOne({
          code: code.toUpperCase(),
          status: "active",
        });
        if (!coupon) {
          return res.json({
            valid: false,
            message: "Coupon not found or inactive.",
          });
        }

        const now = new Date();
        if (
          now < new Date(coupon.startDate) ||
          now > new Date(coupon.endDate)
        ) {
          return res.json({
            valid: false,
            message: "Coupon expired or not started yet.",
          });
        }

        if (bookingAmount < coupon.minAmount) {
          return res.json({
            valid: false,
            message: `Booking amount must be at least $${coupon.minAmount} to use this coupon.`,
            minAmount: coupon.minAmount,
          });
        }

        const discountAmount = parseFloat(coupon.value);

        res.json({
          valid: true,
          discountAmount,
          minAmount: coupon.minAmount,
          message: "Coupon valid.",
        });
      } catch (err) {
        console.error("Apply coupon error:", err);
        res
          .status(500)
          .json({ valid: false, message: "Internal Server Error." });
      }
    });

    // GET  bookings/payments vai email (member)
    app.get("/bookings/payments", verifyJWT, verifyMember, async (req, res) => {
      const email = req.query.email;

      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      try {
        const payments = await bookingsCollection
          .find({ paid: true, userEmail: email })
          .sort({ paidAt: -1 })
          .toArray();

        res.status(200).json(payments);
      } catch (error) {
        res.status(500).json({ message: "Server error" });
      }
    });

    // DELETE specific booking(user/member)
    app.delete(
      "/bookings/:id",
      verifyJWT,
      verifyUserOrMember,
      async (req, res) => {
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
      }
    );

    // GET bookings court approved(membeer)
    app.get(
      "/bookings/member-approved",
      verifyJWT,
      verifyMember,
      async (req, res) => {
        const email = req.query.email;

        if (!email) {
          return res.status(400).json({ message: "Email is required" });
        }
        try {
          const approvedBookings = await bookingsCollection
            .find({ status: "approved", userEmail: email })
            .sort({ created_at: -1 })
            .toArray();
          res.status(200).json(approvedBookings);
        } catch (error) {
          console.error("GET /bookings/approved error:", error);
          res.status(500).json({ message: "Server error" });
        }
      }
    );

    // GET bookings(user/member)
    app.get("/bookings", verifyJWT, verifyUserOrMember,  async (req, res) => {
      try {
        const bookings = await bookingsCollection
          .find()
          .sort({ created_at: -1 })
          .toArray();
        res.status(200).json(bookings);
      } catch (error) {
        console.error("Error fetching bookings:", error);
        res.status(500).json({ message: "Server error" });
      }
    });
    // GET bookings(admin)
    app.get("/bookings-request", verifyJWT, verifyAdmin,  async (req, res) => {
      try {
        const bookings = await bookingsCollection
          .find()
          .sort({ created_at: -1 })
          .toArray();
        res.status(200).json(bookings);
      } catch (error) {
        console.error("Error fetching bookings:", error);
        res.status(500).json({ message: "Server error" });
      }
    });

    // Post Booking request(user/member)
    app.post("/bookings", verifyJWT, verifyUserOrMember, async (req, res) => {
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
          status: "pending",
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

    //Approved booking(admin)
    app.patch(
      "/bookings/approve/:id",
      verifyJWT,
      verifyAdmin,
      async (req, res) => {
        const bookingId = req.params.id;
        const { email } = req.body;

        if (!email) {
          return res.status(400).json({ message: "User email is required." });
        }

        try {
          const bookingUpdate = await bookingsCollection.updateOne(
            { _id: new ObjectId(bookingId) },
            { $set: { status: "approved" } }
          );
          const userUpdate = await usersCollection.updateOne(
            { email },
            {
              $set: {
                role: "member",
                member_since: new Date().toISOString(),
              },
            }
          );

          res.status(200).json({
            message: "Booking approved and user promoted to member.",
            bookingUpdate,
            userUpdate,
          });
        } catch (error) {
          res.status(500).json({ message: "Server error" });
        }
      }
    );

    //Reject booking(admin)
    app.patch(
      "/bookings/reject/:id",
      verifyJWT,
      verifyAdmin,
      async (req, res) => {
        const bookingId = req.params.id;

        try {
          const result = await bookingsCollection.updateOne(
            { _id: new ObjectId(bookingId) },
            { $set: { status: "rejected" } }
          );

          if (result.modifiedCount === 0) {
            return res
              .status(404)
              .json({ message: "Booking not found or already rejected." });
          }

          res
            .status(200)
            .json({ message: "Booking status updated to rejected." });
        } catch (error) {
          console.error("Error rejecting booking:", error);
          res.status(500).json({ message: "Server error" });
        }
      }
    );

    // GET all users / Filter by role(admin)
    app.get("/users", verifyJWT, verifyAdmin, async (req, res) => {
      const role = req.query.role;
      const query = role ? { role } : {};
      const users = await usersCollection.find(query).toArray();
      console.log(users);

      res.json(users);
    });

    // Delete user by ID(admin)
    app.delete("/users/:id", verifyJWT, verifyAdmin, async (req, res) => {
      const id = req.params.id;
      const result = await usersCollection.deleteOne({ _id: new ObjectId(id) });
      res.json(result);
    });

    // GET user by role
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

        const role =
          user.role === "admin" || user.role === "member" ? user.role : "user";
        return res.status(200).json({ role });
      } catch (error) {
        res.status(500).json({ message: "Server error" });
      }
    });

    // Create or Update user
    app.post("/users", async (req, res) => {
      const { name, email, photoURL } = req.body;

      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      try {
        const existingUser = await usersCollection.findOne({ email });

        if (existingUser) {
          await usersCollection.updateOne(
            { email },
            { $set: { last_log_in: new Date() } }
          );
        } else {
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

    // GET all coupon(admin)
    app.get("/coupons", verifyJWT, verifyAdmin, async (req, res) => {
      const coupons = await db
        .collection("coupons")
        .find()
        .sort({ created_at: -1 })
        .toArray();
      res.send(coupons);
    });

    // POST a new coupon(admin)
    app.post("/coupons", verifyJWT, verifyAdmin, async (req, res) => {
      const data = req.body;
      const exists = await db
        .collection("coupons")
        .findOne({ code: data.code });
      if (exists)
        return res.status(409).send({ message: "Coupon code must be unique" });
      const result = await db.collection("coupons").insertOne(data);
      res.send(result);
    });

    // PATCH to upadte a coupon(admin)
    app.patch("/coupons/:id", verifyJWT, verifyAdmin, async (req, res) => {
      const { id } = req.params;
      const updateData = { ...req.body };
      delete updateData._id;

      try {
        if (!ObjectId.isValid(id)) {
          return res.status(400).send({ message: "Invalid coupon ID" });
        }
        if (updateData.startDate)
          updateData.startDate = new Date(updateData.startDate);
        if (updateData.endDate)
          updateData.endDate = new Date(updateData.endDate);

        const result = await db
          .collection("coupons")
          .updateOne({ _id: new ObjectId(id) }, { $set: updateData });

        if (result.matchedCount === 0) {
          return res.status(404).send({ message: "Coupon not found" });
        }

        res.send({ message: "Coupon updated successfully" });
      } catch (error) {
        console.error("Update coupon error:", error);
        res.status(500).send({ message: "Internal Server Error" });
      }
    });

    // DELETE to update a coupon(admin)
    app.delete("/coupons/:id", verifyJWT, verifyAdmin, async (req, res) => {
      const { id } = req.params;
      const result = await db
        .collection("coupons")
        .deleteOne({ _id: new ObjectId(id) });
      res.send(result);
    });

    // GET /announcements?category=Update(user)
    app.get("/upadte-announcements", async (req, res) => {
      try {
        const category = req.query.category;
        const query = category ? { category } : {};
        const announcements = await announcementCollection
          .find(query)
          .sort({ created_at: -1 })
          .toArray();

        res.send(announcements);
      } catch (error) {
        console.error("Error fetching announcements:", error);
        res.status(500).send({ message: "Server Error" });
      }
    });

    // Get all announcements(admin/member)
    app.get("/announcements", verifyJWT, verifyAdminOrMember, async (req, res) => {
      try {
        const announcements = await announcementCollection
          .find()
          .sort({ created_at: -1 })
          .toArray();
        res.status(200).json(announcements);
      } catch (error) {
        console.error("GET /announcements error:", error);
        res.status(500).json({ message: "Failed to fetch announcements." });
      }
    });

    // Create a new announcement(admin)
    app.post("/announcements", verifyJWT, verifyAdmin, async (req, res) => {
      const newAnnouncement = req.body;

      if (
        !newAnnouncement.title ||
        !newAnnouncement.description ||
        !newAnnouncement.category ||
        !newAnnouncement.priority ||
        !newAnnouncement.startDate ||
        !newAnnouncement.endDate ||
        !newAnnouncement.photoUrl ||
        !newAnnouncement.createdBy
      ) {
        return res.status(400).json({ message: "All fields are required." });
      }

      newAnnouncement.created_at = new Date();

      try {
        const result = await announcementCollection.insertOne(newAnnouncement);
        res.status(201).json({
          message: "Announcement added successfully.",
          id: result.insertedId,
        });
      } catch (error) {
        console.error("POST /announcements error:", error);
        res.status(500).json({ message: "Failed to add announcement." });
      }
    });

    // Update announcement by ID(admin)
    app.patch(
      "/announcements/:id",
      verifyJWT,
      verifyAdmin,
      async (req, res) => {
        const { id } = req.params;
        const updatedData = req.body;

        try {
          const result = await announcementCollection.updateOne(
            { _id: new ObjectId(id) },
            { $set: updatedData }
          );

          if (result.modifiedCount === 0) {
            return res
              .status(404)
              .json({ message: "Announcement not found or unchanged." });
          }

          res
            .status(200)
            .json({ message: "Announcement updated successfully." });
        } catch (error) {
          console.error("PATCH /announcements/:id error:", error);
          res.status(500).json({ message: "Failed to update announcement." });
        }
      }
    );

    // Delete announcement by ID(admin)
    app.delete(
      "/announcements/:id",
      verifyJWT,
      verifyAdmin,
      async (req, res) => {
        const { id } = req.params;

        try {
          const result = await announcementCollection.deleteOne({
            _id: new ObjectId(id),
          });

          if (result.deletedCount === 0) {
            return res.status(404).json({ message: "Announcement not found." });
          }

          res
            .status(200)
            .json({ message: "Announcement deleted successfully." });
        } catch (error) {
          console.error("DELETE /announcements/:id error:", error);
          res.status(500).json({ message: "Failed to delete announcement." });
        }
      }
    );

    // After pay Booking collection upadte API(member when pay)(member)
    app.post("/payments", verifyJWT, verifyMember, async (req, res) => {
      const { bookingId, email, amount, transactionId, method } = req.body;

      if (!bookingId || !email || !transactionId || !amount || !method) {
        return res.status(400).json({ message: "Missing payment details." });
      }

      try {
        const filter = { _id: new ObjectId(bookingId), status: "approved" };

        const update = {
          $set: {
            status: "confirmed",
            paid: true,
            transactionId,
            paymentMethod: method,
            paidAt: new Date(),
            payerEmail: email,
            paymentAmount: amount,
          },
        };

        const result = await bookingsCollection.updateOne(filter, update);

        if (result.modifiedCount === 0) {
          return res
            .status(404)
            .json({ message: "Booking not found or not approved." });
        }

        res.status(200).json({
          message: "Payment recorded and booking confirmed.",
          updated: result.modifiedCount,
        });
      } catch (error) {
        console.error("Error updating booking after payment:", error);
        res
          .status(500)
          .json({ message: "Server error during payment recording." });
      }
    });

    // create Stripe Payment Intent (member)
    app.post(
      "/create-payment-intent",
      verifyJWT,
      verifyMember,
      async (req, res) => {
        const { amount, bookingId } = req.body;

        if (!amount || !bookingId) {
          return res
            .status(400)
            .json({ message: "Amount and bookingId are required." });
        }

        try {
          const paymentIntent = await stripe.paymentIntents.create({
            amount,
            currency: "usd",
            payment_method_types: ["card"],
            metadata: {
              bookingId,
            },
          });

          res.send({ clientSecret: paymentIntent.client_secret });
        } catch (error) {
          console.error("Stripe create-payment-intent error:", error);
          res.status(500).json({ message: "Payment intent creation failed." });
        }
      }
    );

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
