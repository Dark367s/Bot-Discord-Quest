const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'database.sqlite');
const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('Could not connect to database', err);
    } else {
        console.log('Connected to SQLite database');
        db.run(`CREATE TABLE IF NOT EXISTS users (
            userId TEXT PRIMARY KEY,
            currentQuestId TEXT,
            currentQuestStage TEXT,
            inventory TEXT DEFAULT '[]'
        )`, (err) => {
            if (err) {
                console.error('Error creating users table', err);
            }
        });
    }
});

module.exports = {
    // Get user data
    async getUser(userId) {
        return new Promise((resolve, reject) => {
            db.get('SELECT * FROM users WHERE userId = ?', [userId], (err, row) => {
                if (err) {
                    console.error('Error getting user:', err);
                    return reject(err);
                }
                if (row && row.inventory) {
                    row.inventory = JSON.parse(row.inventory);
                }
                resolve(row);
            });
        });
    },

    // Initialize a new user if they don't exist
    async initUser(userId) {
        return new Promise((resolve, reject) => {
            db.run('INSERT OR IGNORE INTO users (userId, inventory) VALUES (?, ?)', [userId, '[]'], function(err) {
                if (err) {
                    console.error('Error initializing user:', err);
                    return reject(err);
                }
                resolve(this.changes > 0); // true if a new row was inserted
            });
        });
    },

    // Update user's current quest state
    async updateUserQuestState(userId, questId, stageId) {
        return new Promise((resolve, reject) => {
            db.run('UPDATE users SET currentQuestId = ?, currentQuestStage = ? WHERE userId = ?', [questId, stageId, userId], function(err) {
                if (err) {
                    console.error('Error updating quest state:', err);
                    return reject(err);
                }
                resolve(this.changes > 0);
            });
        });
    },

    // Clear user's current quest state (e.g., after quest completion)
    async clearUserQuestState(userId) {
        return new Promise((resolve, reject) => {
            db.run('UPDATE users SET currentQuestId = NULL, currentQuestStage = NULL WHERE userId = ?', [userId], function(err) {
                if (err) {
                    console.error('Error clearing quest state:', err);
                    return reject(err);
                }
                resolve(this.changes > 0);
            });
        });
    },

    // Add item to user's inventory
    async addItemToInventory(userId, item) {
        return new Promise(async (resolve, reject) => {
            try {
                const user = await this.getUser(userId);
                if (!user) {
                    await this.initUser(userId); // Ensure user exists
                    user.inventory = [];
                }

                const newInventory = user.inventory || [];
                if (!newInventory.includes(item)) { // Prevent duplicates for simple items
                    newInventory.push(item);
                }
                
                db.run('UPDATE users SET inventory = ? WHERE userId = ?', [JSON.stringify(newInventory), userId], function(err) {
                    if (err) {
                        console.error('Error adding item to inventory:', err);
                        return reject(err);
                    }
                    resolve(this.changes > 0);
                });
            } catch (error) {
                reject(error);
            }
        });
    },

    // Remove item from user's inventory (if needed)
    async removeItemFromInventory(userId, item) {
        return new Promise(async (resolve, reject) => {
            try {
                const user = await this.getUser(userId);
                if (!user || !user.inventory) {
                    return resolve(false); // No inventory to remove from
                }

                const newInventory = user.inventory.filter(i => i !== item);
                
                db.run('UPDATE users SET inventory = ? WHERE userId = ?', [JSON.stringify(newInventory), userId], function(err) {
                    if (err) {
                        console.error('Error removing item from inventory:', err);
                        return reject(err);
                    }
                    resolve(this.changes > 0);
                });
            } catch (error) {
                reject(error);
            }
        });
    }
};
