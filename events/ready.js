const { Events } = require('discord.js');
const config = require('../config/config.json');

module.exports = {
    name: Events.ClientReady,
    once: true,
    async execute(client) {
        console.log(`Bot Quest is online! Logged in as ${client.user.tag}`);

        // Register slash commands globally or for a specific guild
        const commands = client.commands.map(command => command.data.toJSON());

        try {
            if (process.env.GUILD_ID) {
                const guild = await client.guilds.fetch(process.env.GUILD_ID);
                if (guild) {
                    await guild.commands.set(commands);
                    console.log(`Registered ${commands.length} slash commands in guild ${guild.name} (${guild.id}).`);
                } else {
                    console.error(`Guild with ID ${process.env.GUILD_ID} not found.`);
                }
            } else {
                await client.application.commands.set(commands);
                console.log(`Registered ${commands.length} global slash commands.`);
            }
        } catch (error) {
            console.error('Failed to register slash commands:', error);
        }
    },
};
