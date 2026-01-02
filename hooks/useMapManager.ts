import { useRef } from 'react';
import { TileType, MapType } from '@/types';

export const useMapManager = () => {
    const mapRef = useRef<TileType[][]>([]);
    const mapSeedsRef = useRef<number[]>([]);
    const groundDecorationsRef = useRef<{ x: number, y: number, type: number, size: number, rotation: number }[]>([]);
    const waterRegionsRef = useRef<{ x: number, y: number, w: number, h: number }[]>([]);
    const ripplesRef = useRef<{ x: number, y: number, r: number, a: number }[]>([]);

    return {
        mapRef,
        mapSeedsRef,
        groundDecorationsRef,
        waterRegionsRef,
        ripplesRef
    };
};
