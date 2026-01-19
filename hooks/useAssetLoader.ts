import { useState, useEffect } from 'react';

export interface GameAssets {
    tree1: HTMLImageElement;
    bush1: HTMLImageElement;
    hollowTree: HTMLImageElement;
    greenBush: HTMLImageElement;
    cherry1: HTMLImageElement;
    cherry2: HTMLImageElement;
    // smoke1: HTMLImageElement; // [DISABLED] Asset missing
    jiuQiSword: HTMLImageElement;
    loaded: boolean;
}

export const useAssetLoader = (): GameAssets => {
    const [assets, setAssets] = useState<GameAssets>({
        tree1: new Image(),
        bush1: new Image(),
        hollowTree: new Image(),
        greenBush: new Image(),
        cherry1: new Image(),
        cherry2: new Image(),
        smoke1: new Image(), // Placeholder, not loaded
        jiuQiSword: new Image(),
        loaded: false
    });

    useEffect(() => {
        const tree1 = new Image();
        const bush1 = new Image();
        const hollowTree = new Image();
        const greenBush = new Image();
        const cherry1 = new Image();
        const cherry2 = new Image();
        // const smoke1 = new Image(); // [DISABLED]
        const jiuQiSword = new Image();

        // Asset paths
        tree1.src = '/assets/mapplants/Tree1a.png';
        bush1.src = '/assets/mapplants/Brush2a.png';
        hollowTree.src = '/assets/mapplants/Tree1a.png'; // [FIX] Fallback for missing Tree.png
        greenBush.src = `/assets/mapplants/树丛_processed.png?v=${Date.now()}`;
        cherry1.src = `/assets/mapplants/CherryBlossom1_processed.png?v=${Date.now()}`;
        cherry2.src = '/assets/mapplants/可用资产库/CherryBlossom2.png';
        // smoke1.src = '/assets/vfx/particles_smoke.png'; // [DISABLED] File missing
        jiuQiSword.src = '/assets/effects/jiu_qi_sword.png';

        let loadCount = 0;
        const total = 7; // [FIX] Was 8, reduced after disabling smoke1

        const checkLoad = () => {
            loadCount++;
            if (loadCount === total) {
                console.log('All vegetation assets loaded');
                setAssets({
                    tree1,
                    bush1,
                    hollowTree,
                    greenBush,
                    cherry1,
                    cherry2,
                    smoke1: new Image(), // Placeholder
                    jiuQiSword,
                    loaded: true
                });
            }
        };

        tree1.onload = checkLoad;
        bush1.onload = checkLoad;

        // Error handling - Still count as "loaded" (but failed) so we don't block the others
        tree1.onerror = (e) => { console.error('Failed to load Tree1a.png', e); checkLoad(); };
        bush1.onerror = (e) => { console.error('Failed to load Brush2a.png', e); checkLoad(); };
        hollowTree.onload = checkLoad;
        hollowTree.onerror = (e) => { console.error('Failed to load Tree.png', e); checkLoad(); };
        greenBush.onload = checkLoad;
        greenBush.onerror = (e) => { console.error('Failed to load 树丛.png', e); checkLoad(); };
        cherry1.onload = checkLoad;
        cherry1.onerror = (e) => { console.error('Failed to load CherryBlossom1.png', e); checkLoad(); };
        cherry2.onload = checkLoad;
        cherry2.onerror = (e) => { console.error('Failed to load CherryBlossom2.png', e); checkLoad(); };
        // smoke1.onload = checkLoad; // [DISABLED]
        // smoke1.onerror = (e) => { console.error('Failed to load particles_smoke.png', e); checkLoad(); };
        jiuQiSword.onload = checkLoad;
        jiuQiSword.onerror = (e) => { console.error('Failed to load jiu_qi_sword.png', e); checkLoad(); };

    }, []);

    return assets;
};
