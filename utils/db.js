const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'database.sqlite');

const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('[ERROR] Could not connect to SQLite database:', err);
    } else {
        console.log('Connected to SQLite database.');
    }
});

// Ensure schema exists before any queries run
const ready = new Promise((resolve, reject) => {
    db.serialize(() => {
        db.run(
            `CREATE TABLE IF NOT EXISTS users (
                userId TEXT PRIMARY KEY,
                currentQuestId TEXT,
                currentQuestStage TEXT,
                inventory TEXT DEFAULT '[]'
            )`,
            (err) => {
                if (err) {
                    console.error('[ERROR] Error creating users table:', err);
                    return reject(err);
                }
                resolve();
            }
        );
    });
});

function parseInventory(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        console.warn('[WARNING] Corrupted inventory JSON detected; resetting to empty array.');
        return [];
    }
}

module.exports = {
    ready,

    // Get user data
    async getUser(userId) {
        await ready;
        return new Promise((resolve, reject) => {
            db.get('SELECT * FROM users WHERE userId = ?', [userId], (err, row) => {
                if (err) {
                    console.error('[ERROR] Error getting user:', err);
                    return reject(err);
                }
                if (row) {
                    row.inventory = parseInventory(row.inventory);
                }
                resolve(row || null);
            });
        });
    },

    // Initialize a new user if they don't exist
    async initUser(userId) {
        await ready;
        return new Promise((resolve, reject) => {
            db.run(
                'INSERT OR IGNORE INTO users (userId, inventory) VALUES (?, ?)',
                [userId, '[]'],
                function (err) {
                    if (err) {
                        console.error('[ERROR] Error initializing user:', err);
                        return reject(err);
                    }
                    resolve(this.changes > 0);
                }
            );
        });
    },

    // Update user's current quest state (creating the user row if missing)
    async updateUserQuestState(userId, questId, stageId) {
        await this.initUser(userId);
        return new Promise((resolve, reject) => {
            db.run(
                'UPDATE users SET currentQuestId = ?, currentQuestStage = ? WHERE userId = ?',
                [questId, stageId, userId],
                function (err) {
                    if (err) {
                        console.error('[ERROR] Error updating quest state:', err);
                        return reject(err);
                    }
                    resolve(this.changes > 0);
                }
            );
        });
    },

    // Clear user's current quest state (e.g., after quest completion)
    async clearUserQuestState(userId) {
        await ready;
        return new Promise((resolve, reject) => {
            db.run(
                'UPDATE users SET currentQuestId = NULL, currentQuestStage = NULL WHERE userId = ?',
                [userId],
                function (err) {
                    if (err) {
                        console.error('[ERROR] Error clearing quest state:', err);
                        return reject(err);
                    }
                    resolve(this.changes > 0);
                }
            );
        });
    },

    // Add item to user's inventory (prevents duplicates)
    async addItemToInventory(userId, item) {
        await this.initUser(userId);
        const user = await this.getUser(userId);
        const newInventory = user && Array.isArray(user.inventory) ? [...user.inventory] : [];

        if (!newInventory.includes(item)) {
            newInventory.push(item);
        }

        return new Promise((resolve, reject) => {
            db.run(
                'UPDATE users SET inventory = ? WHERE userId = ?',
                [JSON.stringify(newInventory), userId],
                function (err) {
                    if (err) {
                        console.error('[ERROR] Error adding item to inventory:', err);
                        return reject(err);
                    }
                    resolve(this.changes > 0);
                }
            );
        });
    },

    // Remove item from user's inventory
    async removeItemFromInventory(userId, item) {
        const user = await this.getUser(userId);
        if (!user || !Array.isArray(user.inventory)) {
            return false;
        }

        const newInventory = user.inventory.filter((i) => i !== item);
        return new Promise((resolve, reject) => {
            db.run(
                'UPDATE users SET inventory = ? WHERE userId = ?',
                [JSON.stringify(newInventory), userId],
                function (err) {
                    if (err) {
                        console.error('[ERROR] Error removing item from inventory:', err);
                        return reject(err);
                    }
                    resolve(this.changes > 0);
                }
            );
        });
    },

    // Close the SQLite database connection gracefully
    close() {
        return new Promise((resolve, reject) => {
            db.close((err) => {
                if (err) {
                    console.error('[ERROR] Error closing database:', err);
                    return reject(err);
                }
                resolve();
            });
        });
    },
};
