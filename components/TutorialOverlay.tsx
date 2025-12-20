import React, { useState, useEffect } from 'react';

// Tutorial content - 4 pages
const TUTORIAL_PAGES = [
    {
        title: "基础操作",
        tips: [
            { icon: "🎮", text: "WASD 键移动角色" },
            { icon: "🖱️", text: "鼠标控制瞄准方向" },
            { icon: "⚔️", text: "左键 / 空格 进行攻击" },
            { icon: "🏃", text: "按 Shift 闪避/冲刺" },
        ]
    },
    {
        title: "技能系统",
        tips: [
            { icon: "1️⃣", text: "按 1/2/3/4 释放技能" },
            { icon: "⏱️", text: "技能有冷却时间，请合理使用" },
            { icon: "💠", text: "右下角显示技能图标和冷却" },
            { icon: "✨", text: "强化可以增强技能效果" },
        ]
    },
    {
        title: "升级系统",
        tips: [
            { icon: "💀", text: "击杀敌人获得经验值" },
            { icon: "⬆️", text: "升级时可选择强化能力" },
            { icon: "🔮", text: "强化效果在本局永久生效" },
            { icon: "🎲", text: "每次升级有3个随机选项" },
        ]
    },
    {
        title: "Boss 战",
        tips: [
            { icon: "👹", text: "清完波次后出现 Boss" },
            { icon: "⚠️", text: "Boss 有多种技能，注意躲避！" },
            { icon: "🏆", text: "击败 Boss 获得传奇奖励" },
            { icon: "💪", text: "祝你好运，勇士！" },
        ]
    }
];

interface TutorialOverlayProps {
    onClose: () => void;
}

const TutorialOverlay: React.FC<TutorialOverlayProps> = ({ onClose }) => {
    const [currentPage, setCurrentPage] = useState(0);
    const [animationKey, setAnimationKey] = useState(0);

    const totalPages = TUTORIAL_PAGES.length;
    const page = TUTORIAL_PAGES[currentPage];

    // Reset animation when page changes
    useEffect(() => {
        setAnimationKey(prev => prev + 1);
    }, [currentPage]);

    const handleNextPage = () => {
        if (currentPage < totalPages - 1) {
            setCurrentPage(currentPage + 1);
        } else {
            handleSkip();
        }
    };

    const handlePrevPage = () => {
        if (currentPage > 0) {
            setCurrentPage(currentPage - 1);
        }
    };

    const handleSkip = () => {
        // Save to localStorage so tutorial doesn't show again
        localStorage.setItem('tutorialSeen', 'true');
        onClose();
    };

    return (
        <div style={styles.overlay}>
            <div style={styles.container}>
                {/* Header */}
                <div style={styles.header}>
                    <span style={styles.bookIcon}>📖</span>
                    <span style={styles.title}>新手指南</span>
                    <span style={styles.pageIndicator}>({currentPage + 1}/{totalPages})</span>
                </div>

                {/* Page Title */}
                <div style={styles.pageTitle}>{page.title}</div>

                {/* Tips with danmaku animation */}
                <div style={styles.tipsContainer} key={animationKey}>
                    {page.tips.map((tip, index) => (
                        <div
                            key={index}
                            style={{
                                ...styles.tipRow,
                                animation: `slideIn 0.5s ease-out ${index * 0.15}s both`
                            }}
                        >
                            <span style={styles.tipIcon}>{tip.icon}</span>
                            <span style={styles.tipText}>{tip.text}</span>
                        </div>
                    ))}
                </div>

                {/* Navigation */}
                <div style={styles.navigation}>
                    <button
                        style={{
                            ...styles.navButton,
                            opacity: currentPage > 0 ? 1 : 0.3,
                            cursor: currentPage > 0 ? 'pointer' : 'default'
                        }}
                        onClick={handlePrevPage}
                        disabled={currentPage === 0}
                    >
                        ◀ 上一页
                    </button>

                    {/* Page dots */}
                    <div style={styles.dots}>
                        {TUTORIAL_PAGES.map((_, i) => (
                            <span
                                key={i}
                                style={{
                                    ...styles.dot,
                                    backgroundColor: i === currentPage ? '#4ade80' : '#475569'
                                }}
                            />
                        ))}
                    </div>

                    <button
                        style={styles.navButton}
                        onClick={handleNextPage}
                    >
                        {currentPage < totalPages - 1 ? '下一页 ▶' : '开始游戏 ▶'}
                    </button>
                </div>

                {/* Skip button */}
                <button style={styles.skipButton} onClick={handleSkip}>
                    跳过教程
                </button>
            </div>

            {/* Keyframes style injection */}
            <style>{`
                @keyframes slideIn {
                    from {
                        opacity: 0;
                        transform: translateX(100px);
                    }
                    to {
                        opacity: 1;
                        transform: translateX(0);
                    }
                }
            `}</style>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    overlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 9999,
    },
    container: {
        width: '500px',
        backgroundColor: '#1e293b',
        borderRadius: '16px',
        padding: '24px',
        border: '2px solid #4ade80',
        boxShadow: '0 0 40px rgba(74, 222, 128, 0.3)',
    },
    header: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        marginBottom: '16px',
    },
    bookIcon: {
        fontSize: '32px',
    },
    title: {
        fontSize: '28px',
        fontWeight: 'bold',
        color: '#f8fafc',
    },
    pageIndicator: {
        fontSize: '16px',
        color: '#94a3b8',
    },
    pageTitle: {
        fontSize: '22px',
        fontWeight: 'bold',
        color: '#4ade80',
        textAlign: 'center',
        marginBottom: '24px',
        padding: '12px',
        backgroundColor: 'rgba(74, 222, 128, 0.1)',
        borderRadius: '8px',
    },
    tipsContainer: {
        minHeight: '180px',
        marginBottom: '20px',
    },
    tipRow: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '12px 16px',
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: '8px',
        marginBottom: '8px',
        borderLeft: '3px solid #4ade80',
    },
    tipIcon: {
        fontSize: '32px',
        width: '40px',
        textAlign: 'center',
    },
    tipText: {
        fontSize: '20px',
        color: '#e2e8f0',
    },
    navigation: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '16px',
    },
    navButton: {
        padding: '10px 20px',
        fontSize: '14px',
        fontWeight: 'bold',
        color: '#f8fafc',
        backgroundColor: '#334155',
        border: 'none',
        borderRadius: '8px',
        cursor: 'pointer',
        transition: 'background-color 0.2s',
    },
    dots: {
        display: 'flex',
        gap: '8px',
    },
    dot: {
        width: '10px',
        height: '10px',
        borderRadius: '50%',
        transition: 'background-color 0.3s',
    },
    skipButton: {
        width: '100%',
        padding: '12px',
        fontSize: '14px',
        color: '#94a3b8',
        backgroundColor: 'transparent',
        border: '1px solid #475569',
        borderRadius: '8px',
        cursor: 'pointer',
        transition: 'all 0.2s',
    },
};

export default TutorialOverlay;
