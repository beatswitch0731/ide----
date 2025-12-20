import { useState, useEffect } from 'react';

export interface GameAssets {
    tree1: HTMLImageElement;
    bush1: HTMLImageElement;
    loaded: boolean;
}

export const useAssetLoader = (): GameAssets => {
    const [assets, setAssets] = useState<GameAssets>({
        tree1: new Image(),
        bush1: new Image(),
        loaded: false
    });

    useEffect(() => {
        const tree1 = new Image();
        const bush1 = new Image();

        // Asset paths
        tree1.src = '/assets/mapplants/Tree1a.png';
        bush1.src = '/assets/mapplants/Brush2a.png';

        let loadCount = 0;
        const total = 2;

        const checkLoad = () => {
            loadCount++;
            if (loadCount === total) {
                console.log('All vegetation assets loaded');
                setAssets({
                    tree1,
                    bush1,
                    loaded: true
                });
            }
        };

        tree1.onload = checkLoad;
        bush1.onload = checkLoad;

        // Error handling - Still count as "loaded" (but failed) so we don't block the others
        tree1.onerror = (e) => { console.error('Failed to load Tree1a.png', e); checkLoad(); };
        bush1.onerror = (e) => { console.error('Failed to load Brush2a.png', e); checkLoad(); };

    }, []);

    return assets;
};
