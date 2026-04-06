const mysql = require("mysql2");

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "123456",
    database: "database_gameother"
});

db.connect(err => {
    if (err) console.log("❌ DB lỗi", err);
    else console.log("✅ DB connected");
});

module.exports = db;