// These are loaded from CDNs in index.html, so we declare them here to satisfy TypeScript.
declare var pdfjsLib: any;
declare var XLSX: any;
declare var mammoth: any;

// Set up the PDF.js worker.
if (typeof pdfjsLib !== 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;
}

const parseTxtFromArrayBuffer = (buffer: ArrayBuffer): Promise<string> => {
    return Promise.resolve(new TextDecoder().decode(buffer));
};

const parsePdfFromArrayBuffer = async (buffer: ArrayBuffer): Promise<string> => {
    try {
        const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
        let content = '';
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            content += textContent.items.map((item: any) => item.str).join(' ');
            content += '\n'; // Add a newline between pages
        }
        return content;
    } catch (error) {
        throw new Error(`Error parsing PDF: ${error}`);
    }
};

const parseXlsxFromArrayBuffer = (buffer: ArrayBuffer): Promise<string> => {
    try {
        const data = new Uint8Array(buffer);
        const workbook = XLSX.read(data, { type: 'array' });
        let content = '';
        workbook.SheetNames.forEach(sheetName => {
            content += `Sheet: ${sheetName}\n\n`;
            const worksheet = workbook.Sheets[sheetName];
            const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
            jsonData.forEach((row: any) => {
                content += (row as any[]).join(', ') + '\n';
            });
            content += '\n';
        });
        return Promise.resolve(content);
    } catch (error) {
        return Promise.reject(new Error(`Error parsing XLSX: ${error}`));
    }
};

const parseDocxFromArrayBuffer = async (buffer: ArrayBuffer): Promise<string> => {
    try {
        const result = await mammoth.extractRawText({ arrayBuffer: buffer });
        return result.value;
    } catch (error) {
        throw new Error(`Error parsing DOCX: ${error}`);
    }
};

// FIX: Add parseFile and parseFiles functions to handle file uploads.
const parseFile = async (file: File): Promise<string> => {
    const buffer = await file.arrayBuffer();
    const extension = file.name.split('.').pop()?.toLowerCase();

    switch (extension) {
        case 'txt':
            return parseTxtFromArrayBuffer(buffer);
        case 'pdf':
            return parsePdfFromArrayBuffer(buffer);
        case 'xlsx':
            return parseXlsxFromArrayBuffer(buffer);
        case 'docx':
            return parseDocxFromArrayBuffer(buffer);
        default:
            if (file.type.startsWith('text/')) {
                return parseTxtFromArrayBuffer(buffer);
            }
            throw new Error(`Unsupported file type: .${extension}`);
    }
};

export const parseFiles = async (files: FileList): Promise<string> => {
    const promises = Array.from(files).map(file => parseFile(file));
    const contents = await Promise.all(promises);
    return contents.join('\n\n--- Hết tệp ---\n\n');
};


export const parseFileFromPath = async (path: string): Promise<string> => {
    const response = await fetch(path);
    if (!response.ok) {
        throw new Error(`Failed to fetch file: ${path} (${response.statusText})`);
    }
    const buffer = await response.arrayBuffer();
    const extension = path.split('.').pop()?.toLowerCase();

    switch (extension) {
        case 'txt':
            return parseTxtFromArrayBuffer(buffer);
        case 'pdf':
            return parsePdfFromArrayBuffer(buffer);
        case 'xlsx':
            return parseXlsxFromArrayBuffer(buffer);
        case 'docx':
            return parseDocxFromArrayBuffer(buffer);
        default:
            return Promise.reject(new Error(`Unsupported file type: .${extension}`));
    }
};
