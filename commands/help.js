const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const config = require('../config/config.json');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Displays a list of all available commands.'),
    async execute(interaction, client) {
        const commands = client.commands;
        const helpEmbed = new EmbedBuilder()
            .setColor(config.embedColor)
            .setTitle('Bot Quest Commands')
            .setDescription("Here's a list of all available commands for Bot Quest:")
            .setTimestamp()
            .setFooter({ text: 'Bot Quest' });

        commands.forEach((command) => {
            helpEmbed.addFields({
                name: `\`/${command.data.name}\``,
                value: command.data.description,
                inline: false,
            });
        });

        await interaction.reply({ embeds: [helpEmbed], flags: MessageFlags.Ephemeral });
    },
};
