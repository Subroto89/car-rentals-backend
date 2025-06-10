// -----------------------------------------
// Require the necessary modules
// -----------------------------------------
const express = require("express");
const cors = require("cors");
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
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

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
    // API Endpoints For Car Owners
    // -------------------------------------------------

    // Post API For Adding Car
    app.post("/add-car", async (req, res) => {
      const carData = req.body;
      console.log(carData);
      const result = await carsCollection.insertOne(carData);
      res.send(result);
    });

    // -------------------------------------------------
    // API Endpoints For Getting My Cars
    // -------------------------------------------------
    app.get("/cars", async (req, res) => {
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
    // API Endpoints For Booking Car
    // -------------------------------------------------
    app.post("/book-car", async (req, res) => {
      const bookingData = req.body;
      const result = await bookingsCollection.insertOne(bookingData);
      res.send(result);
    });

    // -------------------------------------------------
    // API Endpoints For Getting Booked Car
    // -------------------------------------------------
    app.get("/booked-cars", async (req, res) => {
      const email = req.query.email;
      const query = { clientEmail: email };
      const result = await bookingsCollection.find(query).toArray();
      res.send(result);
    });

    // -------------------------------------------------
    // API Endpoints For Modify Booked Car Date
    // API Endpoints For Cancel Booking
    // -------------------------------------------------
    app.patch('/booked-cars-modify/:id', async(req, res)=> {
      const id = req.params.id;
      const query = {_id : new ObjectId(id)};
      const updatedInfo = req.body;
      const updatedDoc = {$set:updatedInfo};
      const result = await bookingsCollection.updateOne(query, updatedDoc);
      res.send(result);
    })

    

      app.patch('/booked-cars-cancel/:id', async(req, res)=> {
      const id = req.params.id;
      const query = {_id : new ObjectId(id)};
      const updatedInfo = req.body;
      const updatedDoc = {$set:updatedInfo};
      const result = await bookingsCollection.updateOne(query, updatedDoc);
      res.send(result);
    })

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
