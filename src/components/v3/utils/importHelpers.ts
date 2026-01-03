
export interface ImportedRow {
    [key: string]: string;
}

export const parsePasteData = (text: string): ImportedRow[] => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) return [];

    const headers = lines[0].split('\t').map(h => h.trim());
    const data: ImportedRow[] = [];

    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split('\t');
        const row: ImportedRow = {};
        headers.forEach((h, index) => {
            row[h] = values[index]?.trim() || '';
        });
        data.push(row);
    }
    return data;
};

export const guessColumnMapping = (headers: string[]): Record<string, string> => {
    const map: Record<string, string> = {};
    headers.forEach(h => {
        const lower = h.toLowerCase();
        if (lower.includes('name')) {
            if (lower.includes('first')) map[h] = 'firstName';
            else if (lower.includes('last')) map[h] = 'lastName';
            else map[h] = 'fullName';
        } else if (lower.includes('email')) map[h] = 'email';
        else if (lower.includes('sport')) map[h] = 'sport';
        else if (lower.includes('pos')) map[h] = 'position';
        else if (lower.includes('grad') || lower.includes('year') || lower.includes('class')) map[h] = 'cohort';
        else if (lower.includes('gpa')) map[h] = 'gpa';
        else if (lower.includes('sat')) map[h] = 'sat';
        else if (lower.includes('dob') || lower.includes('birth')) map[h] = 'dob';
        else if (lower.includes('citizen') || lower.includes('country')) map[h] = 'citizenship';
        else if (lower.includes('height')) map[h] = 'height';
        else if (lower.includes('weight')) map[h] = 'weight';
        else if (lower.includes('video') || lower.includes('highlight') || lower.includes('url')) map[h] = 'highlightVideo';
        else if (lower.includes('budget')) map[h] = 'budget';
    });
    return map;
};

export const cleanValue = (fieldId: string, value: string): any => {
    if (!value) return null;
    if (fieldId === 'gpa' || fieldId === 'height' || fieldId === 'weight' || fieldId === 'budget' || fieldId.includes('score')) {
        const num = parseFloat(value.replace(/[^0-9.]/g, ''));
        return isNaN(num) ? 0 : num;
    }
    if (fieldId === 'sat') {
        const num = parseInt(value.replace(/[^0-9]/g, ''));
        return isNaN(num) ? 0 : num;
    }
    return value;
};
