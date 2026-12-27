require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');
const db = require('./utils/db');

if (!process.env.DISCORD_TOKEN) {
    console.error('[ERROR] DISCORD_TOKEN is missing. Please set it in your .env file.');
    process.exit(1);
}

const client = new Client({
    intents: [GatewayIntentBits.Guilds],
});

client.commands = new Collection();
client.quests = new Collection();
client.db = db;

// Load commands
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter((file) => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
    } else {
        console.warn(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
    }
}

// Load events
const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter((file) => file.endsWith('.js'));

for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const event = require(filePath);
    if (event.once) {
        client.once(event.name, (...args) => event.execute(...args, client));
    } else {
        client.on(event.name, (...args) => event.execute(...args, client));
    }
}

// Load quests
const questsPath = path.join(__dirname, 'quests');
const questFiles = fs.readdirSync(questsPath).filter((file) => file.endsWith('.json'));

for (const file of questFiles) {
    const filePath = path.join(questsPath, file);
    try {
        const raw = fs.readFileSync(filePath, 'utf8');
        const quest = JSON.parse(raw);
        if (quest.id && quest.name && quest.stages) {
            client.quests.set(quest.id, quest);
        } else {
            console.warn(`[WARNING] Quest file ${file} is missing required "id", "name", or "stages" properties.`);
        }
    } catch (error) {
        console.error(`[ERROR] Failed to load quest file ${file}:`, error);
    }
}

// Graceful shutdown
async function shutdown(signal) {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    try {
        await client.destroy();
        await db.close();
    } catch (error) {
        console.error('[ERROR] Error during shutdown:', error);
    }
    process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (error) => {
    console.error('[ERROR] Unhandled promise rejection:', error);
});

client.login(process.env.DISCORD_TOKEN);
