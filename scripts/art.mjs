const drawings=[
  // Pencil
  '<g transform="rotate(32 60 50)"><rect x="43" y="5" width="34" height="22" rx="6" fill="#ff877e"/><path fill="#ffdb46" d="M43 24H77V72L60 96 43 72Z"/><path fill="#fff6dd" d="M43 72L51 67 60 72 69 67 77 72 60 96Z"/><path fill="#173447" d="M53 86H67L60 96Z"/><path fill="#bce2de" d="M43 20H77V29H43Z"/><path d="M51 31V39M69 31V39"/></g>',
  // Eraser
  '<g transform="rotate(-20 60 50)"><rect x="21" y="17" width="78" height="68" rx="12" fill="#ff8875"/><path d="M31 28H50" stroke="#ffe2d8" stroke-width="5"/><path d="M18 37H79V86H18Z" fill="#78c5ee"/><path d="M18 37H79V44H18Z" fill="#fff"/><path d="M84 45L95 40M84 53L95 48M84 61L95 56"/></g>',
  // Flower
  '<path d="M60 20C68 -9 104 8 90 32C122 28 119 66 94 65C116 91 79 107 70 82C57 111 27 95 36 73C5 85 -1 47 25 44C-1 24 34 1 43 24Q48 1 60 20Z" fill="#fa908c"/><circle cx="60" cy="51" r="26" fill="#ffdc49"/>',
  // Paint tube
  '<g transform="rotate(17 60 50)"><rect x="46" y="74" width="28" height="20" rx="3" fill="#3d9072"/><path fill="#fefbe8" d="M26 8H94L84 67 73 78H47L36 67Z"/><path fill="#71d9a5" d="M31 30H89L83 64H37Z"/><path d="M26 17H94M43 10V15M52 10V15M61 10V15M70 10V15M79 10V15M53 84V91M61 84V91M69 84V91"/></g>',
  // Star
  '<path fill="#ffdc4c" d="M53 12Q60 -1 67 12L79 31 103 35Q118 38 105 51L87 66 90 87Q91 100 77 93L60 83 40 93Q27 99 30 84L33 65 14 47Q5 35 21 34L42 31Z"/><path fill="none" stroke="#fff9c9" stroke-width="5" d="M46 41L53 36 61 20"/>',
  // Exercise book
  '<g transform="rotate(-10 60 50)"><rect x="24" y="13" width="76" height="80" rx="9" fill="#fdfdf7"/><rect x="24" y="7" width="76" height="77" rx="8" fill="#b6a2ed"/><rect x="43" y="20" width="44" height="11" rx="2" fill="#fff"/><path d="M34 9V82M19 23H31M19 42H31M19 62H31M80 72H88"/></g>',
  '<g transform="rotate(9 60 50)"><rect x="9" y="20" width="102" height="69" rx="7" fill="#ffce3c"/><path d="M13 85L50 50M108 85L71 50M12 24L60 61L108 24" fill="#ffe280"/><path fill="#fb9188" d="M60 43C39 21 20 55 60 77C100 55 81 21 60 43Z"/></g>'
]
export function mascot(i){
  const [x,y]=[[60,49],[53,54],[60,50],[60,48],[60,55],[65,54],[60,53]][i]
 return `<svg aria-hidden="true" viewBox="0 0 120 104" fill="none" stroke="#162f3a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
 ${drawings[i]}<g transform="translate(${x} ${y})">
 <path d="M-8 -4V0 M8 -4V0" stroke-width="4.7"/>
 <path d="${i%2?'M-4 5Q0 11 5 5':'M-5 4H5Q0 17 -5 4Z'}" fill="#fff" stroke-width="2.5"/>
 <path d="M-14 3H-12M12 3H14" stroke="#ff7058" stroke-width="4"/></g></svg>`
}
export const icon=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 104">${mascot(2)}</svg>`
