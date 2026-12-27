const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const config = require('../config/config.json');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('inventory')
        .setDescription('Displays your current inventory.'),
    async execute(interaction, client) {
        const userId = interaction.user.id;

        try {
            const user = await client.db.getUser(userId);

            if (!user || !Array.isArray(user.inventory) || user.inventory.length === 0) {
                return interaction.reply({
                    content: 'Your inventory is empty!',
                    flags: MessageFlags.Ephemeral,
                });
            }

            const inventoryList = user.inventory.map((item) => `- ${item}`).join('\n');

            const inventoryEmbed = new EmbedBuilder()
                .setColor(config.embedColor)
                .setTitle(`${interaction.user.username}'s Inventory`)
                .setDescription(inventoryList)
                .setTimestamp()
                .setFooter({ text: 'Bot Quest' });

            await interaction.reply({ embeds: [inventoryEmbed], flags: MessageFlags.Ephemeral });
        } catch (error) {
            console.error('[ERROR] Error fetching inventory:', error);
            await interaction.reply({
                content: 'An error occurred while fetching your inventory. Please try again later.',
                flags: MessageFlags.Ephemeral,
            });
        }
    },
};
