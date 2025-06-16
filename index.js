// -----------------------------------------
// Require the necessary modules
// -----------------------------------------
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
require("dotenv").config();

const port = process.env.PORT || 3000;

const { MongoClient, ServerApiVersion } = require("mongodb");
const { ObjectId } = require("mongodb");

// -----------------------------------------
// Create an instance of the Express application
// -----------------------------------------
const app = express();

// -----------------------------------------
// Middleware to parse JSON bodies
// -----------------------------------------
app.use(
  cors({
    origin: ["http://localhost:5173"],
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

const verifyToken = (req, res, next) => {
  console.log("in the middleware section");
  const token = req?.cookies?.token;
  if (!token) {
    return res.status(401).send({ message: "unauthorised access" });
  }
  jwt.verify(token, process.env.JWT_ACCESS_TOKEN, (err, decoded) => {
    if (err) {
      return res.status(401).send({ message: "unauthorised access" });
    }
    req.decoded = decoded;
    next();
  });
};

// -----------------------------------------
// MongoDB Connection
// -----------------------------------------

const uri = `mongodb+srv://${process.env.databaseUserName}:${process.env.databasePassword}@cluster0.cob732m.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    await client.connect();

    // -------------------------------------------------
    // Collection Definitions
    // -------------------------------------------------
    const database = client.db("carDatabase");
    const carsCollection = database.collection("cars");
    const bookingsCollection = database.collection("bookings");

    // -------------------------------------------------
    // API Endpoint For JWT
    // -------------------------------------------------

    app.post("/jwt", async (req, res) => {
      const userInfo = req.body;
      const token = jwt.sign(userInfo, process.env.JWT_ACCESS_TOKEN, {
        expiresIn: "1h",
      });

      // Set Token To Cookie
      res.cookie("token", token, {
        httpOnly: true,
        secure: false,
      });
      res.send(token);
    });

    // -------------------------------------------------
    // API Endpoint For Removing Token When LogOut
    // -------------------------------------------------
    app.post("/logout", async (req, res) => {
      res.clearCookie("token", {
        httpOnly: true,
        secure: false,
      });

      res.status(200).send({ message: "Logged Out Successfully!" });
    });

    // -------------------------------------------------
    // API Endpoints For Car Owners
    // -------------------------------------------------

    // Post API For Adding Car
    app.post("/add-car", verifyToken, async (req, res) => {
      const carData = req.body;
      console.log(carData);
      const result = await carsCollection.insertOne(carData);
      res.send(result);
    });

    // -------------------------------------------------
    // API Endpoints For Getting My Cars
    // -------------------------------------------------
    app.get("/cars", verifyToken, async (req, res) => {
      const email = req.query.email;
      const query = { ownerEmail: email };
      const result = await carsCollection.find(query).toArray();
      res.send(result);
    });

    // ----------------------------------------------------------------------
    // API Endpoints For Getting Specific Car Info to Update Form
    // API Endpoints For Getting Specific Car Info to CarDetails Form to Book
    // ----------------------------------------------------------------------
    app.get("/car/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await carsCollection.findOne(query);
      res.send(result);
    });

    // -------------------------------------------------
    // API Endpoints For Updating Specific Car Info
    // -------------------------------------------------
    app.put("/update-car/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const updatedValue = req.body;
      const updatedDoc = { $set: updatedValue };
      const result = await carsCollection.updateOne(query, updatedDoc);
      res.send(result);
    });

    // -------------------------------------------------
    // API Endpoints For Deleting Specific Car Info
    // -------------------------------------------------
    app.delete("/delete-car/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await carsCollection.deleteOne(query);
      res.send(result);
    });

    // -------------------------------------------------
    // API Endpoints For Getting Available Car Info
    // -------------------------------------------------
    app.get("/available-cars", async (req, res) => {
      const query = { availability: "Available" };
      const result = await carsCollection.find(query).toArray();
      res.send(result);
    });

    // -------------------------------------------------
    // API Endpoints For Getting Latest 6-8 Cars Info
    // -------------------------------------------------
    app.get("/recent-cars", async (req, res) => {
      const query = parseInt(req.query.limit) || 6;

      const recentCars = await carsCollection
        .find({})
        .sort({ entryDate: -1 })
        .limit(query)
        .toArray();
      res.send(recentCars);
    });

    // -------------------------------------------------
    // API Endpoints For Booking Car
    // -------------------------------------------------
    app.post("/book-car", async (req, res) => {
      const bookingData = req.body;
      const result = await bookingsCollection.insertOne(bookingData);
      // newly added the below one- the last time
      await carsCollection.updateOne(
        { _id: new ObjectId(bookingData.carId) },
        { $inc: { bookingStatus: 1 } }
      );
      res.send(result);
    });

    // -------------------------------------------------
    // API Endpoints For Getting Booked Car
    // -------------------------------------------------
    app.get("/booked-cars", verifyToken, async (req, res) => {
      const email = req.query.email;
      const query = { clientEmail: email };
      const result = await bookingsCollection.find(query).toArray();
      res.send(result);
    });

    // -------------------------------------------------
    // API Endpoints For Modifying Booked Car
    // -------------------------------------------------

    app.patch("/booked-cars-modify/:id", async (req, res) => {
      const bookingId = req.params.id;

      try {
        const bookingQuery = { _id: new ObjectId(bookingId) };
        const updatedInfo = req.body;
        const bookingUpdateDoc = { $set: updatedInfo };

        const bookingResult = await bookingsCollection.updateOne(
          bookingQuery,
          bookingUpdateDoc
        );

        // Check if the booking was found and updated
        if (bookingResult.matchedCount === 0) {
          return res.status(404).send({ message: "Booking not found." });
        }

        // 2. Fetch the updated booking document to get the carId
        const bookingDoc = await bookingsCollection.findOne(bookingQuery);

        if (!bookingDoc || !bookingDoc.carId) {
          console.warn(
            `Booking with ID ${bookingId} found, but carId is missing. Cannot update car status.`
          );
          return res.status(200).send({
            message:
              "Booking updated, but associated car status could not be updated (carId missing).",
            bookingResult,
          });
        }

        // 3. Convert the carId (which is a string in the booking document) to an ObjectId
        const carObjectId = new ObjectId(bookingDoc.carId);

        // 4. Update the car document by decrementing its bookingStatus
        //    ONLY IF bookingStatus is greater than 0
        const carUpdateResult = await carsCollection.updateOne(
          {
            _id: carObjectId,
            bookingStatus: { $gt: 0 }, // <-- ADDED THIS CONDITION HERE
          },
          { $inc: { bookingStatus: -1 } } // Decrement the car's bookingStatus
        );

        // Optional: Check if the car was found and updated
        if (carUpdateResult.matchedCount === 0) {
          // This means either the car wasn't found OR its bookingStatus was already 0 or less.
          console.warn(
            `Car with ID ${bookingDoc.carId} not found or its bookingStatus was already 0 or less. Car status not updated.`
          );
        }

        // 5. Send the result of the primary booking update back to the client
        res.send(bookingResult);
      } catch (error) {
        console.error("Error in /booked-cars-modify/:id API:", error);
        if (error.name === "BSONTypeError") {
          return res.status(400).send({
            message: "Invalid ID format provided.",
            error: error.message,
          });
        }
        res
          .status(500)
          .send({ message: "Internal Server Error.", error: error.message });
      }
    });

    app.patch("/booked-cars-cancel/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const updatedInfo = req.body;
      const updatedDoc = { $set: updatedInfo };
      const result = await bookingsCollection.updateOne(query, updatedDoc);
      res.send(result);
    });

    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

// -----------------------------------------
// Testing Route to Check Server is Listening
// -----------------------------------------
app.get("/", (req, res) => {
  res.send("Server can be accessed");
});

// -----------------------------------------
// Server Started Listening on Port
// -----------------------------------------
app.listen(port, () => {
  console.log(`Server is listening on port ${port}`);
});
