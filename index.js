// -----------------------------------------
// Require the necessary modules
// -----------------------------------------
const express = require('express');
require('dotenv').config();
const port = process.env.PORT || 3000;

const cors = require('cors');

const { MongoClient, ServerApiVersion } = require('mongodb'); 


// -----------------------------------------
// Create an instance of the Express application    
// -----------------------------------------
const app = express();


// -----------------------------------------
// Middleware to parse JSON bodies
// -----------------------------------------
app.use(express.json());
app.use(cors());



// -----------------------------------------
// MongoDB Connection
// -----------------------------------------



const uri = process.env.DataBaseURI;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {

    // -------------------------------------------------
    // Collection Definitions
    // -------------------------------------------------
    const database = client.db("carDatabase");
    const carsCollection = database.collection("cars");
    
    // -------------------------------------------------
    // API Endpoints
    // -------------------------------------------------

    app.get('/cars', async()=>{

    })






    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);





// -----------------------------------------
// Server Started Listening on Port
// -----------------------------------------
app.listen(port, () => {
    console.log(`Server is listening on port ${port}`);
})

// -----------------------------------------
// Testing Route to Check Server is Listening
// -----------------------------------------
app.get('/', (req, res) => {
     res.send('Server can be accessed');
})