import type { BasePlatformAdapter } from './platform-adapters/base';
import { STORAGE_KEYS } from '../shared/constants';
import { MessageType } from '../shared/messages';

/** Run only on matched course frames. Never submit a form or replace a user's answer. */
export async function startCourseAutomation(adapter: BasePlatformAdapter) {
  let preferences = { autoPlay: false, autoFill: false };
  const videos = new WeakSet<HTMLVideoElement>();
  const attempted = new WeakMap<HTMLElement, string>();
  let busy = false;
  let timer: number | undefined;
  function notice(text: string) {
    let banner = document.getElementById('solvego-course-status');
    if (!banner) {
      banner = document.createElement('div'); banner.id = 'solvego-course-status';
      banner.setAttribute('role', 'status');
      banner.style.cssText = 'position:fixed;bottom:8px;right:8px;padding:8px;background:white;color:#222;z-index:2147483647';
      document.body.append(banner);
    }
    banner.textContent = 'SolveGo：' + text;
  }
  async function scan() {
    if (preferences.autoPlay) for (const video of document.querySelectorAll('video')) {
      if (!videos.has(video) && video.paused && !video.ended) {
        videos.add(video);
        void video.play().catch(() => notice('未能自动播放，请点击视频的播放按钮。'));
      }
    }
    if (!preferences.autoFill || busy) return;
    busy = true;
    try {
      for (const q of await adapter.extractAllQuestions()) {
        if (!preferences.autoFill) break;
        const box = q.metadata?.containerElement as HTMLElement | undefined;
        if (!box?.isConnected || attempted.get(box) === q.text) continue;
        const input = box.querySelector<HTMLInputElement | HTMLTextAreaElement>('textarea, input[type="text"]');
        const radios = box.querySelectorAll<HTMLInputElement>('input[type="radio"]');
        if (!input && !radios.length) continue;
        const occupied = () => !!(input?.value.trim() || input?.disabled || input?.readOnly || box.querySelector('input:checked'));
        if (occupied()) continue;
        attempted.set(box, q.text);
        const reply = await chrome.runtime.sendMessage({type: MessageType.SEARCH_TEXT, data: {
          content: `${box.innerText || q.text}\n仅给出答案，不附解释。单选题只返回选项字母。`
        }});
        if (!reply?.success) { notice(reply?.error || '模型请求失败，请检查配置后刷新。'); break; }
        if (!preferences.autoFill || !box.isConnected || occupied()) continue;
        const answer = reply.result.answer.trim();
        if (input) await adapter.autoFillAnswer({answer, answerElement:input});
        else if (/^[A-Z]$/.test(answer)) radios[answer.charCodeAt(0)-65]?.click();
      }
    } finally { busy = false; }
  }
  function schedule() {
    if (timer !== undefined || (!preferences.autoPlay && !preferences.autoFill)) return;
    timer = window.setTimeout(() => { timer = undefined; void scan().catch(e => notice(String(e))); }, 250);
  }
  const key = STORAGE_KEYS.EXTENSION_SETTINGS;
  preferences = (await chrome.storage.local.get(key))[key] || preferences;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[key]) { preferences = changes[key].newValue || {}; schedule(); }
  });
  new MutationObserver(schedule).observe(document.body, {childList:true, subtree:true});
  document.addEventListener('loadedmetadata', event => {
    if (event.target instanceof HTMLVideoElement) videos.delete(event.target);
    schedule();
  }, true);
  schedule();
}
