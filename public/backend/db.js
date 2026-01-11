const sql = require("mssql");

const config = {
  user: "sa",
  password: "your_password", 
  server: "DESKTOP-R1VMM8F", 
  database: "UserManagement", 
  options: {
    encrypt: false,
    enableArithAbort: true,
  },
};

const connectToDatabase = async () => {
  try {
    const pool = await sql.connect(config);
    console.log("SQL Server bağlantısı başarılı!");
    return pool;
  } catch (err) {
    console.error("SQL Server bağlantı hatası:", err.message);
    throw err;
  }
};

module.exports = connectToDatabase;
