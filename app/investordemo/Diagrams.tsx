export function Trace({ index }: {index:number}) {
  return <svg viewBox="0 0 136 82" aria-hidden="true" className="trace">
    {Array.from({length:12},(_,i)=>{
      const curve = [
        `M-2 ${i*6+8} C44 ${i*6+8} 72 ${78-6*i} 140 ${78-6*i}`,
        `M-2 42 Q${40+i*2} ${-48+i*14} 90 42 T150 42`,
        `M${12+i*9} 0V${20+i*3}L${32+i*9} ${40+i*3}V88`,
        `M0 ${6+i*4}H${30+i*4}v10h21v12h25v8h60`
      ][index];
      return <path key={i} d={curve} fill="none" stroke={i<6?"var(--accent)":"#83b6ef"} strokeWidth="1.1" style={{animationDelay:-i*.14+"s"}}/>
    })}
  </svg>
}

const layers = ["Data","Tests","Answers"];
export function Stack(){
  return <figure className="stack">
    <svg viewBox="0 0 580 420" aria-hidden="true">
      <defs>
        <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="1.3" fill="#91a6ad"/></pattern>
      </defs>
      <path d="M85 131V310M439 131V310M262 210V390M262 48V230" stroke="#adbcc0" strokeDasharray="3 5"/>
      {layers.map((name,i)=><g key={name} transform={`translate(262 ${308-92*i})`}>
        <g className="plate" style={{animationDelay:-i*.65+"s"}}>
          <path d="M-196 0L0 88L196 0v14L0 102L-196 14Z" fill={i?"#eef4f6":"#222c34"} stroke="#9eabb3"/>
          <path d="M-196 0L0 -88L196 0L0 88Z" fill={i?"#ffffffec":"#33414e"} stroke="#9eabb3"/>
          <path d="M-182 0L0 -82L182 0L0 82Z" fill="url(#dots)" opacity=".46"/>
          <g transform="matrix(1 .45 -1 .45 0 0)">
            {i===0 && Array.from({length:8},(_,j)=><rect key={j} x={-74+j*19} y="-51" width="11" height="102" rx="2" fill={j%3?"#8e9dab":"#9acaff"}/>)}
            {i===1 && Array.from({length:7},(_,j)=><path key={j} d={`M-78 ${j*17-52}h48l22 -19h82`} fill="none" stroke={j%2?"#174980":"#4894ec"} strokeWidth="2" className="flow"/>)}
            {i===2 && <><circle r="57" stroke="#a4c8ef" fill="#f5faff"/><circle r="48" fill="none" stroke="var(--accent)" strokeWidth="4" strokeDasharray="235 68" className="dial"/><path d="M-20 0l14 16 29-36" stroke="#164a8a" fill="none" strokeWidth="6"/></>}
          </g>
          <path d="M161 -16h55" stroke="#afbac0"/><circle cx="161" cy="-16" r="3" fill="var(--accent)"/>
          <text x="226" y="-11" fontSize="15">{name}</text>
        </g>
      </g>)}
    </svg>
  </figure>
}
