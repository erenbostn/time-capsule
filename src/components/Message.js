import React, { useEffect, useState } from "react";
import { utils, Wallet } from "ethers";
import CryptoJS from "crypto-js";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { Web3Modal, Web3Button } from "@web3modal/react";
import { configureChains, createConfig, WagmiConfig } from "wagmi";
import { sepolia } from "wagmi/chains";
import { EthereumClient, w3mConnectors, w3mProvider } from "@web3modal/ethereum";
import { useAccount, useDisconnect, useSignMessage } from "wagmi";
import "./Message.css";
import { ethers } from "ethers";
import axios from "axios";
import { useNavigate } from "react-router-dom";

// WalletConnect configuration
const projectId = "1f2a4164f9485faf9a16da7ce51c6fe1";

const chains = [sepolia];
const { publicClient } = configureChains(chains, [w3mProvider({ projectId })]);

const wagmiConfig = createConfig({
  autoConnect: true,
  connectors: w3mConnectors({ projectId, chains }),
  publicClient,
});

const ethereumClient = new EthereumClient(wagmiConfig, chains);

// Define the signing message constant
const SIGNING_MESSAGE = "Please sign this message to verify your wallet ownership and extract your public key";

// Define encryption key as a constant
const ENCRYPTION_KEY = "your-secure-encryption-key-here-make-it-long-and-random";

