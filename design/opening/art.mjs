// 네 글자 엽전 로고(200x200)와 오프닝 빛 그림. render.mjs가 assets/의 이미지를 만든다.
const D = '#7a5a1c';
const T = `font-family="'Song Myung',serif"`;
const star=(x,y,r,f)=>`<path transform="translate(${x} ${y}) scale(${r})" d="M0-1C.12-.22.22-.12 1 0 .22.12.12.22 0 1-.12.22-.22.12-1 0-.22-.12-.12-.22 0-1Z" fill="${f}"/>`;
const hole=(f,s)=>`<rect x="73" y="73" width="54" height="54" rx="2" fill="${f}" stroke="${s}" stroke-width="5"/>`;
export const coin=(h='#3e0914',small)=>`<circle cx="100" cy="100" r="94" fill="url(#au)"/><circle cx="100" cy="100" r="${small?76:83}" fill="none" stroke="${D}" stroke-width="${small?7:4}"/>${hole(h,D)}`+(small?'':[['돈',100,48],['을',151,101],['점',100,154],['지',49,101]].map(([c,x,y])=>`<text x="${x}" y="${y}" ${T} font-size="41" text-anchor="middle" dominant-baseline="central" fill="#3e0914">${c}</text>`).join(''));
export const defs = `<linearGradient id="au" x2="1" y2="1"><stop offset="0" stop-color="#f6dc98"/><stop offset=".5" stop-color="#d9b25f"/><stop offset="1" stop-color="#a87f33"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#fff3c9"/><stop offset=".3" stop-color="#f3cf7c" stop-opacity=".7"/><stop offset="1" stop-color="#d9b25f" stop-opacity="0"/></radialGradient>
<filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="4" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .3 0 0 0 0 .17 0 0 0 0 .05 1.6 0 0 0 -.62" result="g"/><feComposite in="g" in2="SourceAlpha" operator="in" result="s"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="s"/></feMerge></filter>`;
export const glow = '<circle r="100" fill="url(#glow)"/>';
export const point = `<circle r="22" fill="url(#glow)"/>${star(0, 0, 13, '#fff6e3')}`;
export const sparkle = star(0, 0, 13, '#fff0c4');
/** 안드로이드 테마 아이콘(한 가지 색)용 단순한 엽전 */
export const mono = '<path fill-rule="evenodd" fill="#fff" d="M100 6A94 94 0 1 0 100 194A94 94 0 1 0 100 6ZM100 24A76 76 0 1 1 100 176A76 76 0 1 1 100 24ZM100 36A64 64 0 1 0 100 164A64 64 0 1 0 100 36ZM74 74H126V126H74Z"/>';
