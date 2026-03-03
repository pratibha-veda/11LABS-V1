/**
 * Audio Player Module
 * Custom audio player with enhanced controls
 */

const AudioPlayer = (function () {
    let audioElement = null;
    let currentAudioUrl = null;
    let currentBlob = null;
    let isPlaying = false;
    let isMuted = false;
    let previousVolume = 1;

    // DOM Elements
    let elements = {
        audio: null,
        playPauseBtn: null,
        playIcon: null,
        pauseIcon: null,
        progressBar: null,
        progressFill: null,
        progressHandle: null,
        currentTime: null,
        totalTime: null,
        volumeBtn: null,
        volumeSlider: null
    };

    /**
     * Initialize the audio player
     * @param {Object} elementIds - Object mapping element names to their IDs
     */
    function init(elementIds = {}) {
        // Get DOM elements
        elements.audio = document.getElementById(elementIds.audio || 'audioElement');
        elements.playPauseBtn = document.getElementById(elementIds.playPauseBtn || 'playPauseBtn');
        elements.playIcon = elements.playPauseBtn?.querySelector('.play-icon');
        elements.pauseIcon = elements.playPauseBtn?.querySelector('.pause-icon');
        elements.progressBar = document.getElementById(elementIds.progressBar || 'progressBar');
        elements.progressFill = document.getElementById(elementIds.progressFill || 'progressFill');
        elements.progressHandle = document.getElementById(elementIds.progressHandle || 'progressHandle');
        elements.currentTime = document.getElementById(elementIds.currentTime || 'currentTime');
        elements.totalTime = document.getElementById(elementIds.totalTime || 'totalTime');
        elements.volumeBtn = document.getElementById(elementIds.volumeBtn || 'volumeBtn');
        elements.volumeSlider = document.getElementById(elementIds.volumeSlider || 'volumeSlider');

        audioElement = elements.audio;

        if (!audioElement) {
            console.error('Audio element not found');
            return false;
        }

        // Set up event listeners
        setupEventListeners();

        return true;
    }

    /**
     * Set up all event listeners
     */
    function setupEventListeners() {
        // Play/Pause button
        if (elements.playPauseBtn) {
            elements.playPauseBtn.addEventListener('click', togglePlayPause);
        }

        // Audio element events
        if (audioElement) {
            audioElement.addEventListener('timeupdate', handleTimeUpdate);
            audioElement.addEventListener('loadedmetadata', handleMetadataLoaded);
            audioElement.addEventListener('ended', handleEnded);
            audioElement.addEventListener('play', () => updatePlayState(true));
            audioElement.addEventListener('pause', () => updatePlayState(false));
            audioElement.addEventListener('error', handleError);
        }

        // Progress bar click/drag
        if (elements.progressBar) {
            elements.progressBar.addEventListener('click', handleProgressClick);

            // Drag functionality
            let isDragging = false;

            elements.progressBar.addEventListener('mousedown', (e) => {
                isDragging = true;
                handleProgressDrag(e);
            });

            document.addEventListener('mousemove', (e) => {
                if (isDragging) {
                    handleProgressDrag(e);
                }
            });

            document.addEventListener('mouseup', () => {
                isDragging = false;
            });

            // Touch support
            elements.progressBar.addEventListener('touchstart', (e) => {
                isDragging = true;
                handleProgressDrag(e.touches[0]);
            });

            document.addEventListener('touchmove', (e) => {
                if (isDragging) {
                    handleProgressDrag(e.touches[0]);
                }
            });

            document.addEventListener('touchend', () => {
                isDragging = false;
            });
        }

        // Volume control
        if (elements.volumeBtn) {
            elements.volumeBtn.addEventListener('click', toggleMute);
        }

        if (elements.volumeSlider) {
            elements.volumeSlider.addEventListener('input', handleVolumeChange);
        }
    }

    /**
     * Load audio from blob
     * @param {Blob} audioBlob - The audio blob to load
     */
    function loadAudio(audioBlob) {
        // Clean up previous audio
        if (currentAudioUrl) {
            URL.revokeObjectURL(currentAudioUrl);
        }

        // Store the blob for download
        currentBlob = audioBlob;

        // Create new URL and load
        currentAudioUrl = URL.createObjectURL(audioBlob);
        audioElement.src = currentAudioUrl;
        audioElement.load();

        // Reset UI
        updateProgress(0);
        updateTimeDisplay(0, 0);
        updatePlayState(false);
    }

    /**
     * Load audio from URL
     * @param {string} url - The audio URL to load
     */
    function loadAudioFromUrl(url) {
        // Clean up previous audio
        if (currentAudioUrl) {
            URL.revokeObjectURL(currentAudioUrl);
            currentAudioUrl = null;
        }

        currentBlob = null;
        audioElement.src = url;
        audioElement.load();

        // Reset UI
        updateProgress(0);
        updateTimeDisplay(0, 0);
        updatePlayState(false);
    }

    /**
     * Toggle play/pause state
     */
    function togglePlayPause() {
        if (!audioElement.src) return;

        if (isPlaying) {
            pause();
        } else {
            play();
        }
    }

    /**
     * Play audio
     */
    function play() {
        if (!audioElement.src) return;

        audioElement.play().catch(error => {
            console.error('Error playing audio:', error);
        });
    }

    /**
     * Pause audio
     */
    function pause() {
        audioElement.pause();
    }

    /**
     * Stop audio and reset to beginning
     */
    function stop() {
        audioElement.pause();
        audioElement.currentTime = 0;
        updateProgress(0);
        updatePlayState(false);
    }

    /**
     * Seek to specific time
     * @param {number} time - Time in seconds
     */
    function seek(time) {
        if (!audioElement.duration) return;

        audioElement.currentTime = Math.max(0, Math.min(time, audioElement.duration));
    }

    /**
     * Seek to percentage of duration
     * @param {number} percentage - Percentage (0-100)
     */
    function seekToPercentage(percentage) {
        if (!audioElement.duration) return;

        const time = (percentage / 100) * audioElement.duration;
        seek(time);
    }

    /**
     * Set volume
     * @param {number} volume - Volume level (0-1)
     */
    function setVolume(volume) {
        const clampedVolume = Math.max(0, Math.min(1, volume));
        audioElement.volume = clampedVolume;

        if (elements.volumeSlider) {
            elements.volumeSlider.value = clampedVolume;
        }

        // Update mute state
        if (clampedVolume === 0) {
            isMuted = true;
        } else {
            isMuted = false;
            previousVolume = clampedVolume;
        }

        updateVolumeIcon();
    }

    /**
     * Toggle mute state
     */
    function toggleMute() {
        if (isMuted) {
            setVolume(previousVolume);
        } else {
            previousVolume = audioElement.volume;
            setVolume(0);
        }
    }

    /**
     * Handle time update event
     */
    function handleTimeUpdate() {
        const current = audioElement.currentTime;
        const duration = audioElement.duration || 0;
        const percentage = duration > 0 ? (current / duration) * 100 : 0;

        updateProgress(percentage);
        updateTimeDisplay(current, duration);
    }

    /**
     * Handle metadata loaded event
     */
    function handleMetadataLoaded() {
        updateTimeDisplay(0, audioElement.duration);
    }

    /**
     * Handle audio ended event
     */
    function handleEnded() {
        updatePlayState(false);
        updateProgress(0);
        audioElement.currentTime = 0;
    }

    /**
     * Handle audio error event
     */
    function handleError(e) {
        console.error('Audio error:', e);
        updatePlayState(false);
    }

    /**
     * Handle progress bar click
     */
    function handleProgressClick(e) {
        handleProgressDrag(e);
    }

    /**
     * Handle progress bar drag
     */
    function handleProgressDrag(e) {
        if (!elements.progressBar || !audioElement.duration) return;

        const rect = elements.progressBar.getBoundingClientRect();
        const percentage = ((e.clientX - rect.left) / rect.width) * 100;
        seekToPercentage(Math.max(0, Math.min(100, percentage)));
    }

    /**
     * Handle volume slider change
     */
    function handleVolumeChange(e) {
        setVolume(parseFloat(e.target.value));
    }

    /**
     * Update progress bar UI
     */
    function updateProgress(percentage) {
        if (elements.progressFill) {
            elements.progressFill.style.width = `${percentage}%`;
        }
        if (elements.progressHandle) {
            elements.progressHandle.style.left = `${percentage}%`;
        }
    }

    /**
     * Update time display
     */
    function updateTimeDisplay(current, total) {
        if (elements.currentTime) {
            elements.currentTime.textContent = formatTime(current);
        }
        if (elements.totalTime) {
            elements.totalTime.textContent = formatTime(total);
        }
    }

    /**
     * Update play/pause button state
     */
    function updatePlayState(playing) {
        isPlaying = playing;

        if (elements.playIcon && elements.pauseIcon) {
            elements.playIcon.style.display = playing ? 'none' : 'block';
            elements.pauseIcon.style.display = playing ? 'block' : 'none';
        }
    }

    /**
     * Update volume icon based on volume level
     */
    function updateVolumeIcon() {
        // Icon update could be enhanced with different icons for muted/low/high
        if (elements.volumeBtn) {
            elements.volumeBtn.classList.toggle('muted', isMuted);
        }
    }

    /**
     * Format time in seconds to mm:ss
     */
    function formatTime(seconds) {
        if (isNaN(seconds) || !isFinite(seconds)) return '0:00';

        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    /**
     * Get current audio blob
     * @returns {Blob|null} The current audio blob
     */
    function getAudioBlob() {
        return currentBlob;
    }

    /**
     * Get current audio URL
     * @returns {string|null} The current audio URL
     */
    function getAudioUrl() {
        return currentAudioUrl;
    }

    /**
     * Get current playback state
     * @returns {Object} State object with current time, duration, playing status
     */
    function getState() {
        return {
            currentTime: audioElement?.currentTime || 0,
            duration: audioElement?.duration || 0,
            isPlaying: isPlaying,
            isMuted: isMuted,
            volume: audioElement?.volume || 1
        };
    }

    /**
     * Clean up resources
     */
    function destroy() {
        if (audioElement) {
            audioElement.pause();
            audioElement.src = '';
        }

        if (currentAudioUrl) {
            URL.revokeObjectURL(currentAudioUrl);
            currentAudioUrl = null;
        }

        currentBlob = null;
        isPlaying = false;
    }

    // Public API
    return {
        init,
        loadAudio,
        loadAudioFromUrl,
        play,
        pause,
        stop,
        togglePlayPause,
        seek,
        seekToPercentage,
        setVolume,
        toggleMute,
        getAudioBlob,
        getAudioUrl,
        getState,
        formatTime,
        destroy
    };
})();

// Make available globally
window.AudioPlayer = AudioPlayer;
