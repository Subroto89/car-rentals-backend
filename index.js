// -----------------------------------------
// Require the necessary modules
// -----------------------------------------
const express = require('express');
require('dotenv').config();
const port = process.env.PORT || 3000;

const cors = require('cors');

// -----------------------------------------
// Middleware to parse JSON bodies
// -----------------------------------------
app.use(express.json());
app.use(cors());

// -----------------------------------------
// Create an instance of the Express application    
// -----------------------------------------
const app = express();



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