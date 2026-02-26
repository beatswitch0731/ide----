/**
 * 优化后的视频预加载逻辑
 * 不再使用 fetch(blob) 阻塞式加载，而是通过创建一个隐藏的 Video 元素
 * 触发浏览器的预缓存和流式分片下载逻辑（HTTP 206）。
 */
export const preloadVideo = (src: string): Promise<string> => {
    return new Promise((resolve) => {
        const video = document.createElement('video');
        video.preload = 'auto';
        video.muted = true;

        // 当元数据加载完成后即可视为“预加载已开始”
        // 实际上浏览器会继续在后台下载片段
        video.onloadedmetadata = () => {
            console.log(`[Preload] Video metadata loaded: ${src}`);
            resolve(src);
        };

        video.onerror = (err) => {
            console.warn("[Preload] Video hint failed:", err);
            resolve(src);
        };

        video.src = src;
    });
};
