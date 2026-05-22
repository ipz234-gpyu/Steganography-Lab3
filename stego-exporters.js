import { StegoResult } from './stego-models.js';

export const StegoExporters = {
    exportFile: (result, format) => {
        let contentToSave = "";
        let mimeType = "text/plain";
        let filename = "stego_output.txt";

        if (format === 'html') {
            if (result.type === 'html') {
                let htmlSpans = result.content.map(r => `<span style="color:#${r.color}">${r.text}</span>`).join('');
                contentToSave = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${htmlSpans.replace(/\n/g, '<br>')}</body></html>`;
            } else {
                contentToSave = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${result.content.replace(/\n/g, '<br>')}</body></html>`;
            }
            mimeType = "text/html";
            filename = "stego_output.html";
        } else {
            if (result.type === 'html') {
                contentToSave = result.content.map(r => r.text).join('');
            } else {
                contentToSave = result.content;
            }
        }

        const blob = new Blob([contentToSave], { type: mimeType });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.click();
        URL.revokeObjectURL(link.href);
    },

    parseFileContent: (rawContent, filename) => {
        const ext = filename.split('.').pop().toLowerCase();

        if (ext === 'html') {
            const parser = new DOMParser();
            const doc = parser.parseFromString(rawContent, 'text/html');
            const spans = doc.querySelectorAll('span');

            if (spans.length > 0) {
                const runs = Array.from(spans).map(span => {
                    let rawColor = span.style.color;
                    let hexColor = "000000";
                    if (rawColor.startsWith('rgb')) {
                        const rgb = rawColor.match(/\d+/g);
                        if (rgb) {
                            hexColor = ((1 << 24) + (+rgb[0] << 16) + (+rgb[1] << 8) + +rgb[2]).toString(16).slice(1).padStart(6, '0');
                        }
                    } else if (rawColor.startsWith('#')) {
                        hexColor = rawColor.substring(1);
                    }
                    let text = span.innerHTML.replace(/<br\s*[\/]?>/gi, "\n");
                    return { text: text, color: hexColor };
                });
                return new StegoResult('html', runs);
            }
        }

        const cleanText = ext === 'html' ? new DOMParser().parseFromString(rawContent, 'text/html').body.textContent : rawContent;
        return new StegoResult('plain', cleanText);
    }
};

window.StegoExporters = StegoExporters;