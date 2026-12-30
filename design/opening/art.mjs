// 오프닝 빛 그림과 단색 아이콘. render.mjs가 assets/의 이미지를 만든다.
const star=(x,y,r,f)=>`<path transform="translate(${x} ${y}) scale(${r})" d="M0-1C.12-.22.22-.12 1 0 .22.12.12.22 0 1-.12.22-.22.12-1 0-.22-.12-.12-.22 0-1Z" fill="${f}"/>`;
export const defs = `<radialGradient id="glow"><stop offset="0" stop-color="#fff3c9"/><stop offset=".3" stop-color="#f3cf7c" stop-opacity=".7"/><stop offset="1" stop-color="#d9b25f" stop-opacity="0"/></radialGradient>`;
export const glow = '<circle r="100" fill="url(#glow)"/>';
export const point = `<circle r="22" fill="url(#glow)"/>${star(0, 0, 13, '#fff6e3')}`;
export const sparkle = star(0, 0, 13, '#fff0c4');
/** 안드로이드 테마 아이콘(한 가지 색)용 단순한 엽전 */
export const mono = '<path fill-rule="evenodd" fill="#fff" d="M100 6A94 94 0 1 0 100 194A94 94 0 1 0 100 6ZM100 24A76 76 0 1 1 100 176A76 76 0 1 1 100 24ZM100 36A64 64 0 1 0 100 164A64 64 0 1 0 100 36ZM74 74H126V126H74Z"/>';
