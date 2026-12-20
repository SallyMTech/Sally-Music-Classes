// Staff positions count diatonic steps upward from the bottom line.
export const names=['C','D','E','F','G','A','B'];
export function staffPitch(clef,position){
 if(!['treble','bass'].includes(clef)||!Number.isInteger(position)||position< -4||position>12) throw new RangeError('staff position');
 const n=(clef==='treble'?4*7+2:2*7+4)+position;
 return {name:names[n%7],octave:Math.floor(n/7)};
}
export function staffQuestion(index,level=1,rng=Math.random){
 if(!Number.isSafeInteger(index)||index<0||![1,2].includes(level))throw new RangeError('question');
 const clef=index%2?'bass':'treble';
 const low=level===1?0:-4,high=level===1?8:12;
 const position=low+Math.floor(rng()*(high-low+1));
 const pitch=staffPitch(clef,position);
 const options=names.filter(n=>n!==pitch.name);
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 return {clef,position,pitch,choices:shuffle([pitch.name,...shuffle(options).slice(0,4)])};
}
export function ledgerPositions(position){
 const a=[];for(let p=-2;p>=position;p-=2)a.push(p);for(let p=10;p<=position;p+=2)a.push(p);return a;
}
