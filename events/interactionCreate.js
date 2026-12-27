const { Events, MessageFlags } = require('discord.js');

module.exports = {
    name: Events.InteractionCreate,
    async execute(interaction, client) {
        if (!interaction.isChatInputCommand()) return;

        const command = client.commands.get(interaction.commandName);

        if (!command) {
            console.error(`[ERROR] No command matching ${interaction.commandName} was found.`);
            return;
        }

        try {
            await command.execute(interaction, client);
        } catch (error) {
            console.error(`[ERROR] Error executing /${interaction.commandName}:`, error);
            const errorPayload = {
                content: 'There was an error while executing this command!',
                flags: MessageFlags.Ephemeral,
            };

            try {
                if (interaction.deferred || interaction.replied) {
                    await interaction.followUp(errorPayload);
                } else {
                    await interaction.reply(errorPayload);
                }
            } catch (replyError) {
                console.error('[ERROR] Failed to send error response:', replyError);
            }
        }
    },
};
