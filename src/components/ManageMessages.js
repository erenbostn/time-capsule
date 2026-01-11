import React, { useState, useEffect } from "react";
import { ethers } from "ethers";
import { useAccount } from "wagmi";
import { useNavigate } from "react-router-dom";
import { WagmiConfig } from "wagmi";
import { Web3Modal } from "@web3modal/react";
import { configureChains, createConfig } from "wagmi";
import { sepolia } from "wagmi/chains";
import { EthereumClient, w3mConnectors, w3mProvider } from "@web3modal/ethereum";
import "./ManageMessages.css";
import axios from "axios";
import CryptoJS from "crypto-js";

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

const CONTRACT_ADDRESS = "0xF070F2FCA111b0e2f1a50AC2796f0a82F078503f";
const CONTRACT_ABI = [
  {
    inputs: [
      {
        internalType: "address",
        name: "_receiver",
        type: "address",
      },
    ],
    name: "getHashesByReceiver",
    outputs: [
      {
        internalType: "bytes32[]",
        name: "",
        type: "bytes32[]",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
];

// Add Pinata configuration
const PINATA_JWT = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiJiNjZmNTQ3NS1mZmQzLTQxOTYtYjAyZi03ODY3NWI3NDRmYWMiLCJlbWFpbCI6InJvdGFpbGVkYW9AZ21haWwuY29tIiwiZW1haWxfdmVyaWZpZWQiOnRydWUsInBpbl9wb2xpY3kiOnsicmVnaW9ucyI6W3siZGVzaXJlZFJlcGxpY2F0aW9uQ291bnQiOjEsImlkIjoiRlJBMSJ9LHsiZGVzaXJlZFJlcGxpY2F0aW9uQ291bnQiOjEsImlkIjoiTllDMSJ9XSwidmVyc2lvbiI6MX0sIm1mYV9lbmFibGVkIjpmYWxzZSwic3RhdHVzIjoiQUNUSVZFIn0sImF1dGhlbnRpY2F0aW9uVHlwZSI6InNjb3BlZEtleSIsInNjb3BlZEtleUtleSI6ImJjNDMyOGNmZTI1ZTllZTgzN2UwIiwic2NvcGVkS2V5U2VjcmV0IjoiZDI1M2Q4MWU2MjMxZDM3NGQ2OGRhOGZkNjdjMzcxMWYwNGIyMzM5MjgzY2VkNzdkYjI2ZWEyNDI5YjA1NzY4MiIsImV4cCI6MTc2NjAyMjM4Nn0.HD6NCDS_UXgTiEaSCt43S1NSy6nAb4zonmlCOEPiyfU";

// Add encryption key constant (same as in Message.js)
const ENCRYPTION_KEY = "your-secure-encryption-key-here-make-it-long-and-random";

const MessagesContent = () => {
  const [fullMessages, setFullMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [decryptedMessages, setDecryptedMessages] = useState({});  // Store decrypted messages
  const { address, isConnected } = useAccount();
  const navigate = useNavigate();

  const decryptMessage = (encryptedMessage) => {
    try {
      const decryptedBytes = CryptoJS.AES.decrypt(encryptedMessage, ENCRYPTION_KEY);
      const decryptedText = decryptedBytes.toString(CryptoJS.enc.Utf8);
      return decryptedText;
    } catch (error) {
      console.error("Decryption error:", error);
      return null;
    }
  };

  const handleDecrypt = (messageId, encryptedMessage) => {
    const decrypted = decryptMessage(encryptedMessage);
    if (decrypted) {
      setDecryptedMessages(prev => ({
        ...prev,
        [messageId]: decrypted
      }));
    } else {
      alert("Mesaj çözülemedi!");
    }
  };

  const fetchPinataFiles = async (messageHashes) => {
    try {
      const response = await axios.get(
        'https://api.pinata.cloud/data/pinList',
        {
          headers: {
            'Authorization': `Bearer ${PINATA_JWT}`
          }
        }
      );

      console.log("Pinata files:", response.data.rows);

      // Fetch full data for each IPFS file
      const fullMessageData = await Promise.all(
        response.data.rows.map(async file => {
          try {
            const ipfsResponse = await axios.get(
              `https://gateway.pinata.cloud/ipfs/${file.ipfs_pin_hash}`
            );
            
            // Get the message data
            const messageData = ipfsResponse.data;
            
            // Check if this message's hash matches any of our blockchain hashes
            const matchingHash = messageHashes.find(hash => 
              hash.toLowerCase() === messageData.messageHash.toLowerCase()
            );

            if (matchingHash) {
              console.log("Found matching message:", messageData);
              return messageData;
            }
            return null;
          } catch (error) {
            console.error("Error fetching IPFS data:", error);
            return null;
          }
        })
      );

      // Filter out null values and return valid messages
      const validMessages = fullMessageData.filter(msg => msg !== null);
      console.log("Valid messages found:", validMessages);
      return validMessages;
    } catch (error) {
      console.error("Error fetching Pinata files:", error);
      return [];
    }
  };

  useEffect(() => {
    const fetchMessages = async () => {
      if (!address || !window.ethereum) return;

      try {
        setIsLoading(true);

        // Get message hashes from blockchain
        const provider = new ethers.providers.Web3Provider(window.ethereum);
        const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
        const messageHashes = await contract.getHashesByReceiver(address);
        
        // Format hashes to match the stored format
        const formattedHashes = messageHashes.map(hash => 
          ethers.utils.hexlify(hash).toLowerCase()
        );
        
        console.log("Message hashes from blockchain:", formattedHashes);

        // Fetch full message data from Pinata
        const messages = await fetchPinataFiles(formattedHashes);
        console.log("Full messages from Pinata:", messages);

        // Update state with full message data
        setFullMessages(messages);
      } catch (error) {
        console.error("Error fetching messages:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMessages();
  }, [address, isConnected, navigate]);

  if (!isConnected) {
    return null; // Don't render anything while redirecting
  }

  return (
    <div className="manage-messages-container">
      <div className="messages-header">
        <div className="header-content">
          <h1>Gelen Mesajlar</h1>
          <p className="wallet-subtitle">Cüzdan: {address}</p>
        </div>
        <div className="messages-stats">
          <div className="stat-box">
            <span className="stat-number">{fullMessages.length}</span>
            <span className="stat-label">Toplam Mesaj</span>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="loading">Mesajlar yükleniyor...</div>
      ) : fullMessages.length === 0 ? (
        <div className="no-messages">
          <div className="no-messages-content">
            <h3>Henüz mesajınız yok</h3>
            <p>Size gönderilen mesajlar burada görünecek</p>
          </div>
        </div>
      ) : (
        <div className="messages-grid">
          {fullMessages.map((msg, index) => {
            const isDeliverable = new Date(msg.scheduledDate) <= new Date();
            const isDecrypted = decryptedMessages[index] !== undefined;

            return (
              <div key={index} className="message-card">
                <div className="message-card-header">
                  <span className={`status-badge ${isDeliverable ? 'delivered' : 'pending'}`}>
                    {isDeliverable ? "Teslim Edildi" : "Bekliyor"}
                  </span>
                  <span className="message-date">
                    {new Date(msg.scheduledDate).toLocaleDateString("tr-TR", {
                      day: "numeric",
                      month: "long",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div className="message-card-body">
                  <div className="sender-info">
                    <label>Gönderen:</label>
                    <span>{msg.from}</span>
                  </div>
                  <div className="message-content">
                    {isDeliverable ? (
                      isDecrypted ? (
                        <>
                          <label>Mesaj:</label>
                          <div className="decrypted-message">
                            {decryptedMessages[index]}
                          </div>
                        </>
                      ) : (
                        <>
                          <label>Şifreli Mesaj:</label>
                          <div className="encrypted-message">
                            {msg.encryptedMessage.substring(0, 50)}...
                          </div>
                        </>
                      )
                    ) : (
                      <div className="pending-message">
                        Bu mesaj henüz teslim edilmedi.
                        <br />
                        Teslim Tarihi: {new Date(msg.scheduledDate).toLocaleString("tr-TR")}
                      </div>
                    )}
                  </div>
                  {isDeliverable && !isDecrypted && (
                    <div className="message-card-footer">
                      <button 
                        className="decrypt-button"
                        onClick={() => handleDecrypt(index, msg.encryptedMessage)}
                      >
                        Mesajı Görüntüle
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const ManageMessages = () => {
  return (
    <>
      <WagmiConfig config={wagmiConfig}>
        <MessagesContent />
      </WagmiConfig>
      <Web3Modal projectId={projectId} ethereumClient={ethereumClient} themeMode="light" />
    </>
  );
};

export default ManageMessages;
