const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const connectToDatabase = require("./db");

const app = express(); // Buraya taşıdık

const messageRoute = require("./message");

app.use(cors());
app.use(bodyParser.json());

// Veritabanı bağlantısını kontrol et
connectToDatabase()
  .then(() => console.log("SQL Server bağlantısı başarılı!"))
  .catch((err) => console.error("SQL Server bağlantı hatası:", err.message));

// Rotaları bağla
const registerRoute = require("./register");
const loginRoute = require("./login");

app.use("/api", registerRoute);
app.use("/api", loginRoute);
app.use("/api", messageRoute); 

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Server ${PORT} portunda çalışıyor...`);
});
