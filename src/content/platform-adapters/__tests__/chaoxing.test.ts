/**
 * 超星学习通平台适配器测试
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ChaoxingAdapter } from '../chaoxing';

describe('ChaoxingAdapter', () => {
  let adapter: ChaoxingAdapter;

  beforeEach(() => {
    adapter = new ChaoxingAdapter();
  });

  afterEach(() => {
    adapter.cleanup();
  });

  describe('Platform Detection', () => {
    it('should detect chaoxing.com domain', () => {
      Object.defineProperty(window, 'location', {
        value: { hostname: 'chaoxing.com' },
      });
      expect(adapter.isMatchCurrentPage()).toBe(true);
    });

    it('should detect chaoxing.cn domain', () => {
      Object.defineProperty(window, 'location', {
        value: { hostname: 'xt.chaoxing.cn' },
      });
      expect(adapter.isMatchCurrentPage()).toBe(true);
    });

    it('should not match unrelated domains', () => {
      Object.defineProperty(window, 'location', {
        value: { hostname: 'google.com' },
      });
      expect(adapter.isMatchCurrentPage()).toBe(false);
    });
  });

  describe('Question Type Detection', () => {
    it('should detect true-false questions', () => {
      const text = '以下说法正确吗？人工智能是未来的发展方向。错误';
      const type = (adapter as any).detectQuestionType(text);
      expect(type).toBe('true-false');
    });

    it('should detect multiple choice questions', () => {
      const text = 'A. 选项一 B. 选项二 C. 选项三 D. 选项四';
      const type = (adapter as any).detectQuestionType(text);
      expect(type).toBe('multiple-choice');
    });

    it('should detect fill-in blank questions', () => {
      const text = '请填空：_______ 是中国的首都。';
      const type = (adapter as any).detectQuestionType(text);
      expect(type).toBe('fill-in');
    });

    it('should detect short-answer questions', () => {
      const text = '简述人工智能的发展历程。';
      const type = (adapter as any).detectQuestionType(text);
      expect(type).toBe('short-answer');
    });
  });

  describe('Text Cleaning', () => {
    it('should clean whitespace', () => {
      const text = '  这是一道   题目   \n\n  ';
      const cleaned = adapter['cleanText'](text);
      expect(cleaned).toBe('这是一道 题目');
    });
  });
});
