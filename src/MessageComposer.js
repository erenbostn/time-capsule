import React, { useState } from "react";

const MessageComposer = () => {
  const [message, setMessage] = useState("");

  const handleEncryptAndSend = () => {
    // Şifreleme işlemleri ve mesaj gönderimi
    console.log("Message:", message);
  };

  return (
    <div>
      <h2>Compose Message</h2>
      <textarea
        placeholder="Write your message here..."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      ></textarea>
      <button onClick={handleEncryptAndSend}>Encrypt & Send</button>
    </div>
  );
};

export default MessageComposer;
