const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const config = require('../config/config.json');
const { sendQuestStage } = require('../utils/questHelper');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('startquest')
        .setDescription('Starts a new adventure quest.')
        .addStringOption((option) =>
            option
                .setName('questid')
                .setDescription(`The ID of the quest to start (defaults to ${config.defaultQuestId}).`)
                .setRequired(false)
        )
        .addBooleanOption((option) =>
            option
                .setName('restart')
                .setDescription('Set to true to abandon your current quest and start over.')
                .setRequired(false)
        ),
    async execute(interaction, client) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const userId = interaction.user.id;
        const questId = interaction.options.getString('questid') || config.defaultQuestId;
        const restart = interaction.options.getBoolean('restart') || false;
        const quest = client.quests.get(questId);

        if (!quest) {
            return interaction.editReply({ content: `Quest with ID \`${questId}\` not found.` });
        }

        const currentUserQuest = await client.db.getUser(userId);
        if (currentUserQuest && currentUserQuest.currentQuestId && !restart) {
            return interaction.editReply({
                content:
                    `You are currently on the quest **${currentUserQuest.currentQuestId}**, Stage **${currentUserQuest.currentQuestStage}**.\n` +
                    `Starting a new quest will reset your current progress. ` +
                    `Use \`/startquest questid:${questId} restart:true\` to restart, or continue with \`/choose\`.`,
            });
        }

        await client.db.initUser(userId);
        await sendQuestStage(interaction, client, userId, questId, 'start');
    },
};
