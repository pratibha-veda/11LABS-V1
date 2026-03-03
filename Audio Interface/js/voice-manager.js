/**
 * Voice Manager Module
 * Handles voice storage, retrieval, and management using localStorage
 */

const VoiceManager = (function () {
    const STORAGE_KEY = 'audio_generator_voices';

    /**
     * Generate a unique ID for voices
     */
    function generateId() {
        return 'voice_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * Get all saved voices from localStorage
     * @returns {Array} Array of voice objects
     */
    function getVoices() {
        try {
            const voices = localStorage.getItem(STORAGE_KEY);
            return voices ? JSON.parse(voices) : [];
        } catch (error) {
            console.error('Error reading voices from localStorage:', error);
            return [];
        }
    }

    /**
     * Save voices array to localStorage
     * @param {Array} voices - Array of voice objects
     */
    function saveVoices(voices) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(voices));
            return true;
        } catch (error) {
            console.error('Error saving voices to localStorage:', error);
            return false;
        }
    }

    /**
     * Add a new voice
     * @param {Object} voiceData - Voice data object
     * @returns {Object|null} The created voice object or null if failed
     */
    function addVoice(voiceData) {
        const voices = getVoices();

        const newVoice = {
            id: generateId(),
            name: voiceData.name?.trim() || '',
            voiceId: voiceData.voiceId?.trim() || '',
            language: voiceData.language?.trim() || '',
            accent: voiceData.accent?.trim() || '',
            gender: voiceData.gender?.trim() || '',
            age: voiceData.age?.trim() || '',
            tone: voiceData.tone?.trim() || '',
            useCase: voiceData.useCase?.trim() || '',
            notes: voiceData.notes?.trim() || '',
            createdAt: Date.now()
        };

        // Validate required fields
        if (!newVoice.name) {
            console.error('Voice name is required');
            return { error: 'Voice name is required' };
        }

        if (!newVoice.voiceId) {
            console.error('Voice ID is required');
            return { error: 'ElevenLabs Voice ID is required' };
        }

        // Check for duplicate voice ID
        const exists = voices.some(v => v.voiceId === newVoice.voiceId);
        if (exists) {
            console.error('A voice with this Voice ID already exists');
            return { error: 'A voice with this Voice ID already exists' };
        }

        voices.push(newVoice);

        if (saveVoices(voices)) {
            return { voice: newVoice };
        }
        return { error: 'Failed to save voice. Please try again.' };
    }

    /**
     * Get a voice by its internal ID
     * @param {string} id - Internal voice ID
     * @returns {Object|null} Voice object or null if not found
     */
    function getVoiceById(id) {
        const voices = getVoices();
        return voices.find(v => v.id === id) || null;
    }

    /**
     * Get a voice by its ElevenLabs Voice ID
     * @param {string} voiceId - ElevenLabs Voice ID
     * @returns {Object|null} Voice object or null if not found
     */
    function getVoiceByVoiceId(voiceId) {
        const voices = getVoices();
        return voices.find(v => v.voiceId === voiceId) || null;
    }

    /**
     * Update an existing voice
     * @param {string} id - Internal voice ID
     * @param {Object} updates - Object containing fields to update
     * @returns {Object|null} Updated voice object or null if failed
     */
    function updateVoice(id, updates) {
        const voices = getVoices();
        const index = voices.findIndex(v => v.id === id);

        if (index === -1) {
            console.error('Voice not found');
            return null;
        }

        // Merge updates
        voices[index] = {
            ...voices[index],
            ...updates,
            id: voices[index].id, // Preserve original ID
            createdAt: voices[index].createdAt // Preserve creation date
        };

        if (saveVoices(voices)) {
            return voices[index];
        }
        return null;
    }

    /**
     * Delete a voice by its internal ID
     * @param {string} id - Internal voice ID
     * @returns {boolean} True if deleted successfully
     */
    function deleteVoice(id) {
        const voices = getVoices();
        const filteredVoices = voices.filter(v => v.id !== id);

        if (filteredVoices.length === voices.length) {
            console.error('Voice not found');
            return false;
        }

        return saveVoices(filteredVoices);
    }

    /**
     * Clear all saved voices
     * @returns {boolean} True if cleared successfully
     */
    function clearAllVoices() {
        try {
            localStorage.removeItem(STORAGE_KEY);
            return true;
        } catch (error) {
            console.error('Error clearing voices:', error);
            return false;
        }
    }

    /**
     * Populate a select element with voices
     * @param {HTMLSelectElement} selectElement - The select element to populate
     * @param {string} selectedId - Optional ID of voice to select
     */
    function populateSelect(selectElement, selectedId = '') {
        const voices = getVoices();

        // Clear existing options except the first placeholder
        while (selectElement.options.length > 1) {
            selectElement.remove(1);
        }

        // Add voice options
        voices.forEach(voice => {
            const option = document.createElement('option');
            option.value = voice.id;
            option.textContent = voice.name;
            if (voice.language) {
                option.textContent += ` (${voice.language})`;
            }
            if (voice.id === selectedId) {
                option.selected = true;
            }
            selectElement.appendChild(option);
        });
    }

    /**
     * Export voices as JSON string
     * @returns {string} JSON string of all voices
     */
    function exportVoices() {
        return JSON.stringify(getVoices(), null, 2);
    }

    /**
     * Import voices from JSON string
     * @param {string} jsonString - JSON string containing voices array
     * @param {boolean} merge - If true, merge with existing voices; if false, replace
     * @returns {boolean} True if imported successfully
     */
    function importVoices(jsonString, merge = true) {
        try {
            const importedVoices = JSON.parse(jsonString);

            if (!Array.isArray(importedVoices)) {
                console.error('Invalid voices data format');
                return false;
            }

            if (merge) {
                const existingVoices = getVoices();
                const existingVoiceIds = new Set(existingVoices.map(v => v.voiceId));

                const newVoices = importedVoices.filter(v => !existingVoiceIds.has(v.voiceId));
                return saveVoices([...existingVoices, ...newVoices]);
            } else {
                return saveVoices(importedVoices);
            }
        } catch (error) {
            console.error('Error importing voices:', error);
            return false;
        }
    }

    // Public API
    return {
        getVoices,
        addVoice,
        getVoiceById,
        getVoiceByVoiceId,
        updateVoice,
        deleteVoice,
        clearAllVoices,
        populateSelect,
        exportVoices,
        importVoices
    };
})();

// Make available globally
window.VoiceManager = VoiceManager;
