/**
 * Core Types - 核心类型定义
 * 游戏引擎基础接口
 */

import { Vector2 } from '../../types';

// =====================================================================
// 渲染器接口
// =====================================================================

export interface IRenderContext {
    ctx: CanvasRenderingContext2D;
    camera: Vector2;
    time: number;
    zoom: number;
}

export interface IRenderer<T = any> {
    render(context: IRenderContext, entity: T): void;
}

// =====================================================================
// 系统接口
// =====================================================================

export interface ISystem<T = any> {
    update(entities: T[], deltaTime: number): void;
}

// =====================================================================
// 实体基础接口
// =====================================================================

export interface IEntity {
    id: string;
    type: string;
    pos: Vector2;
    velocity: Vector2;
    radius: number;
    hp: number;
    maxHp: number;
}

// =====================================================================
// 可渲染 Prop 接口 (强制 propActive)
// =====================================================================

export interface IRenderableProp extends IEntity {
    type: 'prop';
    subtype: string;
    propActive: boolean; // 必填！没有此属性不会渲染
    color?: string;
}
