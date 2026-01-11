const express = require("express");
const bcrypt = require("bcrypt");
const connectToDatabase = require("./db");
const sql = require("mssql");
const router = express.Router();

router.post("/register", async (req, res) => {
  const { firstName, lastName, email, password } = req.body;

  try {
    const pool = await connectToDatabase();

    const existingUser = await pool.request()
      .input("Email", sql.NVarChar, email)
      .query("SELECT * FROM Users WHERE Email = @Email");

    if (existingUser.recordset.length > 0) {
      return res.status(400).send("Kullanıcı zaten kayıtlı!");
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await pool.request()
      .input("FirstName", sql.NVarChar, firstName)
      .input("LastName", sql.NVarChar, lastName)
      .input("Email", sql.NVarChar, email)
      .input("PasswordHash", sql.NVarChar, passwordHash)
      .query(`INSERT INTO Users (FirstName, LastName, Email, PasswordHash) VALUES (@FirstName, @LastName, @Email, @PasswordHash)`);

    res.status(201).send("Kayıt başarılı!");
  } catch (error) {
    console.error("Kayıt hatası:", error.message);
    res.status(500).send("Kayıt işlemi başarısız.");
  }
});

module.exports = router;
