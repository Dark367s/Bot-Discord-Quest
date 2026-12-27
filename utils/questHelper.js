const { EmbedBuilder } = require('discord.js');
const config = require('../config/config.json');

/**
 * Updates the user's quest state and edits the deferred interaction reply
 * with the formatted quest stage embed.
 */
async function sendQuestStage(interaction, client, userId, questId, stageId) {
    const quest = client.quests.get(questId);
    if (!quest) {
        return interaction.editReply({ content: `Quest with ID \`${questId}\` not found.` });
    }

    const stage = quest.stages ? quest.stages[stageId] : null;
    if (!stage) {
        await client.db.clearUserQuestState(userId);
        return interaction.editReply({
            content: 'You have completed this quest or reached an unknown stage. Use `/startquest` to start a new adventure.',
        });
    }

    const embed = new EmbedBuilder()
        .setColor(config.embedColor)
        .setTitle(`${quest.name} — ${stageId}`)
        .setDescription(stage.description)
        .setTimestamp()
        .setFooter({ text: 'Bot Quest' });

    if (Array.isArray(stage.choices) && stage.choices.length > 0) {
        await client.db.updateUserQuestState(userId, questId, stageId);
        const choicesText = stage.choices
            .map((choice, index) => `${index + 1}. ${choice.text}`)
            .join('\n');
        embed.addFields({
            name: 'Your Choices (use `/choose <number>`)',
            value: choicesText,
        });
    } else {
        await client.db.clearUserQuestState(userId);
        embed.addFields({
            name: 'End of Path',
            value: 'This path has concluded. You can start a new quest anytime with `/startquest`.',
        });
    }

    return interaction.editReply({ embeds: [embed] });
}

module.exports = { sendQuestStage };
