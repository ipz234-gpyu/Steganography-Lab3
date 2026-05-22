export const StegoHelpers = {
    textToBinaryString: (text) => {
        if (!text) return "";
        const bytes = new TextEncoder().encode(text);
        return Array.from(bytes).map(b => b.toString(2).padStart(8, '0')).join('');
    },
    binaryStringToText: (binStr) => {
        if (!binStr) return "";
        const bytes = [];
        for (let i = 0; i <= binStr.length - 8; i += 8) {
            const byteVal = parseInt(binStr.substring(i, i + 8), 2);
            if (byteVal === 0) break;
            bytes.push(byteVal);
        }
        return new TextDecoder("utf-8").decode(new Uint8Array(bytes));
    }
};

window.StegoHelpers = StegoHelpers;