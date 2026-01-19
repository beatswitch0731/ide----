export const preloadVideo = (src: string): Promise<string> => {
    return new Promise((resolve, reject) => {
        // 1. Create Request
        fetch(src)
            .then(response => {
                if (!response.ok) throw new Error("Network response was not ok");
                return response.blob();
            })
            .then(blob => {
                // 2. Fetch automatically caches to Disk Cache
                console.log(`[Preload] Video cached: ${src}, Size: ${blob.size}`);
                resolve(src);
            })
            .catch(err => {
                console.warn("[Preload] Failed:", err);
                // Resolve anyway to avoid blocking
                resolve(src);
            });
    });
};
