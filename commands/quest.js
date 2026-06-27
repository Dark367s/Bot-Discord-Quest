const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const config = require('../config/config.json');

async function sendQuestStage(interaction, client, userId, questId, stageId) {
    const quest = client.quests.get(questId);
    if (!quest) {
        return interaction.reply({ content: 'Quest not found!', ephemeral: true });
    }

    const stage = quest.stages[stageId];
    if (!stage) {
        // This might happen if the quest is completed or an invalid stageId
        return interaction.reply({ content: 'You have completed this quest or reached an unknown stage!', ephemeral: true });
    }

    // Save current user state
    await client.db.updateUserQuestState(userId, questId, stageId);

    const embed = new EmbedBuilder()
        .setColor(config.embedColor)
        .setTitle(`**${quest.name} - Stage ${stageId}**`)
        .setDescription(stage.description)
        .setTimestamp()
        .setFooter({ text: 'Bot Quest' });

    if (stage.choices && stage.choices.length > 0) {
        const choicesText = stage.choices.map((choice, index) => `${index + 1}. ${choice.text}`).join('\n');
        embed.addFields({ name: 'Your Choices:', value: choicesText });
    } else {
        embed.addFields({ name: 'End of Path', value: 'This path has concluded. You can start a new quest anytime with `/startquest`.' });
        // Also clear the user's quest state if it's the end of the path without choices
        await client.db.clearUserQuestState(userId);
    }

    await interaction.editReply({ embeds: [embed] });
}


module.exports = {
    data: new SlashCommandBuilder()
        .setName('startquest')
        .setDescription('Starts a new adventure quest.')
        .addStringOption(option =>
            option.setName('questid')
                .setDescription('The ID of the quest to start (defaults to exampleQuest).')
                .setRequired(false))
        .setName('choose')
        .setDescription('Make a choice during your current quest.')
        .addIntegerOption(option =>
            option.setName('choice')
                .setDescription('The number of the choice you want to make.')
                .setRequired(true)),
    async execute(interaction, client) {
        const userId = interaction.user.id;
        const commandName = interaction.commandName;

        if (commandName === 'startquest') {
            await interaction.deferReply({ ephemeral: true }); // Defer the reply for /startquest

            const questId = interaction.options.getString('questid') || config.defaultQuestId;
            const quest = client.quests.get(questId);

            if (!quest) {
                return interaction.editReply({ content: `Quest with ID '${questId}' not found.`, ephemeral: true });
            }

            // Check if user is already on a quest
            const currentUserQuest = await client.db.getUser(userId);
            if (currentUserQuest && currentUserQuest.currentQuestId) {
                // Option to restart or continue
                await interaction.editReply({
                    content: `You are currently on the quest: **${currentUserQuest.currentQuestId}**, Stage **${currentUserQuest.currentQuestStage}**.\n` +
                             `Starting a new quest will reset your current progress. Do you want to **restart** with a new quest? ` +
                             `Use \`/startquest questid:${questId}\` again if you are sure.`,
                    ephemeral: true
                });
                return;
            }

            // Start the new quest
            await client.db.initUser(userId); // Ensure user exists
            await sendQuestStage(interaction, client, userId, questId, 'start');


        } else if (commandName === 'choose') {
            await interaction.deferReply({ ephemeral: true }); // Defer the reply for /choose

            const choiceNumber = interaction.options.getInteger('choice');
            if (choiceNumber === null) {
                return interaction.editReply({ content: 'Please provide a valid choice number.', ephemeral: true });
            }

            const user = await client.db.getUser(userId);
            if (!user || !user.currentQuestId) {
                return interaction.editReply({ content: 'You are not currently on a quest! Start one with `/startquest`.', ephemeral: true });
            }

            const quest = client.quests.get(user.currentQuestId);
            if (!quest) {
                // This shouldn't happen if state is consistent
                await client.db.clearUserQuestState(userId);
                return interaction.editReply({ content: 'Your current quest seems to be invalid. Starting over. Try `/startquest` again.', ephemeral: true });
            }

            const currentStage = quest.stages[user.currentQuestStage];
            if (!currentStage || !currentStage.choices || choiceNumber < 1 || choiceNumber > currentStage.choices.length) {
                return interaction.editReply({ content: `Invalid choice. Please choose a number between 1 and ${currentStage.choices.length}.`, ephemeral: true });
            }

            const chosenOption = currentStage.choices[choiceNumber - 1];

            // Handle rewards (items)
            if (chosenOption.rewards && chosenOption.rewards.items && chosenOption.rewards.items.length > 0) {
                for (const item of chosenOption.rewards.items) {
                    await client.db.addItemToInventory(userId, item);
                }
                interaction.followUp({ content: `You found: ${chosenOption.rewards.items.join(', ')}!`, ephemeral: true });
            }

            // Move to next stage or end quest
            if (chosenOption.nextStage) {
                await sendQuestStage(interaction, client, userId, user.currentQuestId, chosenOption.nextStage);
            } else {
                // Quest path ends
                await client.db.clearUserQuestState(userId);
                const embed = new EmbedBuilder()
                    .setColor(config.embedColor)
                    .setTitle(`**${quest.name} - Quest Concluded!**`)
                    .setDescription(chosenOption.text + '\n\nYour adventure concludes here. Congratulations!')
                    .setTimestamp()
                    .setFooter({ text: 'Bot Quest' });
                await interaction.editReply({ embeds: [embed] });
            }
        }
    },
};
