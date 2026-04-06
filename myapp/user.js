const db = require("./database");
const bcrypt = require("bcrypt");

async function register(username, password) {
    const hash = await bcrypt.hash(password, 10);

    return new Promise((resolve, reject) => {
        db.query(
            "INSERT INTO users (username, password) VALUES (?, ?)",
            [username, hash],
            (err, result) => {
                if (err) reject(err);
                else resolve(result);
            }
        );
    });
}

async function login(username, password) {
    return new Promise((resolve, reject) => {
        db.query(
            "SELECT * FROM users WHERE username=?",
            [username],
            async (err, results) => {
                if (err) reject(err);

                const user = results[0];
                if (!user) return resolve(null);

                const match = await bcrypt.compare(password, user.password);
                if (!match) return resolve(null);

                resolve(user);
            }
        );
    });
}

module.exports = { register, login };