// Two original spectators share a tub. The same drawing is used on the public share image.
const frames=(x,y,angle)=>`<g transform="translate(${x} ${y}) rotate(${angle})" stroke-linejoin="round">
 <path d="M-60-15H-6L0-9 6-15H60L55 20Q31 27 6 21L1 2H-1L-6 21Q-31 27-55 20Z" fill="#fff7e5"/>
 <path d="M-51-7H-11L-14 14H-48Z" fill="#ff5669" stroke="none"/><path d="M11-7H51L48 14H14Z" fill="#5689ff" stroke="none"/>
 <path d="M-40 10L-28-3M-30 10L-18-3M22 10L34-3M32 10L44-3" stroke="white" opacity=".75" stroke-width="4"/>
 <path d="M-8 33Q0 45 9 32" fill="none" stroke-linecap="round" stroke-width="5"/></g>`
const star=(x,y,r)=>`<path transform="translate(${x} ${y}) scale(${r})" fill="#ffcf55" d="M0-19Q3-2 15 0Q2 3 0 19Q-2 3-15 0Q-2-3 0-19"/>`
export const duo=`<svg class="duo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 428 256" aria-hidden="true">
 ${star(49,62,.85)}${star(220,42,1.12)}${star(382,77,.74)}${star(347,23,.49)}${star(87,28,.42)}
 <g stroke="#291938" stroke-width="6" stroke-linejoin="round">
 <path d="M15 219V146Q15 100 54 100H366Q413 100 413 146V219Z" fill="#c02e50"/>
 <path d="M47 217V137Q47 123 62 123H360Q381 123 381 144V217Z" fill="#912042" stroke="none"/>
 <g transform="rotate(-9 130 140)">
 <path d="M44 218V147A88 88 0 0 1 220 147V224Z" fill="#ffcf55"/>
 <path d="M128 59Q109 36 140 24Q158 20 153 35Q147 48 128 59" fill="#ffcf55"/>
 ${frames(128,127,0)}
 </g>
 <g transform="rotate(9 300 145)">
 <path d="M225 226Q191 211 224 167Q183 124 232 101Q207 48 274 62Q303 8 333 66Q396 48 373 112Q417 133 381 173Q411 205 371 226Z" fill="#75e2c2"/>
 ${frames(298,122,0)}
 </g>
 <rect x="4" y="199" width="420" height="46" rx="21" fill="#ed4e5b"/>
 <path d="M13 224Q17 234 33 234H397Q411 234 415 222" stroke-width="12" stroke-linecap="round" stroke="#b52950" fill="none"/>
 <path d="M171 179Q148 160 171 151Q167 126 193 132Q206 104 223 131Q253 114 251 143Q278 143 259 176" fill="#fff7e5"/>
 <path d="M167 166H263L251 249H179Z" fill="#fff7e5"/>
 <path d="M186 169L193 246M215 169V246M244 169L237 246" stroke="#ed4e5b" stroke-width="14"/>
 <rect x="161" y="161" width="108" height="15" rx="7" fill="#fff7e5"/>
 <path d="M143 214Q117 207 140 186L165 183Q187 183 186 198Q186 216 143 214Z" fill="#ffcf55"/>
 <path d="M284 216Q309 209 286 188L259 186Q237 186 239 201Q243 218 284 216Z" fill="#75e2c2"/>
 </g></svg>`

export function marquee(hits,total){
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
 <rect width="1200" height="630" fill="#2b193f"/>
 <g font-family="Malgun Gothic,sans-serif" font-weight="bold">
 <text x="70" y="108" fill="#ffcf55" font-size="38">짝꿍문구 · 한 편만 같이</text>
 <g fill="#fff7e5" font-size="78"><text x="66" y="255">둘 다 좋아하는데</text><text x="66" y="355">같이 볼 게 없다?</text></g>
 <text x="70" y="461" font-size="36" fill="#75e2c2">공통작 없는 ${total}쌍 중 ${hits}쌍의 취향이 한 답변에</text>
 <text x="70" y="555" font-size="28" fill="#fff7e5">가족 투표로 직접 확인해 보세요  ·  출처 GenRank.com</text>
 </g>${duo.replace('<svg ','<svg x="722" y="125" width="442" height="266" ')}</svg>`
}
