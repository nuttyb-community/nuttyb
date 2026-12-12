/** Makes the browser download text as a file */
export function downloadTextFile(fileName: string, text: string): void {
    const url = URL.createObjectURL(new Blob([text]));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
}
