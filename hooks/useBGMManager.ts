import { useState, useEffect } from 'react';
import NewAudioManager from '../services/AudioManager';

export type InternalBgmStyle = 'SPIRIT' | 'SUNFLOWER' | 'TIANYA' | 'COMFORTABLE';

/**
 * useBGMManager - Centralized hook for background music management
 * 
 * Extracts BGM state and switching logic from GameCanvas to reduce noise
 * when modifying gameplay code.
 */
export const useBGMManager = (bgmSource: 'INTERNAL' | 'EXTERNAL', bgmVolume: number) => {
    const [trackList, setTrackList] = useState<any[]>([]);
    const [shuffleMode, setShuffleMode] = useState(false);
    const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
    const [localTrackName, setLocalTrackName] = useState('无歌曲');
    const [internalBgmStyle, setInternalBgmStyle] = useState<InternalBgmStyle>('SPIRIT');

    // Initialize BGM on mount
    useEffect(() => {
        NewAudioManager.init();
        const tracks = NewAudioManager.getAllTracks();
        setTrackList(tracks);

        // Subscribe to track change events
        NewAudioManager.setOnTrackChange((index: number, name: string) => {
            setLocalTrackName(name);
            setCurrentTrackIndex(index);
        });

        NewAudioManager.setBgmVolume(bgmVolume);

        return () => { NewAudioManager.stopBGM(); };
    }, []);

    // Switch internal BGM style
    useEffect(() => {
        if (bgmSource === 'INTERNAL') {
            NewAudioManager.stopBGM();
            switch (internalBgmStyle) {
                case 'SPIRIT': NewAudioManager.startSpiritOfSwordBGM(); break;
                case 'SUNFLOWER': NewAudioManager.startSunflowerBGM(); break;
                case 'TIANYA': NewAudioManager.startTianYaBGM(); break;
                case 'COMFORTABLE': NewAudioManager.startComfortableBGM(); break;
            }
        }
    }, [bgmSource, internalBgmStyle]);

    // Track management handlers
    const handleNextTrack = () => NewAudioManager.nextTrack();
    const handlePrevTrack = () => NewAudioManager.prevTrack();

    const handlePlayTrack = (index: number) => {
        NewAudioManager.playTrackByIndex(index);
        setCurrentTrackIndex(index);
        setLocalTrackName(NewAudioManager.getCurrentTrackName());
    };

    const handleAddTrack = async (file: File) => {
        await NewAudioManager.addUserTrack(file);
        setTrackList(NewAudioManager.getAllTracks());
    };

    const handleRemoveTrack = async (trackId: string) => {
        await NewAudioManager.removeUserTrack(trackId);
        setTrackList(NewAudioManager.getAllTracks());
    };

    const handleSetShuffleMode = (enabled: boolean) => {
        setShuffleMode(enabled);
        NewAudioManager.setShuffleMode(enabled);
    };

    return {
        trackList,
        shuffleMode,
        currentTrackIndex,
        localTrackName,
        internalBgmStyle,
        setInternalBgmStyle,

        // Handlers
        handleNextTrack,
        handlePrevTrack,
        handlePlayTrack,
        handleAddTrack,
        handleRemoveTrack,
        handleSetShuffleMode,
    };
};

export type BGMManager = ReturnType<typeof useBGMManager>;
