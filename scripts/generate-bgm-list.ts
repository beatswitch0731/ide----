/**
 * 预构建脚本：生成静态 BGM 列表 JSON 文件
 * 用于 Cloudflare Pages 等静态托管环境
 * 
 * 运行: npx tsx scripts/generate-bgm-list.ts
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function generateBgmList() {
    const bgmDir = path.resolve(__dirname, '../public/bgm');
    const outputPath = path.resolve(__dirname, '../public/bgm-list.json');

    console.log('[generate-bgm-list] 扫描目录:', bgmDir);

    if (!fs.existsSync(bgmDir)) {
        console.log('[generate-bgm-list] BGM 目录不存在，创建空列表');
        fs.writeFileSync(outputPath, JSON.stringify({ tracks: [], count: 0 }, null, 2));
        return;
    }

    const files = fs.readdirSync(bgmDir);
    const audioExtensions = ['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac'];

    const tracks = files
        .filter(file => {
            const ext = path.extname(file).toLowerCase();
            return audioExtensions.includes(ext);
        })
        .map(file => {
            const filePath = path.join(bgmDir, file);
            const stats = fs.statSync(filePath);
            const nameWithoutExt = path.basename(file, path.extname(file));

            return {
                id: Buffer.from(file).toString('base64'),
                filename: file,
                name: nameWithoutExt,
                path: `/bgm/${encodeURIComponent(file)}`,
                size: stats.size,
                sizeFormatted: formatFileSize(stats.size),
                modifiedAt: stats.mtime.toISOString()
            };
        })
        .sort((a, b) => a.name.localeCompare(b.name));

    const result = {
        tracks,
        count: tracks.length,
        generatedAt: new Date().toISOString()
    };

    fs.writeFileSync(outputPath, JSON.stringify(result, null, 2));
    console.log(`[generate-bgm-list] ✅ 已生成 ${tracks.length} 首曲目到 ${outputPath}`);
}

generateBgmList();
