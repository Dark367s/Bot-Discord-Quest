require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('./config/config.json');
const db = require('./utils/db'); // Initialize the database

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent, // Needed if you want to read message content (e.g., for prefixes)
    ],
});

client.commands = new Collection();
client.db = db; // Attach the database to the client object

// Load commands
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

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
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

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
client.quests = new Collection();
const questsPath = path.join(__dirname, 'quests');
const questFiles = fs.readdirSync(questsPath).filter(file => file.endsWith('.json'));

for (const file of questFiles) {
    const filePath = path.join(questsPath, file);
    try {
        const quest = require(filePath);
        if (quest.id && quest.name && quest.stages) {
            client.quests.set(quest.id, quest);
        } else {
            console.warn(`[WARNING] Quest file ${file} is missing required 'id', 'name', or 'stages' properties.`);
        }
    } catch (error) {
        console.error(`[ERROR] Failed to load quest file ${file}:`, error);
    }
}


client.login(process.env.DISCORD_TOKEN);
