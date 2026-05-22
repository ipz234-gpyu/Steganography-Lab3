import { StegoHelpers } from './stego-helpers.js';
import { StegoResult } from './stego-models.js';

export class ZeroWidthMethod {
    constructor() {
        this.zeroChar = '\u200B';
        this.oneChar = '\u200C';
    }

    calculateCapacity(coverText) { return coverText.length > 0 ? Infinity : 0; }

    embed(coverText, secretMessage) {
        if (!coverText) throw new Error("Текст-носій порожній.");
        if (!secretMessage) return new StegoResult('plain', coverText);

        const bits = StegoHelpers.textToBinaryString(secretMessage);
        let hiddenStr = "";
        for (const bit of bits) {
            hiddenStr += (bit === '0' ? this.zeroChar : this.oneChar);
        }

        const stegoText = coverText.slice(0, 1) + hiddenStr + coverText.slice(1);
        return new StegoResult('plain', stegoText);
    }

    extract(stegoData) {
        if (stegoData.type !== 'plain') throw new Error("Неправильний формат.");
        const text = stegoData.content;
        let binStr = "";
        for (const char of text) {
            if (char === this.zeroChar) binStr += '0';
            else if (char === this.oneChar) binStr += '1';
        }
        return StegoHelpers.binaryStringToText(binStr);
    }
}

export class CaseMethod {
    calculateCapacity(coverText) {
        const matches = coverText.match(/\p{L}/gu);
        return matches ? matches.length : 0;
    }

    embed(coverText, secretMessage) {
        const bits = StegoHelpers.textToBinaryString(secretMessage);
        const capacity = this.calculateCapacity(coverText);

        if (bits.length > capacity) throw new Error(`Текст занадто короткий. Треба літер: ${bits.length}, є: ${capacity}`);
        if (!bits) return new StegoResult('plain', coverText);

        let stegoText = "";
        let bitIndex = 0;

        for (const char of coverText) {
            if (/\p{L}/u.test(char) && bitIndex < bits.length) {
                stegoText += bits[bitIndex] === '1' ? char.toUpperCase() : char.toLowerCase();
                bitIndex++;
            } else {
                stegoText += char;
            }
        }
        return new StegoResult('plain', stegoText);
    }

    extract(stegoData) {
        const text = stegoData.content;
        let binStr = "";
        for (const char of text) {
            if (/\p{L}/u.test(char)) {
                binStr += (char === char.toUpperCase()) ? '1' : '0';
            }
        }
        return StegoHelpers.binaryStringToText(binStr);
    }
}

export class SpaceMethod {
    calculateCapacity(coverText) {
        const words = coverText.trim().split(/\s+/);
        return Math.max(0, words.length - 1);
    }

    embed(coverText, secretMessage) {
        const bits = StegoHelpers.textToBinaryString(secretMessage);
        const words = coverText.trim().split(/\s+/);
        const capacity = words.length - 1;

        if (bits.length > capacity) throw new Error(`Потрібно пробілів: ${bits.length}, є: ${capacity}`);
        if (!bits || words.length === 0) return new StegoResult('plain', coverText);

        let stegoText = words[0];
        for (let i = 0; i < words.length - 1; i++) {
            if (i < bits.length) {
                stegoText += (bits[i] === '1' ? "  " : " ");
            } else {
                stegoText += " ";
            }
            stegoText += words[i + 1];
        }
        return new StegoResult('plain', stegoText);
    }

    extract(stegoData) {
        const text = stegoData.content;
        let binStr = "";
        for (let i = 0; i < text.length; i++) {
            if (text[i] === ' ') {
                if (i + 1 < text.length && text[i + 1] === ' ') {
                    binStr += '1';
                    i++;
                } else {
                    binStr += '0';
                }
            }
        }
        return StegoHelpers.binaryStringToText(binStr);
    }
}

export class ColorMethod {
    constructor() {
        this.zeroColor = "000000";
        this.oneColor = "000001";
    }

    calculateCapacity(coverText) {
        return coverText.replace(/\s/g, '').length;
    }

    embed(coverText, secretMessage) {
        const bits = StegoHelpers.textToBinaryString(secretMessage);
        const capacity = this.calculateCapacity(coverText);

        if (bits.length > capacity) throw new Error(`Потрібно видимих символів: ${bits.length}, є: ${capacity}`);

        const runs = [];
        let bitIndex = 0;

        for (const char of coverText) {
            if (/\s/.test(char)) {
                runs.push({ text: char, color: this.zeroColor, isPayload: false });
                continue;
            }

            if (bitIndex < bits.length) {
                const col = bits[bitIndex] === '1' ? this.oneColor : this.zeroColor;
                runs.push({ text: char, color: col, isPayload: true, bit: bits[bitIndex] });
                bitIndex++;
            } else {
                runs.push({ text: char, color: this.zeroColor, isPayload: false });
            }
        }
        return new StegoResult('html', runs);
    }

    extract(stegoData) {
        if (stegoData.type !== 'html') throw new Error("Немає кольорів. Цей метод вимагає HTML структури.");

        let binStr = "";
        for (const run of stegoData.content) {
            const textLen = run.text.replace(/\s/g, '').length;
            for (let i = 0; i < textLen; i++) {
                if (run.color.toLowerCase() === this.oneColor) binStr += '1';
                else if (run.color.toLowerCase() === this.zeroColor) binStr += '0';
            }
        }
        return StegoHelpers.binaryStringToText(binStr);
    }
}

export class CaesarCipherDecorator {
    constructor(baseMethod, shift) {
        this.baseMethod = baseMethod;
        this.shift = parseInt(shift) || 0;
    }

    calculateCapacity(coverText) { return this.baseMethod.calculateCapacity(coverText); }

    embed(coverText, secretMessage) {
        const encrypted = this._shiftString(secretMessage, this.shift);
        return this.baseMethod.embed(coverText, encrypted);
    }

    extract(stegoData) {
        const extractedEncrypted = this.baseMethod.extract(stegoData);
        return this._shiftString(extractedEncrypted, -this.shift);
    }

    _shiftString(text, shiftAmt) {
        if (!text) return text;
        return String.fromCharCode(...text.split('').map(c => c.charCodeAt(0) + shiftAmt));
    }
}

window.ZeroWidthMethod = ZeroWidthMethod;
window.CaseMethod = CaseMethod;
window.SpaceMethod = SpaceMethod;
window.ColorMethod = ColorMethod;
window.CaesarCipherDecorator = CaesarCipherDecorator;