const express = require("express");
const router = express.Router();
const ethers = require("ethers");

console.log("Message router loaded");

// Debug route at root level
router.get("/", (req, res) => {
  res.json({ message: "Message root endpoint working" });
});

// Signing message constant
const SIGNING_MESSAGE = "Please sign this message to verify your wallet ownership";

// Wallet verification endpoint
router.post("/wallet/verify", async (req, res) => {
  console.log("Received wallet verification request");
  const { signature, address, publicKey } = req.body;

  if (!signature || !address || !publicKey) {
    return res.status(400).json({
      verified: false,
      message: "Missing signature, address, or public key",
    });
  }

  try {
    console.log("Processing verification:");
    console.log("Address:", address);
    console.log("Public Key:", publicKey);
    console.log("Signature:", signature);

    // Verify the signature
    const recoveredAddress = ethers.verifyMessage(SIGNING_MESSAGE, signature);
    console.log("Recovered address:", recoveredAddress);

    const isValid = recoveredAddress.toLowerCase() === address.toLowerCase();
    console.log("Is valid:", isValid);

    if (isValid) {
      
      res.json({ 
        verified: true,
        publicKey,
        address
      });


    } else {
      res.status(401).json({
        verified: false,
        message: "Invalid signature",
        recoveredAddress,
        expectedAddress: address,
      });
    }
  } catch (error) {
    console.error("Verification error:", error);
    res.status(500).json({
      verified: false,
      message: "Verification failed",
      error: error.message,
    });
  }
});

// Test endpoint
router.get("/test", (req, res) => {
  res.json({ message: "Message router is working" });
});

module.exports = router;
