/** URLs dos arquivos aprovados; a arte so e carregada pelo manifesto data/assets.json. */
const approvedUrls = import.meta.glob("/assets/approved/**/*.{png,webp,svg}", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
export const urlOf = (file: string): string | undefined => approvedUrls[`/assets/approved/${file}`];
