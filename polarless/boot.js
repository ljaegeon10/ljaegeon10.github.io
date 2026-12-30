// 켜기: 그림을 그리는 프로그램(셰이더)을 한꺼번에 만들어 두고, 화면을 멈추지 않은 채 얼마나 됐는지 알린다
import { createContext, setShaderDefines, setShaderTrim, warmPrograms } from './engine/gfx/gl.js';
import { viewDefines } from './engine/gfx/renderer.js';

/** 이 게임이 쓰지 않는 기능. 값이 늘 같으니 상수로 굳혀 컴파일러가 통째로 버리게 한다 (_dev/pack.js 가 모든 단계에서 확인한다) */
export const TRIM = { composite: { u_ptCount: '0', u_areaCount: '0', u_mode: '0', u_floor: 'vec4(0.,1.,0.,0.)', u_lampK: '0.', u_toe2: 'vec4(0.,0.,0.,-1.)', u_warm: 'vec4(1.,1.,0.,0.)', u_skyA: 'vec4(0.)', u_sunAt: 'vec4(0.)', u_barA: 'vec4(0.)', u_beamC: 'vec4(0.,1.,0.,0.)', u_frame: 'vec4(0.)', u_actor: 'vec4(0.)', u_toe: 'vec4(0.)', u_frzCls: '-1', u_dark: 'vec4(0.,0.,1.,0.)' }, 'sun.high': { u_formRun: '0.' }, 'sun.med': { u_formRun: '0.' }, 'sun.low': { u_formRun: '0.' } };

/** @returns {Promise<{ soft: boolean, more: () => Promise<boolean> }>} soft = 그래픽 카드를 못 쓰는 브라우저. more() 는 느린 컴퓨터가 쓸 가벼운 그림을 뒤에서 마저 만든다 */
export async function boot(cv, depth, W, H, onLoad, full) {
  const { gl, caps } = createContext(cv), none = { soft: caps.software, more: async () => false }; if (full) return none;
  setShaderTrim(gl, TRIM); setShaderDefines(gl, viewDefines(depth, W, H));
  const S = await import('./art/shaders.js').catch(() => null); if (!S) return none;
  const list = (t) => S.PROGRAMS.filter((q) => q[0] === t).map(([, name, key, vs, fs]) => [name, key, S.PARTS[vs], S.PARTS[fs]]);
  await warmPrograms(gl, list(0), onLoad);
  return { soft: caps.software, more: async () => { await warmPrograms(gl, list(1)); return true; } };
}
