/**
 * ElevenLabs API Module
 * Handles API communication with ElevenLabs Text-to-Speech service
 */

const ElevenLabsAPI = (function () {
    const API_KEY_STORAGE = 'elevenlabs_api_key';
    const BASE_URL = 'https://api.elevenlabs.io/v1';

    /**
     * Language to ISO 639-1 code mapping for ElevenLabs API
     * The language_code parameter enforces pronunciation rules
     */
    const LANGUAGE_CODES = {
        'hindi': 'hi',
        'hindi (native)': 'hi',
        'english': 'en',
        'english (us)': 'en',
        'english (uk)': 'en',
        'english (au)': 'en',
        'spanish': 'es',
        'spanish (mexico)': 'es',
        'french': 'fr',
        'german': 'de',
        'italian': 'it',
        'portuguese': 'pt',
        'portuguese (br)': 'pt',
        'dutch': 'nl',
        'polish': 'pl',
        'russian': 'ru',
        'japanese': 'ja',
        'chinese': 'zh',
        'korean': 'ko',
        'arabic': 'ar',
        'turkish': 'tr',
        'vietnamese': 'vi',
        'thai': 'th',
        'indonesian': 'id',
        'swedish': 'sv',
        'norwegian': 'no',
        'danish': 'da',
        'finnish': 'fi',
        'greek': 'el',
        'hebrew': 'he'
    };

    /**
     * Get ISO language code from language name
     * @param {string} language - The language name
     * @returns {string|undefined} ISO 639-1 code or undefined
     */
    function getLanguageCode(language) {
        if (!language) return undefined;
        return LANGUAGE_CODES[language.toLowerCase()] || undefined;
    }

    /**
     * Save API key to localStorage
     * @param {string} apiKey - The API key to save
     */
    function saveApiKey(apiKey) {
        try {
            localStorage.setItem(API_KEY_STORAGE, apiKey.trim());
            return true;
        } catch (error) {
            console.error('Error saving API key:', error);
            return false;
        }
    }

    /**
     * Get API key from localStorage
     * @returns {string|null} The saved API key or null
     */
    function getApiKey() {
        try {
            return localStorage.getItem(API_KEY_STORAGE);
        } catch (error) {
            console.error('Error reading API key:', error);
            return null;
        }
    }

    /**
     * Remove API key from localStorage
     */
    function clearApiKey() {
        try {
            localStorage.removeItem(API_KEY_STORAGE);
            return true;
        } catch (error) {
            console.error('Error clearing API key:', error);
            return false;
        }
    }

    /**
     * Check if API key is configured
     * @returns {boolean} True if API key exists
     */
    function isConfigured() {
        const key = getApiKey();
        return key !== null && key.length > 0;
    }

    /**
     * Validate API key by making a test request
     * @returns {Promise<Object>} Object with valid boolean and user info if valid
     */
    async function validateApiKey() {
        const apiKey = getApiKey();

        if (!apiKey) {
            return { valid: false, error: 'No API key configured' };
        }

        try {
            const response = await fetch(`${BASE_URL}/user`, {
                method: 'GET',
                headers: {
                    'xi-api-key': apiKey
                }
            });

            if (response.ok) {
                const data = await response.json();
                return {
                    valid: true,
                    user: data,
                    charactersRemaining: data.subscription?.character_count
                };
            } else if (response.status === 401) {
                return { valid: false, error: 'Invalid API key' };
            } else {
                return { valid: false, error: `API error: ${response.status}` };
            }
        } catch (error) {
            console.error('Error validating API key:', error);
            return { valid: false, error: 'Network error. Please check your connection.' };
        }
    }

    /**
     * Get available voices from ElevenLabs
     * @returns {Promise<Array>} Array of voice objects
     */
    async function getVoices() {
        const apiKey = getApiKey();

        if (!apiKey) {
            throw new Error('API key not configured');
        }

        try {
            const response = await fetch(`${BASE_URL}/voices`, {
                method: 'GET',
                headers: {
                    'xi-api-key': apiKey
                }
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch voices: ${response.status}`);
            }

            const data = await response.json();
            return data.voices || [];
        } catch (error) {
            console.error('Error fetching voices:', error);
            throw error;
        }
    }

    /**
     * Delete a voice from ElevenLabs account
     * WARNING: This is a permanent action and cannot be undone!
     * Note: Only voices you own (cloned/created) can be deleted.
     * Pre-made voices and shared voices from the library cannot be deleted.
     * @param {string} voiceId - The ElevenLabs Voice ID to delete
     * @returns {Promise<Object>} Result object with success boolean and message
     */
    async function deleteVoice(voiceId) {
        const apiKey = getApiKey();

        if (!apiKey) {
            return { success: false, error: 'API key not configured' };
        }

        if (!voiceId) {
            return { success: false, error: 'Voice ID is required' };
        }

        try {
            const response = await fetch(`${BASE_URL}/voices/${voiceId}`, {
                method: 'DELETE',
                headers: {
                    'xi-api-key': apiKey
                }
            });

            if (response.ok) {
                const data = await response.json();
                return {
                    success: true,
                    message: 'Voice deleted from ElevenLabs account',
                    data: data
                };
            } else if (response.status === 404) {
                // Voice not found - might be a shared voice or already deleted
                return {
                    success: false,
                    error: 'Voice not found on ElevenLabs. It may be a shared voice or already deleted.',
                    notFound: true
                };
            } else if (response.status === 401) {
                return {
                    success: false,
                    error: 'Invalid API key. Please check your settings.'
                };
            } else if (response.status === 403) {
                // Forbidden - trying to delete a voice you don't own
                return {
                    success: false,
                    error: 'Cannot delete this voice. You can only delete voices you own (cloned/created voices).',
                    forbidden: true
                };
            } else {
                const errorData = await response.json().catch(() => ({}));
                return {
                    success: false,
                    error: errorData.detail?.message || errorData.detail || `API error: ${response.status}`
                };
            }
        } catch (error) {
            console.error('Error deleting voice from ElevenLabs:', error);
            return {
                success: false,
                error: 'Network error. Please check your connection.'
            };
        }
    }

    /**
     * Emotion-to-Settings mapping
     * Maps emotional tones to stability and style values that audibly affect the voice
     * @param {string} emotion - The emotion name
     * @returns {Object} Settings object with stability and style values
     */
    function getEmotionSettings(emotion) {
        const presets = {
            'Neutral': { stability: 0.5, style: 0.0, description: 'Balanced, conversational tone' },
            'Calm': { stability: 0.85, style: 0.1, description: 'Soothing, meditative delivery' },
            'Devotional': { stability: 0.7, style: 0.35, description: 'Reverent, spiritual tone' },
            'Warm': { stability: 0.6, style: 0.4, description: 'Friendly, approachable voice' },
            'Energetic': { stability: 0.3, style: 0.75, description: 'Excited, dynamic delivery' },
            'Aggressive': { stability: 0.2, style: 0.9, description: 'Intense, powerful tone' },
            'Sad': { stability: 0.75, style: 0.5, description: 'Melancholic, subdued voice' },
            'Regal': { stability: 0.8, style: 0.6, description: 'Authoritative, commanding presence' }
        };
        return presets[emotion] || presets['Neutral'];
    }

    /**
     * Detect if text contains non-Latin scripts (Hindi, Arabic, etc.)
     * @param {string} text - The text to analyze
     * @returns {Object} Object with detected scripts
     */
    function detectScriptType(text) {
        const devanagari = /[\u0900-\u097F]/;  // Hindi, Sanskrit
        const arabic = /[\u0600-\u06FF]/;       // Arabic, Urdu
        const chinese = /[\u4E00-\u9FFF]/;      // Chinese
        const japanese = /[\u3040-\u309F\u30A0-\u30FF]/; // Japanese
        const korean = /[\uAC00-\uD7AF]/;       // Korean
        const cyrillic = /[\u0400-\u04FF]/;     // Russian, etc.

        return {
            hasDevanagari: devanagari.test(text),
            hasArabic: arabic.test(text),
            hasChinese: chinese.test(text),
            hasJapanese: japanese.test(text),
            hasKorean: korean.test(text),
            hasCyrillic: cyrillic.test(text),
            isNonLatin: devanagari.test(text) || arabic.test(text) || chinese.test(text) ||
                japanese.test(text) || korean.test(text) || cyrillic.test(text)
        };
    }

    /**
     * Check if voice language matches script type
     * @param {string} voiceLanguage - The voice's language
     * @param {string} text - The script text
     * @returns {Object} Mismatch info
     */
    function checkLanguageMismatch(voiceLanguage, text) {
        const scriptInfo = detectScriptType(text);
        const voiceLang = voiceLanguage?.toLowerCase() || '';

        // Check for Hindi voice with non-Hindi text
        if (voiceLang.includes('hindi') && !scriptInfo.hasDevanagari && text.trim().length > 20) {
            return {
                mismatch: true,
                warning: 'You selected a Hindi voice but the script appears to be in English. The audio will be spoken in Hindi-accented English.'
            };
        }

        // Check for English voice with Hindi text
        if ((voiceLang.includes('english') || voiceLang === '') && scriptInfo.hasDevanagari) {
            return {
                mismatch: true,
                warning: 'Your script contains Hindi text but you selected an English voice. Consider using a Hindi voice for proper pronunciation.'
            };
        }

        return { mismatch: false, warning: null };
    }

    /**
     * Generate speech from text using ElevenLabs TTS
     * @param {Object} options - Generation options
     * @param {string} options.voiceId - ElevenLabs Voice ID
     * @param {string} options.text - Text to convert to speech
     * @param {string} options.language - Voice language (for model selection)
     * @param {number} options.stability - Voice stability (0-1)
     * @param {number} options.similarityBoost - Similarity boost (0-1)
     * @param {number} options.style - Style exaggeration (0-1)
     * @param {boolean} options.speakerBoost - Enable speaker boost
     * @param {number} options.speed - Speech speed multiplier
     * @param {function} options.onProgress - Optional progress callback
     * @returns {Promise<Blob>} Audio blob
     */
    async function generateSpeech(options) {
        const apiKey = getApiKey();

        if (!apiKey) {
            throw new Error('API key not configured');
        }

        const {
            voiceId,
            text,
            language = '',
            stability = 0.5,
            similarityBoost = 0.75,
            style = 0,
            speakerBoost = true,
            speed = 1.0,
            onProgress
        } = options;

        if (!voiceId) {
            throw new Error('Voice ID is required');
        }

        if (!text || text.trim().length === 0) {
            throw new Error('Text is required');
        }

        // Report progress
        if (onProgress) onProgress('Preparing request...');

        // Determine the best model based on language and text content
        const scriptInfo = detectScriptType(text);
        let modelId = 'eleven_turbo_v2_5'; // Default: fast English model

        // Use multilingual model for non-English languages or non-Latin scripts
        const langLower = language.toLowerCase();
        const needsMultilingual =
            scriptInfo.isNonLatin ||
            langLower.includes('hindi') ||
            langLower.includes('spanish') ||
            langLower.includes('french') ||
            langLower.includes('german') ||
            langLower.includes('italian') ||
            langLower.includes('portuguese') ||
            langLower.includes('polish') ||
            langLower.includes('russian') ||
            langLower.includes('japanese') ||
            langLower.includes('chinese') ||
            langLower.includes('korean') ||
            langLower.includes('arabic') ||
            langLower.includes('turkish');

        if (needsMultilingual) {
            modelId = 'eleven_multilingual_v2';
            if (onProgress) onProgress('Using multilingual model...');
        }

        // Get ISO language code for proper pronunciation enforcement
        const languageCode = getLanguageCode(language);

        const requestBody = {
            text: text.trim(),
            model_id: modelId,
            voice_settings: {
                stability: stability,
                similarity_boost: similarityBoost,
                style: style,
                use_speaker_boost: speakerBoost
            }
        };

        // Add language_code if available (enforces pronunciation)
        if (languageCode) {
            requestBody.language_code = languageCode;
            if (onProgress) onProgress(`Using ${language} pronunciation...`);
        }

        // Add speed if not default (speed is available in newer API)
        if (speed !== 1.0) {
            requestBody.voice_settings.speed = speed;
        }

        try {
            if (onProgress) onProgress('Connecting to ElevenLabs...');

            const response = await fetch(
                `${BASE_URL}/text-to-speech/${voiceId}`,
                {
                    method: 'POST',
                    headers: {
                        'Accept': 'audio/mpeg',
                        'Content-Type': 'application/json',
                        'xi-api-key': apiKey
                    },
                    body: JSON.stringify(requestBody)
                }
            );

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                const errorMessage = errorData.detail?.message ||
                    errorData.detail ||
                    `API error: ${response.status}`;

                if (response.status === 401) {
                    throw new Error('Invalid API key. Please check your settings.');
                } else if (response.status === 422) {
                    throw new Error('Invalid voice ID or request parameters.');
                } else if (response.status === 429) {
                    throw new Error('Rate limit exceeded. Please wait and try again.');
                } else {
                    throw new Error(errorMessage);
                }
            }

            if (onProgress) onProgress('Generating audio...');

            // Get the audio blob
            const audioBlob = await response.blob();

            if (audioBlob.size === 0) {
                throw new Error('Received empty audio response');
            }

            if (onProgress) onProgress('Complete!');

            return audioBlob;

        } catch (error) {
            console.error('Error generating speech:', error);
            throw error;
        }
    }

    /**
     * Create a downloadable URL from audio blob
     * @param {Blob} audioBlob - The audio blob
     * @returns {string} Object URL for the audio
     */
    function createAudioUrl(audioBlob) {
        return URL.createObjectURL(audioBlob);
    }

    /**
     * Revoke a previously created audio URL
     * @param {string} url - The object URL to revoke
     */
    function revokeAudioUrl(url) {
        URL.revokeObjectURL(url);
    }

    /**
     * Download audio blob as file
     * @param {Blob} audioBlob - The audio blob to download
     * @param {string} filename - Desired filename (without extension)
     * @param {string} format - File format ('mp3' or 'wav')
     */
    function downloadAudio(audioBlob, filename = 'generated_audio', format = 'mp3') {
        const url = createAudioUrl(audioBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${filename}.${format}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Clean up after a short delay
        setTimeout(() => revokeAudioUrl(url), 1000);
    }

    /**
     * Estimate audio duration based on text length
     * Average speaking rate: ~150 words per minute
     * Average word length: ~5 characters
     * @param {string} text - The text to estimate
     * @returns {number} Estimated duration in seconds
     */
    function estimateDuration(text) {
        if (!text) return 0;

        const words = text.trim().split(/\s+/).length;
        const wordsPerSecond = 150 / 60; // 2.5 words per second
        return Math.ceil(words / wordsPerSecond);
    }

    /**
     * Format duration in seconds to mm:ss format
     * @param {number} seconds - Duration in seconds
     * @returns {string} Formatted duration string
     */
    function formatDuration(seconds) {
        if (!seconds || seconds < 0) return '0:00';

        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    // Public API
    return {
        saveApiKey,
        getApiKey,
        clearApiKey,
        isConfigured,
        validateApiKey,
        getVoices,
        deleteVoice,
        getEmotionSettings,
        detectScriptType,
        checkLanguageMismatch,
        generateSpeech,
        createAudioUrl,
        revokeAudioUrl,
        downloadAudio,
        estimateDuration,
        formatDuration
    };
})();

// Make available globally
window.ElevenLabsAPI = ElevenLabsAPI;
