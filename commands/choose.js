const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const config = require('../config/config.json');
const { sendQuestStage } = require('../utils/questHelper');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('choose')
        .setDescription('Make a choice during your current quest.')
        .addIntegerOption((option) =>
            option
                .setName('choice')
                .setDescription('The number of the choice you want to make.')
                .setRequired(true)
                .setMinValue(1)
        ),
    async execute(interaction, client) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const userId = interaction.user.id;
        const choiceNumber = interaction.options.getInteger('choice');

        const user = await client.db.getUser(userId);
        if (!user || !user.currentQuestId) {
            return interaction.editReply({
                content: 'You are not currently on a quest! Start one with `/startquest`.',
            });
        }

        const quest = client.quests.get(user.currentQuestId);
        if (!quest) {
            await client.db.clearUserQuestState(userId);
            return interaction.editReply({
                content: 'Your current quest is no longer available. Your progress has been reset. Try `/startquest` again.',
            });
        }

        const currentStage = quest.stages ? quest.stages[user.currentQuestStage] : null;
        if (!currentStage || !Array.isArray(currentStage.choices) || currentStage.choices.length === 0) {
            await client.db.clearUserQuestState(userId);
            return interaction.editReply({
                content: 'This quest stage has no available choices. Use `/startquest` to begin a new quest.',
            });
        }

        if (choiceNumber < 1 || choiceNumber > currentStage.choices.length) {
            return interaction.editReply({
                content: `Invalid choice. Please choose a number between 1 and ${currentStage.choices.length}.`,
            });
        }

        const chosenOption = currentStage.choices[choiceNumber - 1];

        // Handle item rewards
        let rewardItems = [];
        if (chosenOption.rewards && Array.isArray(chosenOption.rewards.items) && chosenOption.rewards.items.length > 0) {
            rewardItems = chosenOption.rewards.items;
            for (const item of rewardItems) {
                await client.db.addItemToInventory(userId, item);
            }
        }

        // Move to next stage or conclude quest
        if (chosenOption.nextStage) {
            await sendQuestStage(interaction, client, userId, user.currentQuestId, chosenOption.nextStage);
        } else {
            await client.db.clearUserQuestState(userId);
            const embed = new EmbedBuilder()
                .setColor(config.embedColor)
                .setTitle(`${quest.name} — Quest Concluded!`)
                .setDescription(`${chosenOption.text}\n\nYour adventure concludes here. Congratulations!`)
                .setTimestamp()
                .setFooter({ text: 'Bot Quest' });
            await interaction.editReply({ embeds: [embed] });
        }

        if (rewardItems.length > 0) {
            await interaction.followUp({
                content: `You found: ${rewardItems.join(', ')}!`,
                flags: MessageFlags.Ephemeral,
            });
        }
    },
};
