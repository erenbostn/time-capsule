const express = require("express");
const bcrypt = require("bcrypt");
const connectToDatabase = require("./db");
const sql = require("mssql");

const router = express.Router();

router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const pool = await connectToDatabase();

    // Kullanıcıyı email ile sorgula
    const result = await pool.request()
      .input("Email", sql.NVarChar, email)
      .query("SELECT * FROM Users WHERE Email = @Email");

    if (result.recordset.length === 0) {
      return res.status(404).send("Kullanıcı bulunamadı!");
    }

    const user = result.recordset[0];

    // Şifreyi doğrula
    const isPasswordValid = await bcrypt.compare(password, user.PasswordHash);

    if (!isPasswordValid) {
      return res.status(401).send("Hatalı şifre!");
    }

    // Başarılı giriş yanıtı
    res.status(200).json({ message: "Giriş başarılı!", user });
  } catch (error) {
    console.error("Giriş hatası:", error.message);
    res.status(500).send("Giriş işlemi başarısız.");
  }
});

module.exports = router;
