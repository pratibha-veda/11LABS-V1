/**
 * Audio Generator - Main Application
 * Orchestrates all modules and handles UI interactions
 */

(function () {
    'use strict';

    // ========================================
    // DOM Element References
    // ========================================
    const DOM = {
        // API Settings
        apiSettingsToggle: document.getElementById('apiSettingsToggle'),
        apiSettingsBody: document.getElementById('apiSettingsBody'),
        apiKeyInput: document.getElementById('apiKey'),
        toggleApiKeyVisibility: document.getElementById('toggleApiKeyVisibility'),
        saveApiKeyBtn: document.getElementById('saveApiKey'),
        apiStatus: document.getElementById('apiStatus'),

        // Voice Management
        voiceSelect: document.getElementById('voiceSelect'),
        addVoiceBtn: document.getElementById('addVoiceBtn'),
        selectedVoiceInfo: document.getElementById('selectedVoiceInfo'),
        selectedVoiceName: document.getElementById('selectedVoiceName'),
        selectedVoiceMeta: document.getElementById('selectedVoiceMeta'),
        deleteVoiceBtn: document.getElementById('deleteVoiceBtn'),
        editVoiceBtn: document.getElementById('editVoiceBtn'),

        // Voice Modal
        voiceModal: document.getElementById('voiceModal'),
        modalTitle: document.getElementById('modalTitle'),
        voiceForm: document.getElementById('voiceForm'),
        voiceNameInput: document.getElementById('voiceName'),
        voiceIdInput: document.getElementById('voiceId'),
        voiceLanguageInput: document.getElementById('voiceLanguage'),
        voiceAccentInput: document.getElementById('voiceAccent'),
        voiceGenderInput: document.getElementById('voiceGender'),
        voiceAgeInput: document.getElementById('voiceAge'),
        voiceToneInput: document.getElementById('voiceTone'),
        voiceUseCaseInput: document.getElementById('voiceUseCase'),
        voiceNotesInput: document.getElementById('voiceNotes'),
        closeModalBtn: document.getElementById('closeModal'),
        cancelVoiceBtn: document.getElementById('cancelVoice'),
        saveVoiceBtn: document.getElementById('saveVoice'),

        // Script Input
        scriptText: document.getElementById('scriptText'),
        charCount: document.getElementById('charCount'),
        durationEstimate: document.getElementById('durationEstimate'),

        // Audio Settings
        audioSettingsToggle: document.getElementById('audioSettingsToggle'),
        audioSettingsBody: document.getElementById('audioSettingsBody'),
        speedSlider: document.getElementById('speedSlider'),
        speedValue: document.getElementById('speedValue'),
        stabilitySlider: document.getElementById('stabilitySlider'),
        stabilityValue: document.getElementById('stabilityValue'),
        claritySlider: document.getElementById('claritySlider'),
        clarityValue: document.getElementById('clarityValue'),
        styleSlider: document.getElementById('styleSlider'),
        styleValue: document.getElementById('styleValue'),
        emotionSelect: document.getElementById('emotionSelect'),
        speakerBoostToggle: document.getElementById('speakerBoostToggle'),

        // Generate
        previewBtn: document.getElementById('previewBtn'),
        generateBtn: document.getElementById('generateBtn'),
        generateStatus: document.getElementById('generateStatus'),
        generateHelp: document.getElementById('generateHelp'),

        // Language Warning
        languageWarning: document.getElementById('languageWarning'),
        languageWarningText: document.getElementById('languageWarningText'),
        dismissWarning: document.getElementById('dismissWarning'),

        // Output
        outputSection: document.getElementById('outputSection'),
        downloadBtn: document.getElementById('downloadBtn'),
        regenerateBtn: document.getElementById('regenerateBtn'),
        newScriptBtn: document.getElementById('newScriptBtn'),

        // Toast Container
        toastContainer: document.getElementById('toastContainer')
    };

    // ========================================
    // Application State
    // ========================================
    let state = {
        selectedVoiceId: null,
        isGenerating: false,
        currentAudioBlob: null,
        editingVoiceId: null  // Track which voice is being edited
    };

    // ========================================
    // Initialization
    // ========================================
    function init() {
        // Initialize Audio Player
        AudioPlayer.init();

        // Load saved data
        loadApiKeyStatus();
        refreshVoiceDropdown();

        // Set up event listeners
        setupEventListeners();

        // Update generate button state
        updateGenerateButton();

        // Initialize speed preset active state
        updateSpeedPresetActive();

        console.log('Audio Generator initialized');
    }

    // ========================================
    // Event Listeners Setup
    // ========================================
    function setupEventListeners() {
        // API Settings Toggle
        DOM.apiSettingsToggle?.addEventListener('click', () => {
            toggleCollapsible(DOM.apiSettingsBody, DOM.apiSettingsToggle);
        });

        // API Key Visibility Toggle
        DOM.toggleApiKeyVisibility?.addEventListener('click', toggleApiKeyVisibility);

        // Save API Key
        DOM.saveApiKeyBtn?.addEventListener('click', saveApiKey);

        // Also save on Enter key
        DOM.apiKeyInput?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                saveApiKey();
            }
        });

        // Voice Select Change
        DOM.voiceSelect?.addEventListener('change', handleVoiceSelect);

        // Add Voice Button
        DOM.addVoiceBtn?.addEventListener('click', () => openVoiceModal());

        // Edit Voice Button
        DOM.editVoiceBtn?.addEventListener('click', openVoiceModalForEdit);

        // Delete Voice Button
        DOM.deleteVoiceBtn?.addEventListener('click', deleteSelectedVoice);

        // Modal Close Buttons
        DOM.closeModalBtn?.addEventListener('click', closeVoiceModal);
        DOM.cancelVoiceBtn?.addEventListener('click', closeVoiceModal);

        // Close modal on overlay click
        DOM.voiceModal?.addEventListener('click', (e) => {
            if (e.target === DOM.voiceModal) {
                closeVoiceModal();
            }
        });

        // Voice Form Submit
        DOM.voiceForm?.addEventListener('submit', handleVoiceFormSubmit);

        // Script Text Input
        DOM.scriptText?.addEventListener('input', handleScriptInput);

        // Audio Settings Toggle
        DOM.audioSettingsToggle?.addEventListener('click', () => {
            toggleCollapsible(DOM.audioSettingsBody, DOM.audioSettingsToggle);
        });

        // Sliders
        DOM.speedSlider?.addEventListener('input', () => {
            DOM.speedValue.textContent = `${parseFloat(DOM.speedSlider.value).toFixed(2)}x`;
            updateSpeedPresetActive();
        });

        // Speed Preset Buttons
        document.querySelectorAll('.speed-preset').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const speed = parseFloat(e.target.dataset.speed);
                DOM.speedSlider.value = speed;
                DOM.speedValue.textContent = `${speed.toFixed(2)}x`;
                updateSpeedPresetActive();
            });
        });

        DOM.stabilitySlider?.addEventListener('input', () => {
            DOM.stabilityValue.textContent = parseFloat(DOM.stabilitySlider.value).toFixed(2);
        });

        DOM.claritySlider?.addEventListener('input', () => {
            DOM.clarityValue.textContent = parseFloat(DOM.claritySlider.value).toFixed(2);
        });

        DOM.styleSlider?.addEventListener('input', () => {
            DOM.styleValue.textContent = parseFloat(DOM.styleSlider.value).toFixed(2);
        });

        // Emotion Select - auto-adjust stability and style
        DOM.emotionSelect?.addEventListener('change', handleEmotionChange);

        // Voice Language Change - show Hindi tip
        DOM.voiceLanguageInput?.addEventListener('change', updateVoiceTip);

        // Preview Button
        DOM.previewBtn?.addEventListener('click', generatePreview);

        // Generate Button
        DOM.generateBtn?.addEventListener('click', generateAudio);

        // Language Warning Dismiss
        DOM.dismissWarning?.addEventListener('click', () => {
            DOM.languageWarning.style.display = 'none';
        });

        // Output Actions
        DOM.downloadBtn?.addEventListener('click', downloadAudio);
        DOM.regenerateBtn?.addEventListener('click', generateAudio);
        DOM.newScriptBtn?.addEventListener('click', clearScript);

        // Keyboard shortcuts
        document.addEventListener('keydown', handleKeyboardShortcuts);
    }

    // ========================================
    // API Key Management
    // ========================================
    function loadApiKeyStatus() {
        const hasKey = ElevenLabsAPI.isConfigured();
        updateApiStatus(hasKey ? 'configured' : 'not-configured');

        if (hasKey) {
            // Show masked key
            DOM.apiKeyInput.value = '••••••••••••••••';
        }
    }

    function toggleApiKeyVisibility() {
        const input = DOM.apiKeyInput;
        const isPassword = input.type === 'password';
        input.type = isPassword ? 'text' : 'password';

        // If showing the key, we need to fetch the actual key
        if (!isPassword && input.value === '••••••••••••••••') {
            const actualKey = ElevenLabsAPI.getApiKey();
            input.value = actualKey || '';
        }
    }

    async function saveApiKey() {
        const apiKey = DOM.apiKeyInput.value.trim();

        if (!apiKey || apiKey === '••••••••••••••••') {
            showToast('Please enter a valid API key', 'warning');
            return;
        }

        // Save the key
        ElevenLabsAPI.saveApiKey(apiKey);

        // Validate the key
        updateApiStatus('validating');

        const result = await ElevenLabsAPI.validateApiKey();

        if (result.valid) {
            updateApiStatus('configured');
            DOM.apiKeyInput.value = '••••••••••••••••';
            DOM.apiKeyInput.type = 'password';
            showToast('API key saved and validated!', 'success');
            updateGenerateButton();
        } else {
            updateApiStatus('error');
            showToast(result.error || 'Invalid API key', 'error');
        }
    }

    function updateApiStatus(status) {
        const statusElement = DOM.apiStatus;
        const statusText = statusElement.querySelector('.status-text');

        statusElement.className = 'api-status';

        switch (status) {
            case 'configured':
                statusElement.classList.add('configured');
                statusText.textContent = 'API key configured';
                break;
            case 'validating':
                statusText.textContent = 'Validating...';
                break;
            case 'error':
                statusElement.classList.add('error');
                statusText.textContent = 'Invalid API key';
                break;
            default:
                statusText.textContent = 'Not configured';
        }
    }

    // ========================================
    // Voice Management
    // ========================================
    function refreshVoiceDropdown() {
        VoiceManager.populateSelect(DOM.voiceSelect, state.selectedVoiceId);
    }

    function handleVoiceSelect() {
        const voiceId = DOM.voiceSelect.value;
        state.selectedVoiceId = voiceId || null;

        if (voiceId) {
            const voice = VoiceManager.getVoiceById(voiceId);
            if (voice) {
                showVoiceInfo(voice);
            }
        } else {
            hideVoiceInfo();
        }

        updateGenerateButton();
    }

    function showVoiceInfo(voice) {
        DOM.selectedVoiceName.textContent = voice.name;

        const metaParts = [];
        if (voice.language) metaParts.push(voice.language);
        if (voice.accent) metaParts.push(voice.accent + ' accent');
        if (voice.gender) metaParts.push(voice.gender);
        if (voice.age) metaParts.push(voice.age);
        if (voice.tone) metaParts.push(voice.tone + ' tone');
        if (voice.useCase) metaParts.push(voice.useCase);
        if (voice.notes) metaParts.push(voice.notes);
        DOM.selectedVoiceMeta.textContent = metaParts.join(' • ') || 'No additional info';

        DOM.selectedVoiceInfo.style.display = 'block';
    }

    function hideVoiceInfo() {
        DOM.selectedVoiceInfo.style.display = 'none';
    }

    function openVoiceModal(isEdit = false) {
        // Update modal title based on mode
        DOM.modalTitle.textContent = isEdit ? 'Edit Voice' : 'Add New Voice';
        DOM.saveVoiceBtn.textContent = isEdit ? 'Update Voice' : 'Save Voice';

        DOM.voiceModal.classList.add('active');
        DOM.voiceNameInput.focus();
        document.body.style.overflow = 'hidden';
    }

    function openVoiceModalForEdit() {
        if (!state.selectedVoiceId) {
            showToast('Please select a voice to edit', 'warning');
            return;
        }

        const voice = VoiceManager.getVoiceById(state.selectedVoiceId);
        if (!voice) {
            showToast('Voice not found', 'error');
            return;
        }

        // Store the editing voice ID
        state.editingVoiceId = state.selectedVoiceId;

        // Populate the form with existing voice data
        DOM.voiceNameInput.value = voice.name || '';
        DOM.voiceIdInput.value = voice.voiceId || '';
        DOM.voiceLanguageInput.value = voice.language || '';
        DOM.voiceAccentInput.value = voice.accent || '';
        DOM.voiceGenderInput.value = voice.gender || '';
        DOM.voiceAgeInput.value = voice.age || '';
        DOM.voiceToneInput.value = voice.tone || '';
        DOM.voiceUseCaseInput.value = voice.useCase || '';
        DOM.voiceNotesInput.value = voice.notes || '';

        // Update voice tip visibility if needed
        updateVoiceTip();

        // Open modal in edit mode
        openVoiceModal(true);
    }

    function closeVoiceModal() {
        DOM.voiceModal.classList.remove('active');
        DOM.voiceForm.reset();
        state.editingVoiceId = null;  // Clear editing state
        document.body.style.overflow = '';
        // Reset modal title and button
        DOM.modalTitle.textContent = 'Add New Voice';
        DOM.saveVoiceBtn.textContent = 'Save Voice';
    }

    function handleVoiceFormSubmit(e) {
        e.preventDefault();

        const voiceData = {
            name: DOM.voiceNameInput.value,
            voiceId: DOM.voiceIdInput.value,
            language: DOM.voiceLanguageInput.value,
            accent: DOM.voiceAccentInput.value,
            gender: DOM.voiceGenderInput.value,
            age: DOM.voiceAgeInput.value,
            tone: DOM.voiceToneInput.value,
            useCase: DOM.voiceUseCaseInput.value,
            notes: DOM.voiceNotesInput.value
        };

        if (state.editingVoiceId) {
            // Update existing voice
            const updatedVoice = VoiceManager.updateVoice(state.editingVoiceId, voiceData);

            if (updatedVoice) {
                showToast(`Voice "${updatedVoice.name}" updated successfully!`, 'success');
                closeVoiceModal();
                refreshVoiceDropdown();

                // Keep the voice selected and refresh its info
                DOM.voiceSelect.value = updatedVoice.id;
                handleVoiceSelect();
            } else {
                showToast('Failed to update voice. Please try again.', 'error');
            }
        } else {
            // Add new voice
            const result = VoiceManager.addVoice(voiceData);

            if (result.voice) {
                showToast(`Voice "${result.voice.name}" added successfully!`, 'success');
                closeVoiceModal();
                refreshVoiceDropdown();

                // Select the new voice
                DOM.voiceSelect.value = result.voice.id;
                handleVoiceSelect();
            } else {
                showToast(result.error || 'Failed to add voice. Please check the data.', 'error');
            }
        }
    }

    async function deleteSelectedVoice() {
        if (!state.selectedVoiceId) return;

        const voice = VoiceManager.getVoiceById(state.selectedVoiceId);
        if (!voice) return;

        // Show confirmation with warning about ElevenLabs deletion
        const confirmMessage = `Are you sure you want to delete "${voice.name}"?\n\n⚠️ This will also attempt to remove the voice from your ElevenLabs account.\n\n(Note: Pre-made and shared voices can only be removed locally)`;

        if (!confirm(confirmMessage)) return;

        // Show a loading toast with voice ID for debugging
        showToast(`Deleting voice (ID: ${voice.voiceId})...`, 'info');

        // First, try to delete from ElevenLabs
        console.log('Attempting to delete voice from ElevenLabs:', voice.voiceId);
        const elevenLabsResult = await ElevenLabsAPI.deleteVoice(voice.voiceId);
        console.log('ElevenLabs delete response:', elevenLabsResult);

        // Delete from local storage regardless of ElevenLabs result
        const localDeleted = VoiceManager.deleteVoice(state.selectedVoiceId);

        if (localDeleted) {
            state.selectedVoiceId = null;
            refreshVoiceDropdown();
            hideVoiceInfo();
            updateGenerateButton();

            // Show detailed response for debugging
            if (elevenLabsResult.success) {
                showToast(`✅ Deleted from ElevenLabs! Response: ${JSON.stringify(elevenLabsResult.data)}`, 'success', 8000);
            } else {
                // Show the full error response for debugging
                const errorDetails = JSON.stringify(elevenLabsResult);
                showToast(`⚠️ Local deleted. ElevenLabs response: ${errorDetails}`, 'warning', 10000);
            }
        } else {
            showToast('Failed to delete voice from local library', 'error');
        }
    }

    // ========================================
    // Script Input
    // ========================================
    function handleScriptInput() {
        const text = DOM.scriptText.value;
        const charCount = text.length;
        const duration = ElevenLabsAPI.estimateDuration(text);

        DOM.charCount.textContent = charCount.toLocaleString();
        DOM.durationEstimate.textContent = `~${ElevenLabsAPI.formatDuration(duration)}`;

        // Check for language mismatch
        checkLanguageMismatch();

        updateGenerateButton();
    }

    function clearScript() {
        DOM.scriptText.value = '';
        DOM.languageWarning.style.display = 'none';
        handleScriptInput();
        DOM.scriptText.focus();
    }

    // ========================================
    // Emotion & Voice Settings
    // ========================================
    function handleEmotionChange() {
        const emotion = DOM.emotionSelect.value;

        if (emotion) {
            // Get emotion preset settings
            const settings = ElevenLabsAPI.getEmotionSettings(emotion);

            // Update sliders to match emotion preset
            DOM.stabilitySlider.value = settings.stability;
            DOM.stabilityValue.textContent = settings.stability.toFixed(2);

            DOM.styleSlider.value = settings.style;
            DOM.styleValue.textContent = settings.style.toFixed(2);

            // Add visual feedback
            DOM.stabilitySlider.parentElement.classList.add('changed');
            DOM.styleSlider.parentElement.classList.add('changed');

            setTimeout(() => {
                DOM.stabilitySlider.parentElement.classList.remove('changed');
                DOM.styleSlider.parentElement.classList.remove('changed');
            }, 500);

            showToast(`Applied "${emotion}" emotion preset`, 'info');
        }
    }

    function checkLanguageMismatch() {
        if (!state.selectedVoiceId) {
            DOM.languageWarning.style.display = 'none';
            return;
        }

        const voice = VoiceManager.getVoiceById(state.selectedVoiceId);
        if (!voice) {
            DOM.languageWarning.style.display = 'none';
            return;
        }

        const text = DOM.scriptText.value.trim();
        if (text.length < 20) {
            DOM.languageWarning.style.display = 'none';
            return;
        }

        const mismatchInfo = ElevenLabsAPI.checkLanguageMismatch(voice.language, text);

        if (mismatchInfo.mismatch) {
            DOM.languageWarningText.textContent = mismatchInfo.warning;
            DOM.languageWarning.style.display = 'flex';
        } else {
            DOM.languageWarning.style.display = 'none';
        }
    }

    // ========================================
    // Audio Generation
    // ========================================
    function updateGenerateButton() {
        const hasApiKey = ElevenLabsAPI.isConfigured();
        const hasVoice = state.selectedVoiceId !== null;
        const hasScript = DOM.scriptText.value.trim().length > 0;

        const canGenerate = hasApiKey && hasVoice && hasScript && !state.isGenerating;

        DOM.generateBtn.disabled = !canGenerate;
        DOM.previewBtn.disabled = !canGenerate;

        // Update help text
        if (!hasApiKey) {
            DOM.generateHelp.textContent = 'Please configure your API key first';
        } else if (!hasVoice) {
            DOM.generateHelp.textContent = 'Select a voice to continue';
        } else if (!hasScript) {
            DOM.generateHelp.textContent = 'Enter your script to generate audio';
        } else {
            DOM.generateHelp.textContent = 'Ready to generate! Use Preview for a quick sample.';
        }
    }

    async function generatePreview() {
        if (state.isGenerating) return;

        const voice = VoiceManager.getVoiceById(state.selectedVoiceId);
        if (!voice) {
            showToast('Please select a voice', 'error');
            return;
        }

        const fullText = DOM.scriptText.value.trim();
        if (!fullText) {
            showToast('Please enter a script', 'error');
            return;
        }

        // Take first 100 characters for preview
        const previewText = fullText.substring(0, 100) + (fullText.length > 100 ? '...' : '');

        // Start preview generation
        state.isGenerating = true;
        DOM.previewBtn.classList.add('loading');
        DOM.previewBtn.disabled = true;
        DOM.generateBtn.disabled = true;

        try {
            showToast('Generating preview...', 'info');

            const audioBlob = await ElevenLabsAPI.generateSpeech({
                voiceId: voice.voiceId,
                text: previewText,
                language: voice.language || '',
                stability: parseFloat(DOM.stabilitySlider.value),
                similarityBoost: parseFloat(DOM.claritySlider.value),
                style: parseFloat(DOM.styleSlider.value),
                speakerBoost: DOM.speakerBoostToggle.checked,
                speed: parseFloat(DOM.speedSlider.value)
            });

            // Load into audio player
            AudioPlayer.loadAudio(audioBlob);

            // Show output section
            DOM.outputSection.style.display = 'block';
            DOM.outputSection.scrollIntoView({ behavior: 'smooth', block: 'center' });

            // Auto-play preview
            AudioPlayer.play();

            showToast('Preview ready! Generate full audio when satisfied.', 'success');

        } catch (error) {
            console.error('Preview error:', error);
            showToast(error.message || 'Failed to generate preview', 'error');
        } finally {
            state.isGenerating = false;
            DOM.previewBtn.classList.remove('loading');
            updateGenerateButton();
        }
    }

    async function generateAudio() {
        if (state.isGenerating) return;

        const voice = VoiceManager.getVoiceById(state.selectedVoiceId);
        if (!voice) {
            showToast('Please select a voice', 'error');
            return;
        }

        const text = DOM.scriptText.value.trim();
        if (!text) {
            showToast('Please enter a script', 'error');
            return;
        }

        // Start generation
        state.isGenerating = true;
        DOM.generateBtn.classList.add('loading');
        DOM.generateBtn.disabled = true;
        DOM.previewBtn.disabled = true;
        DOM.outputSection.style.display = 'none';

        try {
            const audioBlob = await ElevenLabsAPI.generateSpeech({
                voiceId: voice.voiceId,
                text: text,
                language: voice.language || '',
                stability: parseFloat(DOM.stabilitySlider.value),
                similarityBoost: parseFloat(DOM.claritySlider.value),
                style: parseFloat(DOM.styleSlider.value),
                speakerBoost: DOM.speakerBoostToggle.checked,
                speed: parseFloat(DOM.speedSlider.value),
                onProgress: (status) => {
                    DOM.generateStatus.textContent = status;
                }
            });

            // Store the blob
            state.currentAudioBlob = audioBlob;

            // Load into audio player
            AudioPlayer.loadAudio(audioBlob);

            // Show output section
            DOM.outputSection.style.display = 'block';
            DOM.outputSection.scrollIntoView({ behavior: 'smooth', block: 'center' });

            showToast('Audio generated successfully!', 'success');

        } catch (error) {
            console.error('Generation error:', error);
            showToast(error.message || 'Failed to generate audio', 'error');
        } finally {
            state.isGenerating = false;
            DOM.generateBtn.classList.remove('loading');
            updateGenerateButton();
        }
    }

    function downloadAudio() {
        const blob = AudioPlayer.getAudioBlob();
        if (!blob) {
            showToast('No audio to download', 'warning');
            return;
        }

        // Generate filename from first few words of script
        const scriptPreview = DOM.scriptText.value
            .trim()
            .substring(0, 30)
            .replace(/[^a-zA-Z0-9\s]/g, '')
            .replace(/\s+/g, '_')
            .toLowerCase() || 'generated_audio';

        ElevenLabsAPI.downloadAudio(blob, scriptPreview, 'mp3');
        showToast('Download started!', 'success');
    }

    // ========================================
    // UI Utilities
    // ========================================
    function toggleCollapsible(bodyElement, headerElement) {
        const isCollapsed = bodyElement.classList.contains('collapsed');

        if (isCollapsed) {
            bodyElement.classList.remove('collapsed');
            headerElement.classList.remove('collapsed');
        } else {
            bodyElement.classList.add('collapsed');
            headerElement.classList.add('collapsed');
        }
    }

    /**
     * Update speed preset button active states
     */
    function updateSpeedPresetActive() {
        const currentSpeed = parseFloat(DOM.speedSlider.value).toFixed(2);
        document.querySelectorAll('.speed-preset').forEach(btn => {
            const btnSpeed = parseFloat(btn.dataset.speed).toFixed(2);
            if (btnSpeed === currentSpeed) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    /**
     * Show/hide voice tip based on language selection
     */
    function updateVoiceTip() {
        const voiceTip = document.getElementById('voiceTip');
        const language = DOM.voiceLanguageInput?.value || '';

        if (language.toLowerCase().includes('hindi')) {
            voiceTip.style.display = 'flex';
        } else {
            voiceTip.style.display = 'none';
        }
    }

    // ========================================
    // Toast Notifications
    // ========================================
    function showToast(message, type = 'info', duration = 4000) {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        const icons = {
            success: '✓',
            error: '✕',
            warning: '⚠',
            info: 'ℹ'
        };

        toast.innerHTML = `
            <span class="toast-icon">${icons[type] || icons.info}</span>
            <div class="toast-content">
                <span class="toast-message">${message}</span>
            </div>
        `;

        DOM.toastContainer.appendChild(toast);

        // Auto remove
        setTimeout(() => {
            toast.classList.add('toast-exit');
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, duration);
    }

    // ========================================
    // Keyboard Shortcuts
    // ========================================
    function handleKeyboardShortcuts(e) {
        // Escape to close modal
        if (e.key === 'Escape' && DOM.voiceModal.classList.contains('active')) {
            closeVoiceModal();
        }

        // Ctrl/Cmd + Enter to generate
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            if (!DOM.generateBtn.disabled) {
                generateAudio();
            }
        }

        // Space to toggle play/pause when not in input
        if (e.key === ' ' && !['INPUT', 'TEXTAREA'].includes(e.target.tagName)) {
            if (DOM.outputSection.style.display !== 'none') {
                e.preventDefault();
                AudioPlayer.togglePlayPause();
            }
        }
    }

    // ========================================
    // Initialize on DOM Ready
    // ========================================
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
