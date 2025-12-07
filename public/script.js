/**
 * Document Classifier - Client-Side JavaScript
 * 
 * Handles file upload form submission, AJAX requests, and UI updates
 */

(function() {
    'use strict';

    // DOM Elements
    const uploadForm = document.getElementById('uploadForm');
    const fileInput = document.getElementById('fileInput');
    const fileName = document.getElementById('fileName');
    const submitBtn = document.getElementById('submitBtn');
    const loading = document.getElementById('loading');
    const errorMessage = document.getElementById('errorMessage');
    const errorText = document.getElementById('errorText');

    /**
     * Initialize event listeners
     */
    function init() {
        if (uploadForm) {
            uploadForm.addEventListener('submit', handleFormSubmit);
        }

        if (fileInput) {
            fileInput.addEventListener('change', handleFileSelect);
            
            // Drag and drop support
            const fileLabel = fileInput.nextElementSibling;
            if (fileLabel) {
                fileLabel.addEventListener('dragover', handleDragOver);
                fileLabel.addEventListener('dragleave', handleDragLeave);
                fileLabel.addEventListener('drop', handleDrop);
            }
        }
    }

    /**
     * Handle file selection
     */
    function handleFileSelect(event) {
        const file = event.target.files[0];
        if (file) {
            displayFileName(file.name);
            hideError();
        }
    }

    /**
     * Display selected filename
     */
    function displayFileName(name) {
        if (fileName) {
            fileName.textContent = name;
            fileName.style.display = 'block';
        }
    }

    /**
     * Handle drag over event
     */
    function handleDragOver(event) {
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.style.borderColor = '#4f46e5';
        event.currentTarget.style.background = '#f0f4ff';
    }

    /**
     * Handle drag leave event
     */
    function handleDragLeave(event) {
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.style.borderColor = '#e5e7eb';
        event.currentTarget.style.background = '#f9fafb';
    }

    /**
     * Handle drop event
     */
    function handleDrop(event) {
        event.preventDefault();
        event.stopPropagation();
        
        const fileLabel = event.currentTarget;
        fileLabel.style.borderColor = '#e5e7eb';
        fileLabel.style.background = '#f9fafb';

        const files = event.dataTransfer.files;
        if (files.length > 0) {
            fileInput.files = files;
            displayFileName(files[0].name);
            hideError();
        }
    }

    /**
     * Handle form submission
     */
    async function handleFormSubmit(event) {
        event.preventDefault();

        // Validate file selection
        if (!fileInput.files || fileInput.files.length === 0) {
            showError('Please select a file to upload');
            return;
        }

        const file = fileInput.files[0];

        // Validate file size (10MB limit)
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSize) {
            showError('File is too large. Maximum size is 10MB.');
            return;
        }

        // Prepare form data
        const formData = new FormData();
        formData.append('file', file);

        // Show loading state
        showLoading();
        hideError();
        disableForm();

        try {
            // Send AJAX request
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            // Hide loading state
            hideLoading();

            if (result.success) {
                // Store result in sessionStorage
                sessionStorage.setItem('classificationResult', JSON.stringify(result));
                
                // Redirect to results page
                window.location.href = '/result';
            } else {
                // Show error message
                showError(result.error || 'Failed to classify file');
                enableForm();
            }

        } catch (error) {
            console.error('Upload error:', error);
            hideLoading();
            showError('Network error. Please check your connection and try again.');
            enableForm();
        }
    }

    /**
     * Show loading indicator
     */
    function showLoading() {
        if (loading) {
            loading.style.display = 'block';
        }
    }

    /**
     * Hide loading indicator
     */
    function hideLoading() {
        if (loading) {
            loading.style.display = 'none';
        }
    }

    /**
     * Show error message
     */
    function showError(message) {
        if (errorMessage && errorText) {
            errorText.textContent = message;
            errorMessage.style.display = 'flex';
            
            // Auto-hide after 5 seconds
            setTimeout(hideError, 5000);
        }
    }

    /**
     * Hide error message
     */
    function hideError() {
        if (errorMessage) {
            errorMessage.style.display = 'none';
        }
    }

    /**
     * Disable form during upload
     */
    function disableForm() {
        if (fileInput) {
            fileInput.disabled = true;
        }
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.style.opacity = '0.6';
        }
    }

    /**
     * Enable form after upload
     */
    function enableForm() {
        if (fileInput) {
            fileInput.disabled = false;
        }
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.style.opacity = '1';
        }
    }

    /**
     * Format file size for display
     */
    function formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    }

    /**
     * Validate file before upload
     */
    function validateFile(file) {
        const maxSize = 10 * 1024 * 1024; // 10MB
        
        if (!file) {
            return { valid: false, error: 'No file selected' };
        }

        if (file.size > maxSize) {
            return { 
                valid: false, 
                error: `File is too large (${formatFileSize(file.size)}). Maximum size is 10MB.` 
            };
        }

        if (file.size === 0) {
            return { valid: false, error: 'File is empty' };
        }

        return { valid: true };
    }

    // Initialize on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
