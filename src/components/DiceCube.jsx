/**
 * 纯 CSS 3D 骰子（保留原页面的立方体几何、旋转、浮动与光环动画）。
 * 每个面用 3×3 点位网格渲染，按点数显示对应位置的点。
 */

const PIP_PATTERNS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const FACES = ["front", "back", "right", "left", "top", "bottom"];

export default function DiceCube({ variant, faces }) {
  return (
    <div className={`die-3d ${variant}`} aria-hidden="true">
      <div className="cube">
        {FACES.map((name) => {
          const shown = new Set(PIP_PATTERNS[faces[name]] || []);
          return (
            <div key={name} className={`cube-face face-${name}`}>
              {Array.from({ length: 9 }, (_, index) => (
                <span key={index} className={`pip${shown.has(index) ? "" : " empty"}`} />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
