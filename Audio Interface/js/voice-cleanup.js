/**
 * Voice Cleanup Utility
 * Removes voices from ElevenLabs account that are not in the local library
 */

const VoiceCleanup = (function () {
    /**
     * Get all voice IDs from the local library
     * @returns {Set<string>} Set of local voice IDs
     */
    function getLocalVoiceIds() {
        const localVoices = VoiceManager.getVoices();
        return new Set(localVoices.map(v => v.voiceId));
    }

    /**
     * Find voices in ElevenLabs account that are not in the local library
     * @returns {Promise<Array>} Array of voices to be removed
     */
    async function findVoicesToRemove() {
        const localVoiceIds = getLocalVoiceIds();
        const elevenLabsVoices = await ElevenLabsAPI.getVoices();

        // Filter to only voices that can be deleted (user-created/cloned voices)
        // Pre-made voices have category 'premade' and cannot be deleted
        const removableVoices = elevenLabsVoices.filter(voice => {
            // Check if this voice is NOT in local library
            const notInLocal = !localVoiceIds.has(voice.voice_id);

            // Only include voices that can be deleted (not premade)
            // Voices you own don't have 'premade' category
            const canDelete = voice.category !== 'premade';

            return notInLocal && canDelete;
        });

        return removableVoices;
    }

    /**
     * Preview which voices would be removed (dry run)
     * @returns {Promise<Object>} Summary of voices that would be removed
     */
    async function previewCleanup() {
        console.log('🔍 Scanning ElevenLabs account...');

        const localVoiceIds = getLocalVoiceIds();
        const elevenLabsVoices = await ElevenLabsAPI.getVoices();

        const inLocal = [];
        const notInLocal = [];
        const premade = [];

        elevenLabsVoices.forEach(voice => {
            if (localVoiceIds.has(voice.voice_id)) {
                inLocal.push(voice);
            } else if (voice.category === 'premade') {
                premade.push(voice);
            } else {
                notInLocal.push(voice);
            }
        });

        console.log('\n📊 Voice Analysis:');
        console.log(`   ✅ In local library: ${inLocal.length}`);
        console.log(`   ❌ Not in local (will be deleted): ${notInLocal.length}`);
        console.log(`   🔒 Premade (cannot delete): ${premade.length}`);

        if (notInLocal.length > 0) {
            console.log('\n🗑️ Voices to be deleted:');
            notInLocal.forEach((voice, i) => {
                console.log(`   ${i + 1}. ${voice.name} (${voice.voice_id})`);
            });
        }

        return {
            inLocal,
            notInLocal,
            premade,
            summary: {
                total: elevenLabsVoices.length,
                inLocalCount: inLocal.length,
                toDeleteCount: notInLocal.length,
                premadeCount: premade.length
            }
        };
    }

    /**
     * Remove voices from ElevenLabs that are not in local library
     * @param {boolean} dryRun - If true, only preview without actually deleting
     * @returns {Promise<Object>} Results of the cleanup operation
     */
    async function cleanupVoices(dryRun = false) {
        console.log(dryRun ? '🔍 DRY RUN - Preview only' : '🚀 Starting voice cleanup...');

        const voicesToRemove = await findVoicesToRemove();

        if (voicesToRemove.length === 0) {
            console.log('✅ No voices to remove. All ElevenLabs voices are in your local library.');
            return {
                success: true,
                message: 'No voices to remove',
                deleted: [],
                failed: []
            };
        }

        console.log(`\n📋 Found ${voicesToRemove.length} voice(s) to remove:`);
        voicesToRemove.forEach((voice, i) => {
            console.log(`   ${i + 1}. ${voice.name} (${voice.voice_id})`);
        });

        if (dryRun) {
            console.log('\n⚠️ DRY RUN - No voices were deleted. Run cleanupVoices(false) to delete.');
            return {
                success: true,
                message: 'Dry run complete',
                wouldDelete: voicesToRemove.map(v => ({ name: v.name, voiceId: v.voice_id }))
            };
        }

        // Actually delete the voices
        console.log('\n🗑️ Deleting voices...');
        const results = {
            deleted: [],
            failed: []
        };

        for (const voice of voicesToRemove) {
            console.log(`   Deleting: ${voice.name}...`);
            const result = await ElevenLabsAPI.deleteVoice(voice.voice_id);

            if (result.success) {
                console.log(`   ✅ Deleted: ${voice.name}`);
                results.deleted.push({ name: voice.name, voiceId: voice.voice_id });
            } else {
                console.log(`   ❌ Failed: ${voice.name} - ${result.error}`);
                results.failed.push({ name: voice.name, voiceId: voice.voice_id, error: result.error });
            }

            // Small delay between deletions to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 500));
        }

        console.log('\n📊 Cleanup Summary:');
        console.log(`   ✅ Deleted: ${results.deleted.length}`);
        console.log(`   ❌ Failed: ${results.failed.length}`);

        return {
            success: results.failed.length === 0,
            message: `Deleted ${results.deleted.length} voices, ${results.failed.length} failed`,
            deleted: results.deleted,
            failed: results.failed
        };
    }

    /**
     * Interactive cleanup with confirmation
     * Opens a confirmation dialog before deleting
     */
    async function interactiveCleanup() {
        const preview = await previewCleanup();

        if (preview.notInLocal.length === 0) {
            alert('✅ No voices to remove!\n\nAll voices in your ElevenLabs account are already in your local library.');
            return;
        }

        const voiceList = preview.notInLocal.map(v => `• ${v.name}`).join('\n');
        const confirmed = confirm(
            `⚠️ WARNING: This action cannot be undone!\n\n` +
            `The following ${preview.notInLocal.length} voice(s) will be PERMANENTLY deleted from your ElevenLabs account:\n\n` +
            `${voiceList}\n\n` +
            `Do you want to proceed?`
        );

        if (confirmed) {
            const results = await cleanupVoices(false);

            if (results.failed.length === 0) {
                alert(`✅ Cleanup complete!\n\n${results.deleted.length} voice(s) deleted successfully.`);
            } else {
                alert(
                    `⚠️ Cleanup completed with some errors.\n\n` +
                    `✅ Deleted: ${results.deleted.length}\n` +
                    `❌ Failed: ${results.failed.length}`
                );
            }

            return results;
        } else {
            console.log('❌ Cleanup cancelled by user.');
            return { cancelled: true };
        }
    }

    // Public API
    return {
        getLocalVoiceIds,
        findVoicesToRemove,
        previewCleanup,
        cleanupVoices,
        interactiveCleanup
    };
})();

// Make available globally
window.VoiceCleanup = VoiceCleanup;

// Usage instructions logged on load
console.log('🎤 VoiceCleanup utility loaded!');
console.log('   - VoiceCleanup.previewCleanup() - Preview which voices will be deleted');
console.log('   - VoiceCleanup.cleanupVoices(true) - Dry run (no actual deletion)');
console.log('   - VoiceCleanup.cleanupVoices(false) - Actually delete voices');
console.log('   - VoiceCleanup.interactiveCleanup() - Interactive mode with confirmation');
