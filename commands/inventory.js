const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const config = require('../config/config.json');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('inventory')
        .setDescription('Displays your current inventory.'),
    async execute(interaction, client) {
        const userId = interaction.user.id;

        try {
            const user = await client.db.getUser(userId);

            if (!user || !user.inventory || user.inventory.length === 0) {
                return interaction.reply({ content: 'Your inventory is empty!', ephemeral: true });
            }

            const inventoryList = user.inventory.map(item => `- ${item}`).join('\n');

            const inventoryEmbed = new EmbedBuilder()
                .setColor(config.embedColor)
                .setTitle(`${interaction.user.username}'s Inventory`)
                .setDescription(inventoryList)
                .setTimestamp()
                .setFooter({ text: 'Bot Quest' });

            await interaction.reply({ embeds: [inventoryEmbed], ephemeral: true });

        } catch (error) {
            console.error('Error fetching inventory:', error);
            await interaction.reply({ content: 'An error occurred while fetching your inventory. Please try again later.', ephemeral: true });
        }
    },
};
