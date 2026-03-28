// OmniGuard Core Engine
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('analysis-form');
    const situationText = document.getElementById('situation-text');
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const filePreview = document.getElementById('file-preview-container');
    const analyzeBtn = document.getElementById('analyze-btn');
    const btnText = document.querySelector('.btn-text');
    const btnLoader = document.getElementById('btn-loader');
    const resultsContainer = document.getElementById('results-container');
    
    let uploadedFiles = [];

    // Drag & Drop Handling
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
            handleFiles(e.dataTransfer.files);
        }
    });

    dropZone.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', () => {
        if (fileInput.files.length) {
            handleFiles(fileInput.files);
        }
    });

    function handleFiles(files) {
        Array.from(files).forEach(file => {
            // Keep track for upload
            uploadedFiles.push(file);
            
            // Create preview chip
            const chip = document.createElement('div');
            chip.className = 'file-chip';
            chip.title = file.name;
            
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const img = document.createElement('img');
                    img.src = e.target.result;
                    img.className = 'file-thumbnail';
                    chip.appendChild(img);
                };
                reader.readAsDataURL(file);
            } else {
                chip.textContent = file.name;
            }
            
            filePreview.appendChild(chip);
        });
    }

    // Convert file to Base64 for Gemini Vision
    function fileToGenerativePart(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64Data = reader.result.split(',')[1];
                resolve({
                    inlineData: {
                        data: base64Data,
                        mimeType: file.type
                    }
                });
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    // Form Submission
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const apiKey = 'AIzaSyDR_gqQOBsAPNbyyjAseSVr-8qjT-mPNxo'; // Statically defined key
        const textContext = situationText.value.trim();

        if (!textContext && uploadedFiles.length === 0) {
            showError("Please provide some telemetry (text or files) to analyze.");
            return;
        }

        startLoading();

        try {
            // Real Gemini API Call
            await callGeminiAPI(apiKey, textContext, uploadedFiles);
        } catch (error) {
            showError(`Processing Error: ${error.message}`);
        } finally {
            stopLoading();
        }
    });

    async function callGeminiAPI(apiKey, textContext, files) {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
        
        const systemPrompt = `You are OmniGuard, a highly advanced universal action bridge AI. 
The user is providing unstructured, messy real-world inputs (text, voice transcripts, or images of chaotic events). 
Your objective is to instantly parse this chaos and convert it into structured, verified, and life-saving actions.

Return a highly structured Markdown response using this format:
1. **Critical Assessment**: 1-2 sentences summarizing the core danger.
2. **Immediate Life-Saving Actions (Triage)**: Bulleted list of immediate steps to take within 60 seconds.
3. **Dispatch & Routing**: Who needs to be notified (e.g. EMS, Fire, Hazmat) and with what specific info.
4. **Safety Warnings**: Critical hazards to avoid.

Do NOT simply summarize. Generate ACTIONABLE directives based on emergency management protocols. Use aggressive triage logic. Format with headers (##).`;

        let contents = [];
        
        // Prepare parts
        let parts = [{ text: systemPrompt + "\n\nRaw Input Telemetry:\n" + (textContext || "See attached data.") }];
        
        // Read file contents if images
        if (files.length > 0) {
            for (const file of files) {
                if (file.type.startsWith('image/')) {
                    const part = await fileToGenerativePart(file);
                    parts.push(part);
                } else if (file.type === 'text/plain') {
                    const text = await file.text();
                    parts[0].text += `\n\n[Attached File Data: ${file.name}]\n${text}`;
                }
            }
        }

        contents.push({ parts });

        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ contents })
        });

        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error?.message || "Failed to communicate with OmniGuard routing servers.");
        }

        if (data.candidates && data.candidates[0].content.parts[0].text) {
            renderResults(data.candidates[0].content.parts[0].text);
        } else {
            throw new Error("Received malformed signals from source.");
        }
    }

    function renderResults(markdownText) {
        resultsContainer.classList.remove('empty-state');
        
        // Use marked.js if available
        if (typeof marked !== 'undefined') {
            resultsContainer.innerHTML = `<div class="markdown-body">
                ${marked.parse(markdownText)}
            </div>`;
            
            // Post-process specific elements to look more premium
            const divs = resultsContainer.querySelectorAll('.markdown-body h2');
            divs.forEach(h2 => {
                h2.innerHTML = `<span class="radar-dot" style="display:inline-block; margin-right:8px; width:8px; height:8px"></span>${h2.innerText}`;
            });
        } else {
            // Fallback
            resultsContainer.innerHTML = `<div class="markdown-body"><pre>${markdownText}</pre></div>`;
        }
    }

    function showError(msg) {
        resultsContainer.classList.remove('empty-state');
        resultsContainer.innerHTML = `
            <div class="alert-item priority-high">
                <strong>SYSTEM FAILURE:</strong> ${msg}
            </div>
        `;
    }

    function startLoading() {
        analyzeBtn.disabled = true;
        btnText.classList.add('hidden');
        btnLoader.classList.remove('hidden');
        
        // Scan line effect in the result container
        resultsContainer.classList.add('empty-state');
        resultsContainer.innerHTML = `
            <div class="empty-message">
                <div class="loader"></div>
                <p>Decrypting unstructured input and synthesizing dispatch commands...</p>
            </div>
        `;
    }

    function stopLoading() {
        analyzeBtn.disabled = false;
        btnText.classList.remove('hidden');
        btnLoader.classList.add('hidden');
    }
});
