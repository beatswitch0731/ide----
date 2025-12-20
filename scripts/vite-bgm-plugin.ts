import { Plugin } from 'vite';
import fs from 'fs';
import path from 'path';

/**
 * Vite 插件：提供 /api/bgm-list API 端点
 * 动态扫描 public/bgm/ 目录并返回音频文件列表
 */
export function viteBgmPlugin(): Plugin {
    return {
        name: 'vite-bgm-plugin',
        configureServer(server) {
            server.middlewares.use('/api/bgm-list', (req, res) => {
                const bgmDir = path.resolve(process.cwd(), 'public/bgm');

                try {
                    if (!fs.existsSync(bgmDir)) {
                        res.writeHead(200, { 'Content-Type': 'application/json' });
                        res.end(JSON.stringify({ tracks: [] }));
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

                            // 从文件名提取歌曲信息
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

                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({
                        tracks,
                        count: tracks.length,
                        scannedAt: new Date().toISOString()
                    }));
                } catch (error) {
                    console.error('[BGM Plugin] Error scanning bgm folder:', error);
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Failed to scan bgm folder' }));
                }
            });
        }
    };
}

function formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

export default viteBgmPlugin;