// Add contract configuration after other constants
const CONTRACT_ADDRESS = "0xF070F2FCA111b0e2f1a50AC2796f0a82F078503f";
const CONTRACT_ABI = [
  {
    inputs: [
      {
        internalType: "address",
        name: "_messageReceiver",
        type: "address",
      },
      {
        internalType: "bytes32",
        name: "_messageHash",
        type: "bytes32",
      },
    ],
    name: "storeMessage",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
];

// Add Pinata configuration after other constants
const PINATA_API_KEY = "bc4328cfe25e9ee837e0";
const PINATA_SECRET_KEY = "d253d81e6231d374d68da8fd67c3711f04b2339283ced77db26ea2429b057682";
const PINATA_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiJiNjZmNTQ3NS1mZmQzLTQxOTYtYjAyZi03ODY3NWI3NDRmYWMiLCJlbWFpbCI6InJvdGFpbGVkYW9AZ21haWwuY29tIiwiZW1haWxfdmVyaWZpZWQiOnRydWUsInBpbl9wb2xpY3kiOnsicmVnaW9ucyI6W3siZGVzaXJlZFJlcGxpY2F0aW9uQ291bnQiOjEsImlkIjoiRlJBMSJ9LHsiZGVzaXJlZFJlcGxpY2F0aW9uQ291bnQiOjEsImlkIjoiTllDMSJ9XSwidmVyc2lvbiI6MX0sIm1mYV9lbmFibGVkIjpmYWxzZSwic3RhdHVzIjoiQUNUSVZFIn0sImF1dGhlbnRpY2F0aW9uVHlwZSI6InNjb3BlZEtleSIsInNjb3BlZEtleUtleSI6ImJjNDMyOGNmZTI1ZTllZTgzN2UwIiwic2NvcGVkS2V5U2VjcmV0IjoiZDI1M2Q4MWU2MjMxZDM3NGQ2OGRhOGZkNjdjMzcxMWYwNGIyMzM5MjgzY2VkNzdkYjI2ZWEyNDI5YjA1NzY4MiIsImV4cCI6MTc2NjAyMjM4Nn0.HD6NCDS_UXgTiEaSCt43S1NSy6nAb4zonmlCOEPiyfU";

// Add new function to store data on IPFS via Pinata
const pinJSONToIPFS = async (jsonData) => {
  try {
    const url = "https://api.pinata.cloud/pinning/pinJSONToIPFS";

    const response = await axios.post(url, jsonData, {
      headers: {
        Authorization: `Bearer ${PINATA_JWT}`,
        "Content-Type": "application/json",
      },
    });

    console.log("IPFS Upload Response:", response.data);
    return response.data.IpfsHash;
  } catch (error) {
    console.error("IPFS Upload Error:", error);
    throw new Error("Failed to upload to IPFS");
  }
};

const MessageContent = () => {
  const [message, setMessage] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [receiverAddress, setReceiverAddress] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [publicKey, setPublicKey] = useState(null);
  const [walletData, setWalletData] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const { signMessageAsync } = useSignMessage();
  const navigate = useNavigate();

  const verifyWallet = async () => {
    if (!address) return;

    setIsVerifying(true);
    try {
      console.log("Requesting signature for address:", address);

      const signature = await signMessageAsync({
        message: SIGNING_MESSAGE,
      });

      console.log("Received signature:", signature);

      // Recover public key from signature
      const msgHash = utils.hashMessage(SIGNING_MESSAGE);
      const msgBytes = utils.arrayify(msgHash);
      const publicKey = utils.recoverPublicKey(msgBytes, signature);

      console.log("========= Wallet Verification Data =========");
      console.log("Address:", address);
      console.log("Public Key:", publicKey);
      console.log("Signature:", signature);
      console.log("Message Hash:", msgHash);
      console.log("==========================================");

      // Verify the signature
      const recoveredAddress = utils.verifyMessage(SIGNING_MESSAGE, signature);
      console.log("Recovered address:", recoveredAddress);

      const isValid = recoveredAddress.toLowerCase() === address.toLowerCase();
      console.log("Is valid:", isValid);

      if (isValid) {
        console.log("Wallet verified successfully");
        setIsVerified(true);
        setPublicKey(publicKey);

        const walletInfo = {
          address,
          publicKey,
          signature,
          verifiedAt: new Date().toISOString(),
        };
        setWalletData(walletInfo);

        console.log("========= Stored Wallet Data =========");
        console.log(JSON.stringify(walletInfo, null, 2));
        console.log("=====================================");

        localStorage.setItem("walletData", JSON.stringify(walletInfo));
      } else {
        console.error("Verification failed: Address mismatch");
        alert("Wallet verification failed: Invalid signature");
        disconnect();
      }
    } catch (error) {
      console.error("Verification error:", error);
      alert("Wallet verification failed: " + error.message);
      disconnect();
    } finally {
      setIsVerifying(false);
    }
  };

  const encryptAndHashMessage = (messageText, senderPublicKey) => {
    try {
      // Use constant encryption key instead of generating random one
      const encryptedMessage = CryptoJS.AES.encrypt(messageText, ENCRYPTION_KEY).toString();

      // Create SHA256 hash of the encrypted message and convert to bytes32 format
      const messageHash = "0x" + CryptoJS.SHA256(encryptedMessage).toString();

      console.log("========= Encryption Data =========");
      console.log("Original Message:", messageText);
      console.log("Encrypted Message:", encryptedMessage);
      console.log("Message Hash:", messageHash);
      console.log("=================================");

      return {
        encryptedMessage,
        messageHash,
      };
    } catch (error) {
      console.error("Encryption error:", error);
      throw new Error("Failed to encrypt message");
    }
  };

  const storeMessageHashOnChain = async (receiverAddress, messageHash) => {
    try {
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer = provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      console.log("Storing message hash on chain...");
      console.log("Receiver:", receiverAddress);
      console.log("Message Hash:", messageHash);

      // Convert the hash to bytes32 format
      const bytes32Hash = ethers.utils.hexZeroPad(messageHash, 32);

      const tx = await contract.storeMessage(receiverAddress, bytes32Hash);
      console.log("Transaction sent:", tx.hash);

      const receipt = await tx.wait();
      console.log("Transaction confirmed:", receipt);

      return receipt;
    } catch (error) {
      console.error("Contract interaction error:", error);
      throw new Error("Failed to store message hash on blockchain");
    }
  };

  const handleSendMessage = async () => {
    if (!isConnected) {
      alert("Please connect your wallet first.");
      return;
    }

    if (!isVerified) {
      alert("Please verify your wallet first.");
      return;
    }

    if (!receiverAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
      alert("Please enter a valid receiver wallet address.");
      return;
    }

    if (!message || !selectedDate) {
      alert("Please write your message and select a date.");
      return;
    }

    setIsProcessing(true);
    try {
      // Encrypt and hash the message
      const { encryptedMessage, messageHash } = encryptAndHashMessage(message, publicKey);

      // Store message hash on blockchain
      const receipt = await storeMessageHashOnChain(receiverAddress, messageHash);

      // Create HashedMessage object
      const hashedMessageData = {
        from: address,
        to: receiverAddress,
        encryptedMessage,
        messageHash,
        publicKey,
        scheduledDate: selectedDate.toISOString(),
        createdAt: new Date().toISOString(),
        transactionHash: receipt.transactionHash,
      };

      // Upload to IPFS
      console.log("Uploading to IPFS...");
      const ipfsHash = await pinJSONToIPFS(hashedMessageData);
      console.log("IPFS Hash:", ipfsHash);

      // Add IPFS hash to message data
      hashedMessageData.ipfsHash = ipfsHash;

      // Store message in localStorage
      const messages = JSON.parse(localStorage.getItem("scheduledMessages") || "[]");
      messages.push(hashedMessageData);
      localStorage.setItem("scheduledMessages", JSON.stringify(messages));

      console.log("========= New Hashed Message Data =========");
      console.log("From Address:", address);
      console.log("To Address:", receiverAddress);
      console.log("Public Key:", publicKey);
      console.log("Message Hash:", messageHash);
      console.log("Transaction Hash:", receipt.transactionHash);
      console.log("IPFS Hash:", ipfsHash);
      console.log("Scheduled Date:", selectedDate.toISOString());
      console.log("Full Message Data:", JSON.stringify(hashedMessageData, null, 2));
      console.log("=========================================");

      // For verification, demonstrate decryption
      const decryptedBytes = CryptoJS.AES.decrypt(encryptedMessage, ENCRYPTION_KEY);
      const decryptedMessage = decryptedBytes.toString(CryptoJS.enc.Utf8);

      console.log("========= Verification =========");
      console.log("Decrypted Message:", decryptedMessage);
      console.log("Original Message:", message);
      console.log("Decryption Successful:", decryptedMessage === message);
      console.log("==============================");

      alert(`Message successfully stored! 
Transaction: ${receipt.transactionHash}
IPFS Hash: ${ipfsHash}`);

      // Reset form
      setMessage("");
      setReceiverAddress("");
    } catch (error) {
      console.error("Error processing message:", error);
      alert("Failed to process message: " + error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    if (isConnected && address) {
      // Check if we have stored wallet data
      const storedWalletData = localStorage.getItem("walletData");
      if (storedWalletData) {
        const parsedData = JSON.parse(storedWalletData);
        if (parsedData.address.toLowerCase() === address.toLowerCase()) {
          setWalletData(parsedData);
          setPublicKey(parsedData.publicKey);
          setIsVerified(true);
          return;
        }
      }
      // If no stored data or different address, verify wallet
      verifyWallet();
    } else {
      setIsVerified(false);
      setPublicKey(null);
      setWalletData(null);
      localStorage.removeItem("walletData");
    }
  }, [isConnected, address]);

  return (
    <>
      <div className="wallet-header">
        {isConnected ? (
          <div className="wallet-info">
            <span className="wallet-address">
              Connected Wallet: {address}
              {isVerifying && " (Verifying...)"}
              {isVerified && " ✓"}
            </span>
            <div className="wallet-actions">
              <button onClick={() => navigate("/manage-messages")} className="manage-messages-button">
                Gelen Mesajlar
              </button>
              <button onClick={() => disconnect()} className="disconnect-button">
                Disconnect Wallet
              </button>
            </div>
          </div>
        ) : (
          <Web3Button />
        )}
      </div>

      <div className="message-container">
        <div className="message-box">
          <h2>Mesaj Planla</h2>

          <div className="input-group">
            <label htmlFor="receiverInput">Alıcı Cüzdan Adresi</label>
            <input
              id="receiverInput"
              type="text"
              placeholder="0x..."
              value={receiverAddress}
              onChange={(e) => setReceiverAddress(e.target.value)}
              className="wallet-input"
            />
          </div>

          <div className="input-group">
            <label htmlFor="messageInput">Mesajınız</label>
            <textarea
              id="messageInput"
              placeholder="Mesajınızı buraya yazın..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            ></textarea>
          </div>

          <div className="input-group">
            <label htmlFor="datePicker">Gönderim Zamanı</label>
            <DatePicker
              id="datePicker"
              selected={selectedDate}
              onChange={(date) => setSelectedDate(date)}
              showTimeSelect
              timeFormat="HH:mm"
              timeIntervals={5}
              dateFormat="Pp"
              placeholderText="Tarih ve saat seçin"
              className="date-picker"
            />
          </div>

          <button onClick={handleSendMessage} className="send-button" disabled={isProcessing}>
            <span>{isProcessing ? "İşleniyor..." : "Mesaj Planla"}</span>
          </button>
        </div>
      </div>
    </>
  );
};

const Message = () => {
  return (
    <>
      <WagmiConfig config={wagmiConfig}>
        <MessageContent />
      </WagmiConfig>
      <Web3Modal projectId={projectId} ethereumClient={ethereumClient} themeMode="light" />
    </>
  );
};

export default Message;
