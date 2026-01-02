import { useRef } from 'react';
import { Entity } from '@/types';
import { SpatialHash } from '@/systems/spatialHash';

export const useGameEntities = () => {
    const enemiesRef = useRef<Entity[]>([]);
    const projectilesRef = useRef<Entity[]>([]);
    const particlesRef = useRef<Entity[]>([]);
    const itemsRef = useRef<Entity[]>([]);
    const decorationsRef = useRef<Entity[]>([]);
    const shrinesRef = useRef<Entity[]>([]);
    const propsRef = useRef<Entity[]>([]);
    const boatsRef = useRef<Entity[]>([]);
    const portalRef = useRef<Entity | null>(null);

    const spatialHashRef = useRef<SpatialHash>(new SpatialHash(150));

    return {
        enemiesRef,
        projectilesRef,
        particlesRef,
        itemsRef,
        decorationsRef,
        shrinesRef,
        propsRef,
        boatsRef,
        portalRef,
        spatialHashRef
    };
};
