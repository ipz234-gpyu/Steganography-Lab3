import { StegoHelpers } from './stego-helpers.js';
import { ZeroWidthMethod, CaseMethod, SpaceMethod, ColorMethod, CaesarCipherDecorator } from './stego-methods.js';
import { StegoExporters } from './stego-exporters.js';

export const AppUI = {
    currentResult: null,
    uploadedFileContent: null,
    uploadedFileName: "",

    getStrategy: (mode) => {
        const radioName = mode === 'embed' ? 'stegoMethod' : 'extractMethod';
        const methodKey = document.querySelector(`input[name="${radioName}"]:checked`)?.value || 'zeroWidth';

        let strategy;
        switch (methodKey) {
            case 'case': strategy = new CaseMethod(); break;
            case 'space': strategy = new SpaceMethod(); break;
            case 'color': strategy = new ColorMethod(); break;
            default: strategy = new ZeroWidthMethod(); break;
        }

        const useCaesar = document.getElementById(mode === 'embed' ? 'useCaesar' : 'extractUseCaesar').checked;
        if (useCaesar) {
            const shift = document.getElementById(mode === 'embed' ? 'caesarShift' : 'extractCaesarShift').value;
            strategy = new CaesarCipherDecorator(strategy, shift);
        }

        return strategy;
    },

    executeEmbedding: () => {
        const cover = document.getElementById('input-cover-text').value;
        const secret = document.getElementById('input-secret-text').value;

        if (!cover || !secret) return alert("Заповніть текст-носій та секретне повідомлення!");

        try {
            const strategy = AppUI.getStrategy('embed');
            const capacity = strategy.calculateCapacity(cover);
            const requiredBits = StegoHelpers.textToBinaryString(secret).length;

            if (requiredBits > capacity) {
                alert(`Помилка: не вистачає місткості! Потрібно ${requiredBits} біт, є ${capacity}.`);
                return;
            }

            AppUI.currentResult = strategy.embed(cover, secret);

            const selectedMethodLabel = document.querySelector('input[name="stegoMethod"]:checked').nextElementSibling.textContent;

            const statsBox = document.getElementById('embed-stats');
            statsBox.classList.remove('hidden');
            statsBox.innerHTML = `
                        <div style="color: var(--accent-mint); font-weight: bold; margin-bottom: 0.5rem;">[+] Операція успішна</div>
                        <div>> Метод: <span class="term-highlight">${selectedMethodLabel}</span></div>
                        <div>> Об'єм секрету: <span class="term-highlight">${secret.length} симв. (${requiredBits} біт)</span></div>
                        <div>> Місткість носія: ${capacity === Infinity ? 'Безмежна (∞)' : capacity + ' біт'}</div>
                        <div>> Залишок: ${capacity === Infinity ? '∞' : (capacity - requiredBits)} біт</div>
                    `;

            const currentMethodKey = document.querySelector('input[name="stegoMethod"]:checked').value;
            AppUI.renderVisualizer(AppUI.currentResult, currentMethodKey);

            document.getElementById('export-panel').classList.remove('hidden');
            const isColorMethod = currentMethodKey === 'color';
            document.getElementById('btn-save-txt').disabled = isColorMethod;

        } catch (err) {
            alert("Помилка алгоритму: " + err.message);
        }
    },

    renderVisualizer: (result, methodKey) => {
        const vis = document.getElementById('embed-visualizer');
        vis.innerHTML = "";

        if (result.type === 'html') {
            result.content.forEach(run => {
                const span = document.createElement('span');
                span.textContent = run.text;
                if (run.color === "000001") {
                    span.className = "vis-color-payload";
                    span.title = "Схований біт: 1";
                    span.style.color = "#3b82f6";
                } else if (run.isPayload) {
                    span.title = "Схований біт: 0";
                    span.style.color = "#ef4444";
                }
                vis.appendChild(span);
            });
        } else {
            const text = result.content;
            if (methodKey === 'zeroWidth') {
                for (const char of text) {
                    if (char === '\u200B') {
                        const m = document.createElement('span'); m.className = 'vis-zero'; m.textContent = '[0]'; vis.appendChild(m);
                    } else if (char === '\u200C') {
                        const m = document.createElement('span'); m.className = 'vis-one'; m.textContent = '[1]'; vis.appendChild(m);
                    } else {
                        vis.appendChild(document.createTextNode(char));
                    }
                }
            } else if (methodKey === 'space') {
                vis.textContent = text;
            } else {
                vis.textContent = text;
            }
        }
    },

    exportResult: (format) => {
        if (!AppUI.currentResult) return;
        StegoExporters.exportFile(AppUI.currentResult, format);
    },

    handleFileUpload: (event) => {
        const file = event.target.files[0];
        if (!file) return;

        AppUI.uploadedFileName = file.name;
        document.getElementById('upload-filename').textContent = "Готово: " + file.name;

        const reader = new FileReader();
        reader.onload = (e) => {
            AppUI.uploadedFileContent = e.target.result;
        };
        reader.readAsText(file);
    },

    executeExtraction: () => {
        if (!AppUI.uploadedFileContent) return alert("Спочатку завантажте файл!");

        try {
            const parsedData = StegoExporters.parseFileContent(AppUI.uploadedFileContent, AppUI.uploadedFileName);
            const strategy = AppUI.getStrategy('extract');

            const extractedText = strategy.extract(parsedData);

            const term = document.getElementById('extract-terminal');
            term.innerHTML = `<span class="term-highlight">Розшифроване повідомлення:</span><br><br>${extractedText || '<span class="term-amber">Даних не знайдено або файл порожній.</span>'}`;

        } catch (err) {
            alert("Помилка розшифровки: " + err.message);
        }
    }
};

export function switchView(viewId) {
    document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
    document.querySelectorAll('.deck-view').forEach(view => view.classList.remove('active'));

    document.getElementById(`nav-${viewId}`).classList.add('active');
    document.getElementById(`view-${viewId}`).classList.add('active');
}

window.AppUI = AppUI;
window.switchView = switchView;