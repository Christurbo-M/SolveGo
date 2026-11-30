/**
 * 平台适配器模块导出
 */

export { BasePlatformAdapter, type QuestionData, type FillAnswerOptions } from './base';
export { ChaoxingAdapter } from './chaoxing';
export { ZhihuishuAdapter } from './zhihuishu';
export { WeLearnAdapter } from './welearn';
export { PlatformAdapterFactory, type PlatformName } from './factory';
