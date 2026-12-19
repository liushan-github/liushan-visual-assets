// Orthographic projections use one coordinate system for the glass, grid and chart.
const plane = 'M248 132 Q240 128 248 124 L424 49 Q432 45 442 49 L624 124 Q633 128 624 132 L444 213 Q434 217 424 213Z';
const fibers = [
  'M0 162H95L207 113H284L416 168', 'M24 186H103L146 167H208L340 111',
  'M132 256L298 181H374L530 110H648L814 36', 'M159 268L307 201H404L451 180',
  'M843 52L685 123H602L502 168', 'M843 97H763L672 138H588L538 161',
  'M366 -30L244 25H128L-18 90', 'M792 226H712L621 185H552',
  'M28 10L171 74H229L372 138', 'M237 -2L356 50H405L493 88',
  'M564 -10L680 42H738L820 78','M833 156L775 182H711L616 225',
];
const bars = [[323,144,37],[373,125,66],[423,105,51],[473,85,72]];

export function LibraryArtwork() {
  return <svg aria-hidden="true" className="library-artwork" viewBox="0 0 800 264" fill="none" preserveAspectRatio="xMidYMid meet">
    <defs>
      <linearGradient id="lib-ice"><stop stopColor="#275eff"/><stop offset=".34" stopColor="#4dcfff"/><stop offset=".51" stopColor="#b5ffff"/><stop offset=".7" stopColor="#5074ff"/><stop offset="1" stopColor="#ab8cff"/></linearGradient>
      <linearGradient id="lib-glass" x2=".73" y2="1"><stop stopColor="#76e8ff" stopOpacity=".87"/><stop offset=".26" stopColor="#1747b2" stopOpacity=".75"/><stop offset=".65" stopColor="#102a83" stopOpacity=".85"/><stop offset=".98" stopColor="#397dff" stopOpacity=".95"/></linearGradient>
      <linearGradient id="lib-rim"><stop stopColor="#8bf5ff"/><stop offset=".04" stopColor="#317dff"/><stop offset=".38" stopColor="#194ac7"/><stop offset=".49" stopColor="#6ed6ff"/><stop offset=".52" stopColor="#1a55ee"/><stop offset=".73" stopColor="#282ba1"/><stop offset=".96" stopColor="#433bc4"/><stop offset="1" stopColor="#d3ccff"/></linearGradient>
      <linearGradient id="lib-bar" x2="0" y2="1"><stop stopColor="#a4fbff"/><stop offset=".18" stopColor="#34cfff"/><stop offset="1" stopColor="#166bff" stopOpacity=".38"/></linearGradient>
      <linearGradient id="lib-shade" x2=".15" y2="1"><stop stopColor="#34aeff"/><stop offset="1" stopColor="#1338bf" stopOpacity=".46"/></linearGradient>
      <linearGradient id="lib-area" x2=".15" y2="1"><stop stopColor="#70fff5" stopOpacity=".72"/><stop offset="1" stopColor="#1955ff" stopOpacity="0"/></linearGradient>
      <radialGradient id="lib-aura"><stop stopColor="#1966ff" stopOpacity=".95"/><stop offset="1" stopColor="#16239a" stopOpacity="0"/></radialGradient>
      <radialGradient id="lib-glint"><stop stopColor="white"/><stop offset=".18" stopColor="#66f8ff" stopOpacity=".94"/><stop offset="1" stopColor="#186aff" stopOpacity="0"/></radialGradient>
      <pattern id="lib-grid" width="76" height="34" patternUnits="userSpaceOnUse"><path d="M0 0L76 34M76 0L0 34" stroke="#76bbff" strokeWidth=".65"/><circle cx="38" cy="17" r="1.25" fill="#86ccff"/></pattern>
      <pattern id="lib-dots" width="16" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="4" r=".8" fill="#90dcff"/></pattern>
      <path id="lib-plane" d={plane}/>
      <g id="lib-layer">
        <path d="M244 128L244 138Q244 141 250 143L424 223Q434 227 444 223L623 143Q629 141 629 138V128L436 210Z" fill="url(#lib-rim)" stroke="url(#lib-ice)" strokeWidth=".8"/>
        <use href="#lib-plane" fill="url(#lib-glass)" stroke="url(#lib-ice)" strokeWidth="1.6"/>
        <path d="M247 132L425 213Q434 217 444 213L625 132" stroke="#92eeff" strokeWidth="1.3"/>
        <path d="M272 150l56 26M536 178l47 -21" stroke="#6dbdff" strokeDasharray="3 3" strokeWidth="2"/>
      </g>
      <g id="lib-burst"><ellipse rx="17" ry="12" fill="url(#lib-glint)"/><path d="M-22 0H22M0-9V9" stroke="#ccfcff" strokeWidth=".65"/><circle r="2" fill="white"/></g>
    </defs>
    <ellipse cx="443" cy="144" rx="403" ry="198" fill="url(#lib-aura)" opacity=".62"/>
    <rect width="800" height="264" fill="url(#lib-grid)" opacity=".16"/>
    <path d="M526 -15L851 130M648 213L811 140M34 144L314 20M476 273L738 155M283 0L597 141" stroke="#6dbbff" strokeWidth=".9" strokeDasharray="2 5" opacity=".47"/>
    {fibers.map((d,i)=><g key={d}>
      <path d={d} stroke="url(#lib-ice)" opacity={i%2?.39:.65} strokeWidth={i%3===0?1.35:.8}/>
      <path d={d} className="art-trace" pathLength="1000" stroke="#a3f6ff" strokeDasharray="40 960" strokeLinecap="round" style={{animationDelay:-i*.79+'s'}}/>
    </g>)}
    {[[208,167],[170,74],[712,226],[685,123],[763,97],[672,138],[627,61],[713,181],[318,217],[228,74],[166,205],[590,211]].map(([x,y],i)=><g key={x} transform={`translate(${x} ${y})`}>
      <ellipse rx="7" ry="3.4" fill="#13286c" stroke="#60baff"/><ellipse rx="2.9" ry="1.65" fill="#86fcff"/>
      {i%3===0&&<><path d="M0 0v-30" stroke="#66cdff" strokeDasharray="2 3"/><circle r="2.3" cy="-30" fill="#99efff"/></>}
    </g>)}
    <g transform="translate(88 42) scale(.8 .78)">
    <g transform="translate(0 11)">
      <use href="#lib-plane" transform="translate(-61 17) scale(1.14 1.14)" stroke="#47a5ff" strokeWidth=".9" strokeDasharray="3 6"/>
      <use href="#lib-layer" transform="translate(0 19)" opacity=".62"/>
      <use href="#lib-layer" transform="translate(0 -5)" opacity=".86"/>
      <use href="#lib-layer" transform="translate(0 -29)" />
      <use href="#lib-plane" transform="translate(0 -29)" fill="url(#lib-grid)" opacity=".3"/>
      <use href="#lib-plane" transform="translate(39 -17.5) scale(.91)" stroke="#73deff" opacity=".7" strokeDasharray="2 3"/>
      <path d="m254 103 171 78q9 4 17 0l173-78" stroke="url(#lib-ice)" strokeWidth="2"/>
      <use href="#lib-burst" x="436" y="187"/>
      <use href="#lib-burst" x="594" y="142"/>
      <use href="#lib-burst" x="278" y="143"/>
    </g>
    <g transform="translate(13 -11)">
      {bars.map(([x,y,h],i)=><g key={x} transform={`translate(${x} ${y-19})`}>
        <path d={`M-19 0v-${h}l19 8v${h}Z`} fill="url(#lib-bar)" stroke="#58cfff"/>
        <path d={`M19 0v-${h}L0 ${8-h}v${h}Z`} fill="url(#lib-shade)" stroke="#4285ff"/>
        <path d={`M-19 ${-h}l19-8 19 8-19 8Z`} fill={i===3?'#c7ffff':'#86f7ff'} stroke="#e6fcff" strokeWidth="1.1"/>
        <path d={`M-19 0v-${h}l19 8v${h}Z`} fill="url(#lib-dots)" opacity=".67"/>
        <path d={`M0 8v-${h}`} stroke="#a4fcff" strokeWidth="1.5"/>
        <path d="M-19 0 0 8 19 0" stroke="#82dfff" />
      </g>)}
    </g>
    <g>
      <path d="M368 148L416 114L457 120L504 73L555 64V113L368 184Z" fill="url(#lib-area)"/>
      <path d="M368 148L416 114L457 120L504 73L555 64" stroke="#20b5ff" strokeWidth="7" opacity=".35"/>
      <path d="M368 148L416 114L457 120L504 73L555 64" stroke="#9cfff4" strokeWidth="2.2" strokeLinejoin="round"/>
      {[[368,148],[416,114],[457,120],[504,73],[555,64]].map(([x,y])=><g key={x}>
        <circle cx={x} cy={y} r="10" fill="url(#lib-glint)"/>
        <circle cx={x} cy={y} r="3.6" fill="#052f7e" stroke="#ecffff" strokeWidth="2"/>
      </g>)}
    </g>
    </g>
    {[[223,102,.7],[648,98,.75],[536,210,.45],[333,207,.45],[293,63,.38],[616,37,.38],[689,178,.42],[240,186,.44]].map(([x,y,k],i)=>
      <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
        <ellipse rx="31" ry="13" fill="url(#lib-glint)" opacity=".6"/>
        <g className="art-float" style={{animationDelay:-i*.4+'s'}}>
          <path d="M-15-17 0-24 15-17 0-10Z" fill="#9cfbff" stroke="white"/>
          <path d="M-15-17 0-10V7L-15 0Z" fill="url(#lib-bar)" stroke="#68cfff"/>
          <path d="M15-17 0-10V7L15 0Z" fill="url(#lib-shade)" stroke="#56aaff"/>
        </g>
      </g>)}
  </svg>;
}
