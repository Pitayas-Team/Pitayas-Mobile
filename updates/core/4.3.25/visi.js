/*! visi 0.2.0 – A face for your agent – (c) 2026 joshkim456, licencja MIT – https://github.com/joshkim456/visi . Rdzeń bez Reacta, złożony dla Pitayas Agent (esbuild); zmiana: postać poszerzona (x * 0.78 w shaderze). */
(()=>{var ea={fur:.4,flow:.2,ballSize:.7,spikeSize:1.3,waveLength:.6,spins:2,chin:.45,glow:.7,soft:.5},_t=.45,ta=.3,ot=.3,oa=.1,Bt={height:.92,width:1.15},Me=[[.74,.6,.8],[.74,.4,.62],[.94,.36,.5],[.96,.4,.4],[.97,.55,.22],[1,.9,.12]],Zo=[.97,.5,.13],Qo=[1,.86,.25],ke=[{x:0,depth:.03,radius:.05,color:Zo},{x:-.25,depth:.03,radius:.035,color:Qo},{x:.25,depth:.03,radius:.035,color:Qo},{x:0,depth:.11,radius:.085,color:Zo},{x:-.62,depth:.21,radius:.12,color:[.64,.55,.84]},{x:.77,depth:.22,radius:.11,color:[.72,.64,.88]},{x:.3,depth:.25,radius:.085,color:[.8,.76,.42]},{x:-.53,depth:.33,radius:.13,color:[.5,.62,.86]},{x:.3,depth:.35,radius:.12,color:[.56,.82,.62]},{x:0,depth:.47,radius:.16,color:[.5,.82,.86]}],aa=.34,E={centre:{x:0,y:0},radius:.125,spikeGap:.045,spikeHeight:.2,pace:.78,ease:7,landing:6,spinPace:.6,spinLanding:5,wobbleHz:2.3,wobbleDamping:.17,wobblePush:.55,stirPush:.07,waveKnock:2.2,wavePace:[.8,1.5],waveGap:.2,eyeReach:.64,eyeRise:.2},It=.11,qe={shut:30,open:12},Ot={x:.108,y:.048},na=.035,sa=.06,Dt={x:.03,y:.022},Fe={swing:24,slide:.2,wander:.1},at={hz:3.1,damping:.3,kick:9},ia=.5,ra=.35,la=1.15,ha=.022,ca=.5,ua=.6,nt=.155;var O=["calm","warm","curious","unsure","delighted","startled","angry","deflated","docile","disdainful","neutral"];function Ht(e,t){let[o,a,n]=e,s=.299*o+.587*a+.114*n,l=.596*o-.274*a-.322*n,h=.211*o-.523*a+.312*n,i=t*Math.PI/180,c=Math.cos(i)*l-Math.sin(i)*h,r=Math.sin(i)*l+Math.cos(i)*h,u=w=>Math.min(1,Math.max(0,w));return[u(s+.956*c+.621*r),u(s-.272*c-.647*r),u(s-1.106*c+1.703*r)]}var as=[0,0,0,0,1,1,1,2,2,2],ns=[0,.12,.12,-.04,0,.1,-.08,.06,-.06,0];function K(e,t,o){let a=[e,t,o];return as.flatMap((n,s)=>a[n].map(l=>Math.min(1,Math.max(0,l+ns[s]))))}var Q={eyeWide:1,eyeTall:1,eyeTilt:0,eyeSize:1,uneven:0,lidTop:2,lidTopLean:0,lidBottom:2,lidBottomLean:0,glow:1,gazeX:0,gazeY:0},ee={headWide:1,headTall:1,shoulders:1,chin:0,sag:0,lift:0,nod:0,roll:0,lean:0,sprout:0,sproutAt:0,sproutSpread:.3,sproutTall:.08,sproutFat:.02,sproutBud:0,sproutBeat:4,sproutDroop:0,sproutCount:7,sproutUp:0,sproutJolt:0,fur:.5,furPace:.6,furLength:.6,furUp:0,furRag:1,furFine:1,furOften:.8,flowX:.5,flowY:.5,swirl:.2,flowPace:1,hue:0,hueTake:1,bounce:0,dart:0,tremble:0,pop:0},fe={calm:{...Q,...ee,ramp:[.2,.3,.78,.22,.42,.9,.26,.55,.96,.36,.68,.98,.5,.8,.99,.68,.9,1],body:K([.55,.8,.98],[.36,.56,.94],[.34,.4,.86]),fur:.5,furPace:.6,furLength:.6},warm:{...Q,...ee,ramp:Me.flat(),body:ke.flatMap(e=>[...e.color]),eyeWide:1.18,eyeTilt:-19,eyeSize:1.12,lidBottom:.3,lidBottomLean:.2,headWide:1.05,headTall:.98,chin:.25,shoulders:1.02,sag:.012,nod:.04,roll:.06,lean:.02,pop:-.5,fur:.4,furPace:.4,furRag:.6,furFine:1.1,furOften:.5,furLength:.9,flowX:.2,flowY:.7,swirl:.3},curious:{...Q,...ee,ramp:[.72,.55,.96,.55,.55,.98,.4,.7,.98,.34,.86,.9,.46,.92,.7,.76,.96,.45],body:K([.6,.94,.58],[.4,.78,.94],[.62,.56,.96]),eyeWide:1.05,eyeTall:1.14,eyeTilt:-13,eyeSize:1.1,uneven:.32,headTall:1.04,shoulders:.97,sag:-.008,lift:.01,nod:.03,roll:.24,lean:.04,pop:.5,fur:.9,furPace:1.1,furFine:.9,furOften:.7,furLength:.35,flowX:1.6,flowY:.3,swirl:.3},unsure:{...Q,...ee,ramp:[.74,.73,.8,.69,.66,.82,.66,.7,.78,.68,.77,.71,.74,.81,.64,.82,.83,.6],body:K([.76,.8,.64],[.68,.7,.8],[.64,.66,.84]),eyeTall:.96,eyeTilt:-21,uneven:.12,lidTop:.7,lidTopLean:-.3,headWide:.98,headTall:.98,chin:.1,shoulders:.94,sag:.02,lift:-.01,nod:.03,roll:-.09,lean:-.02,dart:1,pop:-.3,fur:.8,furPace:.9,furRag:3,furFine:.9,furOften:.9,furLength:.22,flowX:-.6,flowY:.2,swirl:.9},delighted:{...Q,...ee,ramp:[1,.56,.76,1,.45,.6,1,.5,.4,1,.66,.25,1,.83,.2,1,.95,.36],body:K([1,.86,.26],[1,.58,.36],[1,.48,.66]),eyeWide:1.25,eyeTall:1.1,eyeTilt:-25,eyeSize:1.28,lidBottom:.05,lidBottomLean:.3,headWide:1.1,headTall:1.02,chin:.4,shoulders:1.04,sag:-.03,lift:.02,nod:-.04,lean:.05,bounce:1,pop:1,fur:1.2,furPace:1.4,furRag:1.2,furFine:1.1,furOften:1,furLength:.7,furUp:1,flowX:.8,flowY:1.4,swirl:1.2},startled:{...Q,...ee,ramp:[.96,.98,1,.8,.93,1,.7,.9,.98,.8,.95,.86,.95,.97,.7,1,.95,.56],body:K([.96,.96,.7],[.76,.92,.96],[.86,.9,1]),eyeWide:1.08,eyeTall:1.24,eyeTilt:-25,eyeSize:1.5,headWide:.93,headTall:1.15,shoulders:.9,sag:-.05,lift:.03,nod:-.06,lean:-.03,sprout:1,sproutSpread:.2,sproutTall:.07,sproutFat:.024,sproutBeat:26,pop:1.6,sproutJolt:1,fur:1.7,furPace:2.6,furRag:2.6,furFine:.8,furOften:1,furLength:.3,furUp:1,flowX:0,flowY:3,swirl:.2},angry:{...Q,...ee,ramp:[1,.8,.26,1,.5,.15,.98,.28,.12,.9,.14,.14,.79,.08,.2,.62,.05,.22],body:K([.8,.1,.16],[.93,.24,.12],[.6,.06,.24]),eyeWide:1.15,eyeTall:1.05,eyeTilt:-25,eyeSize:1.3,lidTop:.42,lidTopLean:.42,lidBottom:2,headWide:1.14,headTall:.94,chin:.55,shoulders:1.06,sag:-.045,lift:-.02,nod:.1,lean:.05,tremble:.5,pop:-1,sprout:1,sproutSpread:.8,sproutTall:.03,sproutFat:.009,sproutCount:13,sproutBud:0,sproutBeat:9,sproutUp:1,fur:1.8,furPace:2.2,furRag:1.6,furFine:1.5,furOften:1,furLength:.5,furUp:1,flowX:0,flowY:2.4,swirl:.15,hueTake:.38},deflated:{...Q,...ee,ramp:[.5,.56,.7,.46,.52,.68,.42,.5,.66,.42,.52,.62,.46,.56,.6,.52,.6,.6],body:K([.5,.58,.6],[.44,.5,.64],[.4,.44,.6]),eyeWide:1.1,eyeTall:.8,eyeTilt:5,eyeSize:.95,lidTop:.3,lidTopLean:-.4,gazeY:-.9,headWide:.97,headTall:.94,chin:.5,shoulders:.88,sag:.06,lift:-.045,nod:.2,roll:.1,lean:-.04,sproutCount:3,sprout:1,sproutAt:3.1416,sproutSpread:.34,sproutTall:.008,sproutFat:.012,sproutBud:.016,sproutBeat:1.3,pop:-.8,fur:.25,furPace:.3,furRag:.5,furFine:1.3,furOften:.1,furLength:.8,furUp:-1,flowX:0,flowY:-.5,swirl:0},docile:{...Q,...ee,ramp:[.3,.68,.52,.36,.74,.54,.45,.8,.56,.56,.86,.6,.68,.9,.66,.8,.95,.74],body:K([.72,.92,.68],[.44,.78,.58],[.34,.66,.56]),eyeTall:.84,eyeSize:.85,gazeY:.45,headWide:.99,headTall:.98,chin:.2,shoulders:.95,sag:.018,lift:-.012,nod:.12,lean:-.03,pop:-.3,fur:.35,furPace:.35,furRag:.4,furFine:1.1,furOften:.4,furLength:1.1,flowX:.15,flowY:.3,swirl:.1},disdainful:{...Q,...ee,ramp:[.36,.22,.58,.44,.23,.6,.53,.25,.62,.62,.3,.64,.7,.4,.7,.78,.54,.8],body:K([.72,.46,.74],[.5,.26,.62],[.36,.22,.52]),eyeWide:1.2,eyeTilt:-15,eyeSize:1.05,lidTop:.15,gazeY:-.3,headTall:1.02,chin:.1,shoulders:1.03,lift:.012,nod:-.1,lean:-.02,pop:.3,fur:.6,furPace:.35,furRag:.3,furFine:1.2,furOften:.2,furLength:.5,furUp:-1,flowX:0,flowY:-.25,swirl:.05},neutral:{...Q,...ee,ramp:[.72,.64,.46,.76,.68,.5,.8,.73,.54,.84,.78,.59,.88,.83,.65,.92,.88,.72],body:K([.9,.85,.66],[.82,.75,.56],[.74,.66,.5]),eyeWide:1.19,eyeSize:1.05,fur:.5,furPace:.7,furRag:.8,furOften:.6,furLength:.6,flowX:.4,flowY:.4,swirl:.15,hueTake:1.4}};function $e(e){return{...e,ramp:[...e.ramp],body:[...e.body]}}function Ye(e,t){for(let o of Object.keys(e)){let a=e[o];if(typeof a=="number")t[o]=a;else{let n=t[o];for(let s=0;s<a.length;s++)n[s]=a[s]}}return t}var ss=["headWide","headTall","shoulders","chin","sag","lift","nod","roll","lean","eyeWide","eyeTall","eyeTilt","eyeSize","uneven","lidTop","lidTopLean","lidBottom","lidBottomLean"],st=new WeakMap,is=["ramp","body"],da=new Set(["eyeWide","eyeTall","eyeTilt","eyeSize","uneven","lidTop","lidTopLean","lidBottom","lidBottomLean","gazeX","gazeY"]),Nt=new WeakMap,Y={settle:4.74,eyes:1.5,shapes:1.15,colours:.8,shapeDamping:.7,over:.7,least:.2,most:2};function fa(e,t,o,a,n,s,l){let h=s/l;for(let i=0;i<l;i++)t=(t+a*a*(o-e)*h)/(1+2*n*a*h),e+=t*h;return[e,t]}function Ct(e,t,o,a){var h;if(o<=0)return;let n=Y.settle/Math.max(.05,a),s=st.get(e);s||st.set(e,s={});let l=Math.max(1,Math.ceil(o*240));for(let i of Object.keys(t)){let c=t[i],r=e[i];if(typeof c!="number"||r===void 0||r===c&&!s[i])continue;let u=ss.includes(i)&&!da.has(i),w=n*(da.has(i)?Y.eyes:u?Y.shapes:1),[p,d]=fa(r,(h=s[i])!=null?h:0,c,w,u?Y.shapeDamping:1,o,l);e[i]=p,s[i]=d}}function pa(e,t,o,a){var h;if(o<=0)return;Ct(e,t,o,a);let n=Y.settle/Math.max(.05,a),s=Math.max(1,Math.ceil(o*240)),l=Nt.get(e);l||Nt.set(e,l={ramp:[],body:[]});for(let i of is){let c=e[i],r=t[i];for(let u=0;u<r.length;u++){let[w,p]=fa(c[u],(h=l[i][u])!=null?h:0,r[u],n*Y.colours,1,o,s);c[u]=w,l[i][u]=p}}}function ma(e,t){Ye(t,e),st.delete(e),Nt.delete(e)}function wa(e,t){Object.assign(e,t),st.delete(e)}function Wt(e,t,o,a,n=0){for(let s=0;s<e.length;s+=3){let l=s/3,h=n+o*(Math.sin(t*.47+l*1.3)+.6*Math.sin(t*.83+l*2.9)),[i,c,r]=Ht([e[s],e[s+1],e[s+2]],h);a[s]=i,a[s+1]=c,a[s+2]=r}return a}var se=["up-nod","hard-nod","soft-nod","small-beat","eye-lead","body-lift","reverse","gap","hold","take","shake","tilt","look-away","glance","lean-in"],lt=["soft-nod","tilt","shake","glance"];function ht(e,t){return e==="speaking"||e==="listening"&&t!==void 0&&lt.includes(t)}var _e=["nod","lift","roll","turn","gazeX","gazeY","wide","squint","sag","lean","sway","pause","push"],ya=new Set(["roll","turn","gazeX","sway"]),rs={nod:"head",lift:"head",roll:"head",turn:"head",gazeX:"eyes",gazeY:"eyes",wide:"eyes",squint:"eyes",sag:"body",lean:"body",sway:"body",pause:null,push:null},pe={nod:.065,lift:.01,roll:.05,turn:.3,gazeX:1,gazeY:1,wide:1,squint:1,sag:.014,lean:.012,sway:.012,pause:1,push:1},x={fps:24,hz:4.5,settle:2.2,fastest:20,sizeHigh:.8,sizeSad:.4,fasterHigh:1,slowerLow:.4,sizeSpread:.12,lengthSpread:.1,wideSize:.2,wideTall:.08,wideLids:.5,squint:.5,squintTall:.12,squintSize:.06,squintAhead:.06,squintHold:2,squintHz:5,squintDamping:1.25,squintBack:3,blinkAfter:6,flowPush:3,pushHz:7,pushBack:1.8,pushFrames:3,gazeMost:[1.2,2],wideMost:[1,1.6],squintMost:[1,1.5],turnMost:[.6,1],rest:1e-4,step:1/240},P={hz:2,damping:.5,nod:.5,lift:.5,sag:.25,roll:.5,turn:.5,sway:.5,colour:.12,swirl:.6,colourMost:[.25,.5],fur:.2,furMost:[.5,1],furLeast:[.25,.5],front:.08,frontMost:[.2,.35],rest:1e-4},D={hz:6,headHz:2.2,headDamping:.6,phraseHz:.9,breath:.5,fur:.14,push:.7,nod:.012,drop:.0015,rise:.004,shoulders:.004,lean:.006,roll:.02,babble:{syllables:4.6,phrases:[2.3,1.4,3.1],breaths:[.6,.55,.8]}},Se=2.6,V=x.settle,Ge={"up-nod":{evokes:"Lift, openness, a bright or asking tone.",why:"Richard Williams's up accent. Graf 2002 found a small dip then a rise at the start of most sentences (one speaker). The asking tone is an inference.",when:"The first stress of a sentence. Questions.",lag:{eyes:0,head:2,body:4},stroke:{at:4,way:-1},beat:8.5,weight:2,rest:1,moves:{gazeY:[{at:0,to:.5},{at:11,to:0}],nod:[{at:0,to:.35,hz:3},{at:4,to:-1},{at:8.5,to:0,hz:Se}],lift:[{at:0,to:-.3,hz:3},{at:4,to:1},{at:8.5,to:0,hz:Se}],roll:[{at:4,to:.35},{at:8.5,to:0,hz:Se}],sag:[{at:4,to:-.4},{at:8.5,to:0,hz:V}]}},"hard-nod":{evokes:"Force and certainty.",why:"Williams's hard accent. Kelly: the biggest move of a line lands on its operative word.",when:"Once a line at most, on the word that matters most. High-arousal lines.",lag:{eyes:0,head:2,body:3},stroke:{at:4,way:1},beat:8,weight:1.5,rest:1,blink:.5,moves:{gazeY:[{at:0,to:-.5},{at:10,to:0}],nod:[{at:0,to:-.15,hz:3},{at:4,to:1,hz:3.4,damping:.5},{at:9,to:0,hz:3}],lift:[{at:0,to:.15,hz:3},{at:4,to:-.8,hz:3.4,damping:.5},{at:9,to:0,hz:3}],sag:[{at:4,to:.5},{at:9,to:0,hz:V}]}},"soft-nod":{evokes:"Gentleness, agreement, thought.",why:"Williams's soft accent. Thomas and Johnston: the same head move played slowly reads as thoughtful.",when:"Mid-phrase, where the line keeps flowing. Calm, warm and deflated lines.",lag:{eyes:0,head:3,body:5},stroke:{at:4,way:1},beat:9.15,turns:!0,weight:2,rest:1,moves:{gazeY:[{at:0,to:-.3,hz:3},{at:12,to:0,hz:1.5}],nod:[{at:0,to:-.1,hz:2.5},{at:4,to:.7,hz:3.2},{at:9.1,to:0,hz:2.5}],lift:[{at:0,to:.1,hz:2.5},{at:4,to:-.5,hz:3.2},{at:9.1,to:0,hz:2.5}],roll:[{at:4,to:.4,hz:3.2},{at:9.1,to:0,hz:2.5}],turn:[{at:4,to:.25,hz:3.2},{at:9.1,to:0,hz:2.5}],sag:[{at:4,to:.3,hz:2},{at:9.1,to:0,hz:1.6}]}},"small-beat":{evokes:"Rhythm, keeping time, no emphasis.",why:"Kelly: lesser stresses get a small head move. Graf 2002: about 40% of accents carry a clear nod.",when:"The other stressed words in a line.",lag:{eyes:0,head:1.5,body:3},stroke:{at:0,way:1},beat:3,weight:3,rest:1,moves:{nod:[{at:0,to:.4,hz:5},{at:3,to:0,hz:3.6}],lift:[{at:0,to:-.3,hz:5},{at:3,to:0,hz:3.6}],turn:[{at:0,to:.3,hz:5},{at:3,to:0,hz:3.6}]}},"eye-lead":{evokes:"Thought. It decided before it moved.",why:"Lasseter 1994: lead with the eyes. The Disney gaze robot.",when:"The start of a line or a change of thought.",lag:{eyes:0,head:3,body:5},stroke:{at:0,way:1},beat:4.5,weight:1.5,rest:1,moves:{gazeY:[{at:0,to:-1},{at:9,to:0,hz:3}],gazeX:[{at:0,to:.5},{at:9,to:0,hz:3}],turn:[{at:0,to:.45},{at:4.5,to:0,hz:Se}],nod:[{at:0,to:.7},{at:4.5,to:0,hz:Se}],lift:[{at:0,to:-.5},{at:4.5,to:0,hz:Se}],sag:[{at:0,to:.3},{at:4.5,to:0,hz:V}]}},"body-lift":{evokes:"A breath in, energy gathering.",why:"Johnston note 7: the body lifts four frames before the word. Takayama 2011: showing forethought raised readability and appeal.",when:"Just before the main word of an excited line.",lag:{body:0,eyes:2,head:4},stroke:{at:0,way:-1},beat:5,weight:1.5,rest:1,moves:{sag:[{at:0,to:-1},{at:9,to:0,hz:V}],lean:[{at:0,to:1},{at:9,to:0,hz:V}],gazeY:[{at:0,to:.4},{at:7,to:0}],nod:[{at:0,to:-.6},{at:5,to:0,hz:V}],lift:[{at:0,to:.8},{at:5,to:0,hz:V}]}},reverse:{evokes:"A change of mind or attitude.",why:"Larson and Kelly: the strongest tool for a big emotional turn.",when:"The turn in a line. Once in a passage.",lag:{body:0,eyes:1,head:3},stroke:{at:5,way:0},beat:8.5,weight:.7,rest:3,blink:.4,moves:{sway:[{at:0,to:-.5},{at:5,to:1},{at:24,to:0,hz:1}],gazeX:[{at:0,to:-.3},{at:5,to:.6},{at:14,to:0,hz:2}],roll:[{at:0,to:-.5},{at:5,to:1},{at:24,to:0,hz:1}],turn:[{at:0,to:-.4},{at:5,to:.8},{at:24,to:0,hz:1}]}},gap:{evokes:"Suspense, weight on the next word.",why:"Kelly: a pause just before the climax.",when:"Right before the single most important word.",lag:{eyes:5,head:7,body:9},stroke:{at:0,way:-1},beat:4,weight:1,rest:2,moves:{pause:[{at:0,to:1,hz:8},{at:6,to:0,hz:5}],gazeY:[{at:0,to:.3},{at:5,to:0}],nod:[{at:0,to:-.35},{at:4,to:0,hz:V}],lift:[{at:0,to:.4},{at:4,to:0,hz:V}],sag:[{at:0,to:-.25},{at:4,to:0,hz:V}]}},hold:{evokes:"Sincerity. It lets the line land.",why:"Kelly on pause. Lasseter 1994: a full stop looks dead, so one part keeps drifting.",when:"After the line that matters most.",lag:{eyes:0,head:0,body:0},stroke:null,beat:null,weight:.6,rest:3,moves:{pause:[{at:0,to:.85,hz:3},{at:20,to:0,hz:1.5}]}},take:{evokes:"Surprise.",why:"A. Williams 2020: dip, snap to a wide extreme for two frames, settle.",when:"A reaction to something unexpected. Rare.",lag:{eyes:0,head:2,body:4},stroke:{at:4,way:-1},beat:8,weight:.4,rest:3,blink:.6,moves:{gazeY:[{at:0,to:-.5},{at:5,to:.4},{at:10,to:0}],wide:[{at:7,to:1,hz:8},{at:11,to:0,hz:2.5}],nod:[{at:0,to:.8},{at:4,to:-1,hz:8},{at:8,to:0,hz:2}],lift:[{at:0,to:-.7},{at:4,to:1.2,hz:8},{at:8,to:0,hz:2}],sag:[{at:0,to:.6},{at:3,to:-.8,hz:8},{at:7,to:0,hz:V}]}},shake:{evokes:"No. Also very, or not sure.",why:"McClave 2000: speakers' head movements carry meaning, with patterns for intensification and for uncertain statements (abstract read). Kendon 2002 on the head shake, not read.",when:"On the word that refuses or denies. On an intensifier.",lag:{eyes:0,head:0,body:2},stroke:{at:0,way:0},beat:2.5,weight:.8,rest:2,moves:{turn:[{at:0,to:.7,hz:6},{at:2.5,to:-.7,hz:6},{at:5.5,to:.4,hz:6},{at:8.5,to:0,hz:3}],gazeX:[{at:0,to:-.25,hz:6},{at:2.5,to:.25,hz:6},{at:5.5,to:-.15,hz:6},{at:8.5,to:0,hz:3}],sway:[{at:0,to:-.2,hz:4},{at:2.5,to:.2,hz:4},{at:8.5,to:0,hz:V}]}},tilt:{evokes:"A question, doubt, or fondness.",why:"Head tilts are reported to convey interest, uncertainty and questioning (a 2025 review of conversational head gestures, arXiv 2512.03636, snippet read). McClave 2000 links head movement to uncertain statements.",when:"A question. A line it is not sure of. A fond line.",lag:{eyes:0,head:1,body:3},stroke:{at:0,way:0},beat:6,weight:1,rest:2,moves:{roll:[{at:0,to:1,hz:3},{at:14,to:0,hz:1.6}],lift:[{at:0,to:.3,hz:3},{at:14,to:0,hz:1.6}],gazeY:[{at:0,to:.2},{at:12,to:0}],sway:[{at:0,to:-.35,hz:2.5},{at:14,to:0,hz:1.4}]}},"look-away":{evokes:"Thinking. Searching for the word.",why:"Andrist 2013: speakers look away while they think, for about 3.5 seconds, starting before they speak. Lasseter 1994: the eyes lead the head.",when:"Just before an answer. Mid-line, at a word it has to find.",lag:{eyes:0,head:3,body:6},stroke:{at:0,way:0},beat:6,weight:.8,rest:3,moves:{gazeX:[{at:0,to:1},{at:16,to:0,hz:3}],gazeY:[{at:0,to:.6},{at:16,to:0,hz:3}],turn:[{at:0,to:.8,hz:2.6},{at:16,to:0,hz:2.2}],nod:[{at:0,to:-.3,hz:2.6},{at:16,to:0,hz:2.2}],roll:[{at:0,to:.3,hz:2.6},{at:16,to:0,hz:2}]}},glance:{evokes:"This one. That one. A place for each thing it names.",why:"McClave, Kim, Tamer and Mileff 2007: the head takes a new position for each item of a list, in four languages (abstract read). McClave 2000: the head points to what is talked about.",when:"Each item of a list. Each of two alternatives. A thing on the screen.",lag:{eyes:0,head:2,body:4},stroke:{at:0,way:0},beat:4.5,weight:1,rest:0,moves:{gazeX:[{at:0,to:.8},{at:9,to:0,hz:3}],turn:[{at:0,to:.7},{at:10,to:0,hz:2.4}],nod:[{at:0,to:.25},{at:4.5,to:0,hz:Se}],sway:[{at:0,to:.4,hz:3},{at:10,to:0,hz:1.8}]}},"lean-in":{evokes:"Interest, closeness, this matters.",why:"Mehrabian's work on immediacy lists a forward lean as a cue of liking and interest (not read). Larson: the body commits before the word.",when:"The word that matters in a warm or earnest line.",lag:{head:0,eyes:1,body:2},stroke:{at:0,way:1},beat:6,weight:.8,rest:2,moves:{wide:[{at:0,to:.25,hz:4},{at:15,to:0,hz:1.6}],lean:[{at:0,to:1,hz:4},{at:16,to:0,hz:1.5}],sag:[{at:0,to:-.3,hz:4},{at:16,to:0,hz:1.5}],nod:[{at:0,to:.35,hz:4},{at:16,to:0,hz:1.6}],lift:[{at:0,to:-.2,hz:4},{at:16,to:0,hz:1.6}]}}},it=()=>({value:0,speed:0});function ba(){let e={};for(let o of _e)e[o]={value:0,speed:0,to:0,hz:x.settle,damping:1,due:[]};let t={};for(let o of se)t[o]=0;return{since:0,springs:e,way:{},side:-1,waits:t,trail:{x:0,y:0,vx:0,vy:0},swell:{value:0,speed:0},ripple:null,blink:null,voice:{level:0,amount:0,clock:0,quiet:D.breath,side:-1,quick:it(),head:it(),phrase:it(),tilt:it()}}}function xa(e,t=Math.random,o=se){let a=o.filter(s=>e.waits[s]===0),n=t()*a.reduce((s,l)=>s+Ge[l].weight,0);for(let s of a)if(n-=Ge[s].weight,n<0)return s;return a[a.length-1]}function ct({pleasure:e,arousal:t}){let o=l=>Math.min(1,Math.max(-1,l)),a=Math.max(0,o(t)),n=Math.max(0,-o(t)),s=n*Math.max(0,-o(e));return{size:1+x.sizeHigh*a+x.sizeSad*s,speed:(1+x.fasterHigh*a)/(1+x.slowerLow*n)}}var va=(e,t=1)=>ct(e).speed*Math.min(4,Math.max(.25,t));function Ma(e,t,o=1){let a=Ge[e];return a.stroke?a.stroke.at/va(t,o)/x.fps:0}function ls(e,t,o=1){return Ge[e].lag.head/x.fps+Ma(e,t,o)}function qt(e,t,o,a=Math.random,n=1,s=0,l={}){var m,f,M,b,S,T,z,N,F;let h=Math.max(0,(m=l.size)!=null?m:1);if(!(n>0)||!(h>0))return!1;let i=Ge[t],c=k=>a?1+k*(2*a()-1):1,u=ct(o).size*h*c(x.sizeSpread),w=c(x.lengthSpread)/va(o,l.speed),p=s==="preparation"?((M=(f=i.stroke)==null?void 0:f.at)!=null?M:0)*w/x.fps:s,d=1;Object.keys(i.moves).some(k=>ya.has(k))&&(d=e.side=(b=l.side)!=null?b:-e.side);let y=1;i.turns&&(y=-((S=e.way[t])!=null?S:-1),e.way[t]=y),e.since=0;let g=(k,H)=>k/x.fps+Math.max(0,H*w/x.fps-p),v=i.beat===null?null:g(i.lag.head,i.beat);e.ripple=v===null||!i.stroke?null:{from:g(i.lag.head,i.stroke.at),at:v,up:-i.stroke.way*y,across:i.stroke.way===0?d:0,speed:1/w},e.blink=v!==null&&i.blink&&a&&a()<i.blink?v+x.blinkAfter*w/x.fps:null;for(let k of _e){let H=e.springs[k];if(k==="squint"){let C=i.stroke,ae=C?Math.abs((N=(z=(T=i.moves.nod)==null?void 0:T.find(re=>re.at===C.at))==null?void 0:z.to)!=null?N:0):0;if(!C||v===null||C.way===0||i.moves.wide||ae===0){H.due=[{time:0,to:0,hz:x.settle,damping:1}];continue}H.due=[{time:Math.max(0,g(i.lag.head,C.at)-x.squintAhead),to:-C.way*y*ae*x.squint*u*Math.sqrt(n),hz:x.squintHz/w,damping:x.squintDamping},{time:g(i.lag.head,((F=i.beat)!=null?F:0)+x.squintHold),to:0,hz:x.squintBack/w,damping:1}];continue}if(k==="push"){let C=v;H.due=C===null?[{time:0,to:0,hz:x.pushBack,damping:1}]:[{time:C,to:u,hz:x.pushHz,damping:1},{time:C+x.pushFrames*w/x.fps,to:0,hz:x.pushBack,damping:1}];continue}let J=i.moves[k];if(!J){H.due=[{time:0,to:0,hz:x.settle,damping:1}];continue}let ge=rs[k],A=ge?i.lag[ge]:0,R=ge==="eyes"?Math.sqrt(n):n,be=pe[k]*(k==="pause"?1:u*(ya.has(k)?d:y)*R),xe=J.filter((C,ae)=>ae===J.length-1||J[ae+1].at*w/x.fps>p);H.due=xe.map(C=>{var ae,re;return{time:g(A,C.at),to:C.to*be,hz:Math.min(x.fastest,((ae=C.hz)!=null?ae:x.hz)/w),damping:(re=C.damping)!=null?re:1}})}for(let k of se)e.waits[k]=Math.max(0,e.waits[k]-1);return e.waits[t]=i.rest,!0}function ka(e,t,o,a,n,s={},l=Math.random){if(!n||!(n>0))return void qt(e,o,a,l,1,"preparation",s);let h=ls(o,a,s.speed);if(n>=h)return void t.push({name:o,options:s,wait:n-h});qt(e,o,a,l,1,Math.min(Ma(o,a,s.speed),h-n),s)}function Sa(e,t,o,a,n=Math.random){for(let s=0;s<t.length;s++){let l=t[s];l.wait-=a,!(l.wait>0)&&(t.splice(s--,1),qt(e,l.name,o,n,1,-l.wait,l.options))}}function Aa(e){let t=e.ripple;return t?{wait:t.at-e.since,begun:e.since>=t.from,up:t.up,across:t.across,speed:t.speed}:null}function Ta(e){e.ripple=null}function Ea(e){return e.blink===null||e.since<e.blink?!1:(e.blink=null,!0)}function za(e,t,o){e.voice.level=t===null?null:Math.min(1,Math.max(0,t)),e.voice.amount=Math.max(0,o)}function hs(e){let{syllables:t,phrases:o,breaths:a}=D.babble,n=e%(o.reduce((h,i)=>h+i,0)+a.reduce((h,i)=>h+i,0)),s=0;for(;n>=o[s]+a[s];)n-=o[s]+a[s++];if(n>=o[s])return 0;let l=.5-.5*Math.cos(2*Math.PI*t*n);return(.75+.25*Math.sin(1.7*e))*(.4+.6*l)}function rt(e,t,o,a,n){let s=2*Math.PI*o;e.speed=(e.speed+s*s*(t-e.value)*n)/(1+2*a*s*n),e.value+=e.speed*n}function La(e){let{head:t,phrase:o,tilt:a}=e.voice;return{nod:D.nod*t.value,lift:D.rise*o.value-D.drop*t.value,roll:D.roll*a.value}}function ut(e){e.ripple=null,e.blink=null,e.voice.level=0;for(let t of _e){let o=e.springs[t];!o.due.length&&o.to===0||(o.due=[],o.to=0,o.hz=x.settle,o.damping=1)}}function Ra(e){ut(e);for(let o of _e)e.springs[o].value=e.springs[o].speed=0;e.trail.x=e.trail.y=e.trail.vx=e.trail.vy=0,e.swell.value=e.swell.speed=0;let t=e.voice;for(let o of[t.quick,t.head,t.phrase,t.tilt])o.value=o.speed=0;t.quiet=D.breath}function ga(e){let t=e.springs,o=La(e);return{down:P.nod*(t.nod.value+o.nod)/pe.nod-P.lift*(t.lift.value+o.lift)/pe.lift+P.sag*t.sag.value/pe.sag,across:P.roll*(t.roll.value+o.roll)/pe.roll+P.turn*t.turn.value/pe.turn+P.sway*t.sway.value/pe.sway}}function $t(e,t){if(t<=0)return;let o=Math.ceil(t/x.step),a=t/o;for(let c=0;c<o;c++){e.since+=a;for(let m of _e){let f=e.springs[m];for(;f.due.length&&f.due[0].time<=e.since;){let b=f.due.shift();f.to=b.to,f.hz=b.hz,f.damping=b.damping}let M=2*Math.PI*f.hz;f.speed=(f.speed+M*M*(f.to-f.value)*a)/(1+2*f.damping*M*a),f.value+=f.speed*a}let r=e.voice;r.clock+=a;let u=r.level===null?hs(r.clock):r.level;u>0?(r.quiet>=D.breath&&(r.side=-r.side),r.quiet=0):r.quiet+=a;let w=r.quiet<D.breath?r.amount:0;rt(r.quick,u*r.amount,D.hz,1,a),rt(r.head,u*r.amount,D.headHz,D.headDamping,a),rt(r.phrase,w,D.phraseHz,1,a),rt(r.tilt,w*r.side,D.phraseHz,1,a);let{down:p,across:d}=ga(e),y=e.trail,g=2*Math.PI*P.hz;y.vx=(y.vx+g*g*(d-y.x)*a)/(1+2*P.damping*g*a),y.vy=(y.vy+g*g*(p-y.y)*a)/(1+2*P.damping*g*a),y.x+=y.vx*a,y.y+=y.vy*a;let v=e.swell;v.speed=(v.speed+g*g*(Math.sqrt(p*p+d*d)-v.value)*a)/(1+2*P.damping*g*a),v.value+=v.speed*a}for(let c of _e){let r=e.springs[c],u=x.rest*pe[c];!r.due.length&&r.to===0&&Math.abs(r.value)<u&&Math.abs(r.speed)<10*u&&(r.value=r.speed=0)}let n=e.voice;if(n.level===0&&n.quiet>=D.breath)for(let c of[n.quick,n.head,n.phrase,n.tilt])Math.abs(c.value)<x.rest&&Math.abs(c.speed)<10*x.rest&&(c.value=c.speed=0);let{down:s,across:l}=ga(e),h=e.trail;s===0&&l===0&&Math.max(Math.abs(h.x),Math.abs(h.y))<P.rest&&Math.max(Math.abs(h.vx),Math.abs(h.vy))<10*P.rest&&(h.x=h.y=h.vx=h.vy=0);let i=e.swell;s===0&&l===0&&Math.abs(i.value)<P.rest&&Math.abs(i.speed)<10*P.rest&&(i.value=i.speed=0)}var Pa=()=>({flowX:0,flowY:0,swirl:0,fur:1,slideX:0,slideY:0});function Fa(e,t){let{x:o,y:a}=e.trail,n=Math.hypot(o,a),s=(c,r)=>n>0?me(c*n,r)/n:c,l=s(P.colour,P.colourMost),h=s(P.front,P.frontMost);t.flowX=l*o,t.flowY=-l*a,t.swirl=P.swirl*t.flowY;let i=P.fur*e.swell.value;return t.fur=(1+me(i,i<0?P.furLeast:P.furMost))*(1+D.fur*Math.max(0,e.voice.quick.value)),t.slideX=h*o,t.slideY=-h*a,t}var Yt=e=>Math.min(1,Math.max(0,e.springs.pause.value)),_a=e=>x.flowPush*Math.max(0,e.springs.push.value)+D.push*Math.max(0,e.voice.quick.value);function Ba(e,t){let o=Math.max(1,Math.abs(t));return me(t+me(e.springs.turn.value,x.turnMost),[o,o+.2])}var Ia=e=>e.springs.sway.value;function me(e,[t,o]){let a=Math.abs(e);return a<=t?e:Math.sign(e)*(t+(o-t)*Math.tanh((a-t)/(o-t)))}function Oa(e,t,o){Ye(e,o);let a=t.springs,n=me(a.wide.value,x.wideMost),s=me(a.squint.value,x.squintMost),l=La(t);return o.nod+=a.nod.value+l.nod,o.lift+=a.lift.value+l.lift,o.roll+=a.roll.value+l.roll,o.gazeX+=me(a.gazeX.value,x.gazeMost),o.gazeY+=me(a.gazeY.value,x.gazeMost),o.eyeSize*=(1+x.wideSize*n)*(1+x.squintSize*s),o.eyeTall*=(1+x.wideTall*n)*(1+x.squintTall*s),o.lidTop+=x.wideLids*n,o.lidBottom+=x.wideLids*n,o.sag+=a.sag.value-D.shoulders*t.voice.phrase.value,o.lean+=a.lean.value+D.lean*t.voice.phrase.value,o}var Ue=["idle","listening","thinking","speaking","working"],Da=["eyeTilt","gazeX","gazeY","nod","roll","lean","lift","sag","swirl"],Na=["eyeWide","eyeTall","eyeSize","glow","shoulders"],Ha=["fur","furPace","furRag","furFine","furLength"],cs={idle:null,listening:{hue:40,flow:.4,add:{eyeTilt:-15,nod:.07,lean:.07,lift:.01,sag:-.008},times:{eyeWide:1.08,eyeTall:1.14,eyeSize:1.2,shoulders:.98},waves:{fur:1.35,furPace:.3}},thinking:{hue:-40,flow:1.5,add:{eyeTilt:-11,gazeX:.9,gazeY:1.3,nod:-.1,roll:.1,swirl:.5},times:{eyeSize:.96,shoulders:.98},waves:{fur:.8,furPace:1.6,furLength:.6}},speaking:{hue:-20,flow:2.5,add:{nod:.02,lean:.03,lift:.006},times:{eyeTall:1.05,eyeSize:1.1,glow:1.4},waves:{fur:1.05,furPace:1.1}},working:null};function us(e){var a,n,s,l,h;let t=cs[e],o={hue:(a=t==null?void 0:t.hue)!=null?a:0,flowPace:(n=t==null?void 0:t.flow)!=null?n:1};for(let i of Da)o[i]=(s=t==null?void 0:t.add[i])!=null?s:0;for(let i of Na)o[i]=(l=t==null?void 0:t.times[i])!=null?l:1;for(let i of Ha)o[i]=(h=t==null?void 0:t.waves[i])!=null?h:1;return o}var dt=Object.fromEntries(Ue.map(e=>[e,us(e)]));function Ca(e,t,o){Ye(e,o);let a=typeof t=="string"?dt[t]:t;o.hue+=a.hue*o.hueTake,o.flowPace*=a.flowPace;for(let n of Da)o[n]+=a[n];for(let n of Na)o[n]*=a[n];for(let n of Ha)o[n]*=a[n];return o}var ds=.35,Gt=.5,fs=["turn","tint","feelings"],ps=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i,Ut=e=>typeof e=="string"?`"${e}"`:String(e);function Wa(e,t){if(typeof e!="string"||!ps.test(e))throw new Error(`visi: ${t} is ${Ut(e)}. It must be a hex colour such as "#3b6cff"`);let o=e.length===4?[...e.slice(1)].map(n=>n+n).join(""):e.slice(1),a=n=>parseInt(o.slice(n,n+2),16)/255;return[a(0),a(2),a(4)]}var qa=(e,t,o)=>[e[0]+(t[0]-e[0])*o,e[1]+(t[1]-e[1])*o,e[2]+(t[2]-e[2])*o];function ft(e,t){let o=Math.min(1,Math.max(0,t))*(e.length-1),a=Math.floor(o);return qa(e[a],e[Math.min(e.length-1,a+1)],o-a)}function $a(e){if(e===void 0)return fe;if(e===null||typeof e!="object"||Array.isArray(e))throw new Error("visi: colours must be an object with any of turn, tint and feelings");for(let i of Object.keys(e))if(!fs.includes(i))throw new Error(`visi: colours has no part named "${i}". Its parts are turn, tint and feelings`);let{turn:t,tint:o,feelings:a}=e;if(t!==void 0&&!(typeof t=="number"&&Number.isFinite(t)))throw new Error(`visi: colours.turn is ${Ut(t)}. It must be a number of degrees`);let n=o===void 0?null:Wa(o,"colours.tint");if(a!==void 0&&(a===null||typeof a!="object"||Array.isArray(a)))throw new Error("visi: colours.feelings must be an object of feelings, each with a list of hex colours");let s={};for(let[i,c]of Object.entries(a!=null?a:{})){if(!O.includes(i))throw new Error(`visi: colours.feelings has no feeling named "${i}". The feelings are ${O.join(", ")}`);if(!Array.isArray(c))throw new Error(`visi: colours.feelings.${i} is ${Ut(c)}. It must be a list of two or more hex colours`);if(c.length<2)throw new Error(`visi: colours.feelings.${i} has ${c.length===1?"1 colour":"no colours"}. It needs two or more`);s[i]=c.map((r,u)=>Wa(r,`colours.feelings.${i}[${u}]`))}let l=i=>{let c=[];for(let r=0;r<i.length;r+=3){let u=[i[r],i[r+1],i[r+2]];t!==void 0&&(u=Ht(u,t)),n&&(u=qa(u,n,ds)),c.push(...u)}return c},h={};for(let i of O){let c=s[i],r=fe[i];if(!c&&t===void 0&&!n){h[i]=r;continue}let u=c?Me.flatMap((p,d)=>ft(c,Gt*d/(Me.length-1))):r.ramp,w=c?K(ft(c,Gt),ft(c,(1+Gt)/2),ft(c,1)):r.body;h[i]={...r,ramp:l(u),body:l(w)}}return h}var te={calm:{pleasure:.7,arousal:-1,dominance:.4},warm:{pleasure:.5,arousal:0,dominance:.25},curious:{pleasure:1,arousal:1,dominance:-1},unsure:{pleasure:-.25,arousal:.25,dominance:-.5},delighted:{pleasure:1,arousal:1,dominance:1},startled:{pleasure:-1,arousal:1,dominance:-1},angry:{pleasure:-1,arousal:1,dominance:1},deflated:{pleasure:-1,arousal:-1,dominance:-1},docile:{pleasure:1,arousal:-1,dominance:-1},disdainful:{pleasure:-1,arousal:-1,dominance:1},neutral:{pleasure:0,arousal:0,dominance:0}},ms=4,ws=1e-4,pt=(e,t)=>Math.hypot(e.pleasure-t.pleasure,e.arousal-t.arousal,e.dominance-t.dominance),Xt=e=>Math.min(1,Math.max(-1,e)),jt=e=>({pleasure:Xt(e.pleasure),arousal:Xt(e.arousal),dominance:Xt(e.dominance)});function Ya(e){let t=O[0];for(let o of O)pt(e,te[o])<pt(e,te[t])&&(t=o);return t}function ys(e){let t={},o=O.find(n=>pt(e,te[n])<ws),a=0;for(let n of O)t[n]=o?n===o?1:0:1/Math.pow(pt(e,te[n]),ms),a+=t[n];for(let n of O)t[n]/=a;return t}var gs=["sproutAt","sproutSpread","sproutTall","sproutFat","sproutBud","sproutBeat","sproutDroop","sproutCount","sproutUp","sproutJolt"];function Kt(e,t){if(!t)return e;let o={...e};for(let a of O)t[a]&&(o[a]={...e[a],...t[a]});return o}function mt(e,t,o=fe){let a=ys(e),n=o[O[0]];for(let h of Object.keys(n)){let i=n[h];if(typeof i=="number"){let c=0;for(let r of O)c+=a[r]*o[r][h];t[h]=c}else{let c=t[h];for(let r=0;r<i.length;r++){let u=0;for(let w of O)u+=a[w]*o[w][h][r];c[r]=u}}}let s=0,l=null;for(let h of O){let i=a[h]*o[h].sprout;i>s&&(s=i,l=o[h])}if(l)for(let h of gs)t[h]=l[h];return t}function Xe(e){if(typeof e!="string")return jt(e);let t=te[e];if(!t)throw new Error(`visi: no feeling named "${e}"`);return{...t}}function Ga(e,t,o,a,n){let s=n*n,l=s*n;return((1-3*n+3*s-l)*e+(4-6*s+3*l)*t+(1+3*n+3*s-3*l)*o+l*a)/6}function Ua(e){let t=e.length,o=[2*e[0][0]-e[1][0],e[1][1]],a=[2*e[t-1][0]-e[t-2][0],2*e[t-1][1]-e[t-2][1]],n=[o,...e,a],s=(r,u)=>Ga(n[r][0],n[r+1][0],n[r+2][0],n[r+3][0],u),l=(r,u)=>Ga(n[r][1],n[r+1][1],n[r+2][1],n[r+3][1],u),h=[];for(let r=0;r<t-1;r++)h.push(s(r,0));let i=h[0],c=s(t-2,1);return r=>{if(r<=i)return l(0,0);if(r>=c)return l(t-2,1);let u=0;for(;u<t-2&&r>h[u+1];)u++;let w=0,p=1;for(let d=0;d<32;d++){let y=(w+p)/2;s(u,y)<r?w=y:p=y}return l(u,(w+p)/2)}}function Xa(e){let t=[];for(let o=0;o<512;o++){let a=-1+2*o/511,n=a<e.mid,s=Math.min(1,n?(e.mid-a)/(e.mid+1):(a-e.mid)/(1-e.mid)),l=n?e.low:e.high;t.push(e.wide*Math.pow(Math.max(0,1-Math.pow(s,l)),1/l))}return t}var bs=1.1;function we(e){return{name:e.name,half:e.half,widths:Xa(e),full:Xa({...e,low:e.low+bs}),wide:e.wide,depth:e.depth,drift:0,pivot:e.pivot*e.half,eyes:{x:e.eyes.fx*e.wide,y:e.eyes.fy*e.half,halfWide:e.eyes.w/2,halfTall:e.eyes.h/2,tilt:e.eyes.tilt,pill:e.eyes.pill,swing:e.eyes.swing}}}var ja={fy:.05,w:.03,h:.052,tilt:0,pill:1,swing:0},xs={fx:.58,fy:-.15,w:.022,h:.022,tilt:0,pill:1,swing:0},vs={fx:.49,fy:.15,w:.052,h:.036,tilt:0,pill:1,swing:.5},Ms={fx:.42,fy:-.05,w:.058,h:.062,tilt:0,pill:1,swing:0},ks={fx:.5,fy:.15,w:.052,h:.1,tilt:0,pill:1,swing:0},Ss={fx:.45,fy:-.15,w:.08,h:.08,tilt:0,pill:1,swing:0},As={fx:.6,fy:0,w:.052,h:.06,tilt:0,pill:1,swing:0},ye=1.1,ie={small:we({name:"Small",half:.105,wide:.115,mid:-.1,low:2.1,high:2,depth:ye,pivot:-.24,eyes:xs}),capsule:we({name:"Capsule",half:.19,wide:.105,mid:0,low:3.2,high:3.2,depth:ye,pivot:-.42,eyes:ks}),big:we({name:"Big",half:.17,wide:.16,mid:-.15,low:2.3,high:2.1,depth:ye,pivot:-.41,eyes:Ms}),block:we({name:"Block",half:.12,wide:.125,mid:.6,low:2.6,high:2.95,depth:ye,pivot:-.3,eyes:vs}),pebble:we({name:"Pebble",half:.115,wide:.16,mid:-.1,low:1.9,high:1.8,depth:ye,pivot:-.26,eyes:{...ja,fx:.41}}),drop:we({name:"Drop",half:.17,wide:.12,mid:-.35,low:2.2,high:1.55,depth:ye,pivot:-.42,eyes:{...ja,fx:.4}}),dome:we({name:"Dome",half:.13,wide:.135,mid:-.7,low:5,high:2,depth:ye,pivot:-.35,eyes:Ss}),loaf:we({name:"Loaf",half:.095,wide:.19,mid:0,low:3.2,high:3.2,depth:ye,pivot:-.16,eyes:As})},wt=Object.keys(ie);var Ka=.7;function Ae(e,t,o={}){var i,c;let a=Ua(t),n=[];for(let r=0;r<512;r++)n.push(a(Ka*(1-r/511)));let s=n[511],l=Math.max(...n),h=(i=o.neck)!=null?i:t[0][1];for(let r=0;r<512;r++){let u=n[r]+(h-s)*(1-Math.min(1,Math.max(0,(n[r]-s)/(l-s))));n[r]=h+(u-h)*((c=o.shoulders)!=null?c:1)}return{name:e,widths:n,top:0,base:-Ka,neck:h,widest:Math.max(...n)}}var Te={mountain:Ae("Mountain",[[0,.058],[.025,.066],[.07,.24],[.14,.335],[.3,.385],[.7,.4]],{shoulders:.9}),column:Ae("Column",[[0,.06],[.03,.13],[.08,.165],[.2,.175],[.7,.18]],{neck:.045}),square:Ae("Square",[[0,.05],[.03,.05],[.05,.085],[.085,.29],[.125,.338],[.3,.35],[.7,.35]],{neck:.047}),longneck:Ae("Long neck",[[0,.03],[.1,.032],[.16,.06],[.26,.16],[.45,.22],[.7,.25]]),slight:Ae("Slight",[[0,.04],[.04,.1],[.12,.15],[.6,.19]]),shrug:Ae("Shrug",[[0,.055],[.02,.062],[.05,.2],[.09,.238],[.16,.25],[.7,.26]]),taper:Ae("Taper",[[0,.035],[.05,.045],[.1,.11],[.2,.14],[.45,.17],[.7,.2]])},yt=Object.keys(Te);var Ts=.03,Jt=.15,Va=38,Es=63,zs=.8,Ls=.004,X={deep:[.96,1.04],deepFrom:-.64,deepTo:.43,driftFrom:-.75,driftTo:.64},Ja=(e,t,o)=>{let a=Math.min(1,Math.max(0,(o-e)/(t-e)));return a*a*(3-2*a)},$=(e,t,o)=>e+(t-e)*o;function Rs(e){let t=1/0;for(let o=0;o<512;o++){let a=-e.half+2*e.half*o/511,n=a/e.half,s=e.depth*$(X.deep[0],X.deep[1],Ja(X.deepFrom,X.deepTo,n)),l=e.drift*e.wide*$(1,-1,Ja(X.driftFrom,X.driftTo,n));for(let h=0;h<32;h++){let i=2*Math.PI*h/32;t=Math.min(t,Math.hypot(e.widths[o]*Math.cos(i),a-e.pivot,l+e.widths[o]*s*Math.sin(i)))}}return t*zs-Ls}function Be(e,t){return Te[t].neck<=Rs(ie[e])}var Za=wt.flatMap(e=>yt.filter(t=>Be(e,t)).map(t=>({head:e,body:t}))),oe={keeper:{head:"small",body:"mountain",sink:.045},visitor:{head:"capsule",body:"slight",sink:.03},sprout:{head:"big",body:"slight",sink:.035},sentinel:{head:"block",body:"square",sink:.01},lantern:{head:"pebble",body:"column",sink:.03},flame:{head:"drop",body:"taper",sink:.03},warden:{head:"dome",body:"square",sink:.03}},Zt=Object.keys(oe);function Ps(e){var t;return(t=Zt.find(o=>oe[o].head===e.head&&oe[o].body===e.body))!=null?t:null}var Qt=.775,gt=.19,Fs=.88,Vt=180,Qa=(e,t)=>{let o=Math.min(1,Math.max(0,t))*(e.length-1),a=Math.min(e.length-2,Math.floor(o));return $(e[a],e[a+1],o-a)};function _s(e,t,o){let a=Qt*o,n=t-gt*t,s=new Float32Array(Vt+1);for(let l=0;l<=Vt;l++){let h=Math.PI*l/Vt,i=Math.sin(h)*a,c=Math.cos(h)*n,r=0,u=4;for(let w=0;w<24;w++){let p=.5*(r+u);Math.abs(c*p)<=t&&i*p<=Qa(e,(c*p+t)/(2*t))?r=p:u=p}s[l]=Math.min(1,Fs*r)}return s}function eo(e,t){return Qa(e.pulls,Math.abs(t-2*Math.PI*Math.round(t/(2*Math.PI)))/Math.PI)}function to(e){let t=ie[e.head],o=Te[e.body],a=Ps(e),n=Math.min(-t.half+(a?oe[a].sink:Ts),t.pivot),s=Float32Array.from(t.widths),l={wide:t.wide,half:t.half,pivot:t.pivot,depth:t.depth,drift:t.drift,eyes:{...t.eyes},top:n,base:n+o.base-o.top,neck:o.neck,widest:o.widest,head:s,full:Float32Array.from(t.full),body:Float32Array.from(o.widths),turn:Va,pulls:_s(s,t.half,t.wide)},h=Math.asin(Math.min(1,t.eyes.x/tn(l,t.eyes.y)))*180/Math.PI;return l.turn=Math.min(Va,Es-h),l}function en(e,t,o){let a=(s,l)=>s.map((h,i)=>$(h,l[i],o)),n={};for(let s of Object.keys(e.eyes))n[s]=$(e.eyes[s],t.eyes[s],o);return{wide:$(e.wide,t.wide,o),half:$(e.half,t.half,o),pivot:$(e.pivot,t.pivot,o),depth:$(e.depth,t.depth,o),drift:$(e.drift,t.drift,o),eyes:n,top:$(e.top,t.top,o),base:$(e.base,t.base,o),neck:$(e.neck,t.neck,o),widest:$(e.widest,t.widest,o),head:a(e.head,t.head),full:a(e.full,t.full),body:a(e.body,t.body),turn:$(e.turn,t.turn,o),pulls:a(e.pulls,t.pulls)}}function tn(e,t){let o=Math.min(1,Math.max(0,(t+e.half)/(2*e.half)))*511,a=Math.min(510,Math.floor(o));return $(e.head[a],e.head[a+1],o-a)}function on(e,t){for(let o=511;o>0;o--){if(e.head[o-1]>=t){let a=e.head[o-1]-e.head[o],n=a>1e-6?(e.head[o-1]-t)/a:0;return-e.half+2*e.half*(o-1+Math.min(1,Math.max(0,n)))/511}if(e.head[o-1]<e.head[o])return-e.half+2*e.half*o/511}return-e.half}function an(e,t){let{x:o,y:a,halfWide:n,halfTall:s}=e.eyes,l=1/0;for(let c of[a-s,a,a+s])l=Math.min(l,tn(e,c));let h=(l-.008-o-t)/n,i=(o-.004)/n;return Math.max(.3,Math.min(h,i))}function oo(e,t=new Uint8Array(512*3*4)){let o=1e-6,a=1e-6;for(let s=0;s<512;s++)o=Math.max(o,e.head[s]*e.head[s],e.full[s]*e.full[s]),a=Math.max(a,e.body[s]);return[{values:e.head,range:o,power:2},{values:e.full,range:o,power:2},{values:e.body,range:a,power:1}].forEach(({values:s,range:l,power:h},i)=>{for(let c=0;c<512;c++){let r=Math.round(Math.min(Math.max(s[c]**h/l,0),1)*65535),u=(i*512+c)*4;t[u]=r>>8,t[u+1]=r&255,t[u+3]=255}}),{width:512,height:3,bytes:t,headRange:o,bodyRange:a}}var Bs=3,Is=2,Os=["size","speed","side","lead"],sn=new WeakMap,rn=e=>sn.get(e),bt=e=>Math.min(1,Math.max(0,e));function ao(e,t){var s,l,h,i;if(e.figure!==void 0&&!(e.figure in oe))throw new Error(`visi: no figure named "${e.figure}"`);let o=e.figure===void 0?void 0:oe[e.figure],a=(l=(s=e.head)!=null?s:o==null?void 0:o.head)!=null?l:t==null?void 0:t.head,n=(i=(h=e.body)!=null?h:o==null?void 0:o.body)!=null?i:t==null?void 0:t.body;if(a===void 0||n===void 0)throw new Error("visi: createVisi needs a figure, or a head and a body");if(!(a in ie))throw new Error(`visi: no head named "${a}"`);if(!(n in Te))throw new Error(`visi: no body named "${n}"`);if(!Be(a,n))throw new Error(`visi: ${ln(a,n)}`);return{head:a,body:n}}var ln=(e,t)=>`the ${e} head cannot sit on the ${t} body: its neck is too wide to end inside that head`,je=(e,t)=>typeof t=="string"&&Object.prototype.hasOwnProperty.call(e,t),G=e=>typeof e=="string"?`"${e}"`:String(e),Ds=["feeling","hold","activity","spikiness","figure","head","body","restingMood","form"];function nn(e,t){if(e===null||typeof e!="object"||Array.isArray(e))throw new Error(`visi: ${t} must be an object`);let o=d=>new Error(`visi: in ${t}, ${d}`),a=e;for(let d of Object.keys(a))if(!Ds.includes(d))throw o(`there is no part named "${d}"`);let n=(d,y)=>{if(typeof y=="string"){if(!je(te,y))throw o(`no feeling named "${y}"`);return}let g=y;if(!(g!==null&&typeof g=="object"&&[g.pleasure,g.arousal,g.dominance].every(m=>typeof m=="number"&&Number.isFinite(m))))throw o(`${d} must be a feeling's name or a point in pleasure, arousal and dominance`);if(g.until!==void 0&&g.until!==null&&!(typeof g.until=="number"&&Number.isFinite(g.until)))throw o(`${d}.until is ${G(g.until)}. It must be a time in milliseconds or null`)};a.feeling!==void 0&&a.feeling!==null&&n("feeling",a.feeling),a.restingMood!==void 0&&n("restingMood",a.restingMood);let{hold:s,activity:l,spikiness:h,form:i,figure:c,head:r,body:u}=a;if(s!==void 0){if(!(typeof s=="number"&&Number.isFinite(s)&&s>=0))throw o(`hold is ${G(s)}. It must be a number of seconds, 0 or more`);if(a.feeling===void 0||a.feeling===null)throw o("hold needs a feeling to hold")}if(l!==void 0&&!Ue.includes(l))throw o(`no activity named ${G(l)}`);if(h!==void 0&&!(typeof h=="number"&&Number.isFinite(h)))throw o(`spikiness is ${G(h)}. It must be a number`);if(i!==void 0&&i!=="figure"&&i!=="ball")throw o(`no form named ${G(i)}`);if(c!==void 0&&!je(oe,c))throw o(`no figure named ${G(c)}`);if(r!==void 0&&!je(ie,r))throw o(`no head named ${G(r)}`);if(u!==void 0&&!je(Te,u))throw o(`no body named ${G(u)}`);let w=c===void 0?void 0:oe[c],p={head:r!=null?r:w==null?void 0:w.head,body:u!=null?u:w==null?void 0:w.body};if(p.head!==void 0&&p.body!==void 0&&!Be(p.head,p.body))throw o(ln(p.head,p.body))}function Ns(e){return Xe(e!=null?e:"neutral")}function hn(e){var y,g,v;let t=ao(e!=null?e:{}),o=(y=e.ballWhileWorking)!=null?y:!0,a=$a(e.colours),n={};if(e.presets!==void 0){if(e.presets===null||typeof e.presets!="object"||Array.isArray(e.presets))throw new Error("visi: presets must be an object of presets by name");for(let[m,f]of Object.entries(e.presets))nn(f,`preset "${m}"`),n[m]={...f}}let s={head:t.head,body:t.body,restingMood:Ns(e==null?void 0:e.restingMood),feeling:null,activity:"idle",form:"figure",spikiness:bt((g=e.spikiness)!=null?g:ta)},l=new Set,h=null,i={voice:null,over:Y.over,settleAt:null,turn:0,asked:new Set},c=(m,f=Y.over,M=!1)=>{m.activity!==void 0&&m.activity!==s.activity&&(i.voice=null,i.turn++),(m.feeling!==void 0||m.restingMood!==void 0&&s.feeling===null)&&(i.over=f,i.settleAt=M&&m.feeling?Date.now()+f*1e3:null),s={...s,...m};for(let b of l)b()},r=null,u=m=>(r&&clearTimeout(r),r=null,o?m==="working"?(s.form!=="ball"&&(r=setTimeout(()=>{r=null,c({form:"ball"})},ua*1e3)),{activity:m}):{activity:m,form:s.activity==="working"?"figure":s.form}:{activity:m}),w=m=>{m!==s.activity&&c(u(m))},p=(m,f)=>(h&&clearTimeout(h),h=null,m===null?{feeling:null}:(f!==null&&(h=setTimeout(()=>{h=null,c({feeling:null})},Math.max(0,f-Date.now()))),{feeling:{...Xe(m),until:f}})),d={get state(){return s},subscribe(m){return l.add(m),()=>{l.delete(m)}},feel(m,f){let{hold:M,over:b,settleMotion:S}=f!=null?f:{};if(b!==void 0&&!(typeof b=="number"&&Number.isFinite(b)))throw new Error(`visi: in feel(), over is ${G(b)}. It must be a number of seconds`);if(S!==void 0&&typeof S!="boolean")throw new Error("visi: in feel(), settleMotion must be true or false");let T=b===void 0?Y.over:Math.min(Y.most,Math.max(Y.least,b));c(p(m,M===void 0?null:Date.now()+M*1e3),T,S)},setRestingMood(m){c({restingMood:Xe(m)})},idle:()=>w("idle"),listen:()=>w("listening"),think:()=>w("thinking"),speak:()=>w("speaking"),work:()=>w("working"),accent(m,f){if(m!==void 0&&!se.includes(m))throw new Error(`visi: no accent named ${G(m)}. The accents are ${se.join(", ")}`);let M=k=>new Error(`visi: in accent(), ${k}`);if(f!==void 0&&(f===null||typeof f!="object"||Array.isArray(f)))throw M("the settings must be an object with any of size, speed, side and lead");let b=f!=null?f:{};for(let k of Object.keys(b))if(!Os.includes(k))throw M(`there is no setting named "${k}". The settings are size, speed, side and lead`);let{size:S,speed:T,side:z,lead:N}=b;if(S!==void 0&&!(typeof S=="number"&&Number.isFinite(S)&&S>=0))throw M(`size is ${G(S)}. It must be a number, 0 or more`);if(T!==void 0&&!(typeof T=="number"&&Number.isFinite(T)&&T>0))throw M(`speed is ${G(T)}. It must be a number above 0`);if(z!==void 0&&z!=="left"&&z!=="right")throw M(`side is ${G(z)}. It must be "left" or "right"`);if(N!==void 0&&!(typeof N=="number"&&Number.isFinite(N)&&N>=0))throw M(`lead is ${G(N)}. It must be a number of seconds, 0 or more`);if(s.form!=="figure"||!ht(s.activity,m))return;let F={which:m!=null?m:"any",options:{}};S!==void 0&&(F.options.size=Math.min(Bs,S)),T!==void 0&&(F.options.speed=T),z!==void 0&&(F.options.side=z==="left"?-1:1),N!==void 0&&(F.lead=Math.min(Is,N));for(let k of i.asked)k(F)},voice(m){if(m!==null&&!(typeof m=="number"&&Number.isFinite(m)))throw new Error(`visi: voice() was given ${G(m)}. It takes a number from 0 to 1, or null`);i.voice=m===null?null:bt(m)},form(m){r&&clearTimeout(r),r=null,c({form:m})},character(m){let{head:f,body:M}=ao(m,s);c({head:f,body:M})},setSpikiness(m){c({spikiness:bt(m)})},load(m){var b;let f;if(typeof m=="string"){if(!je(n,m))throw new Error(`visi: no preset named "${m}"`);f=n[m]}else nn(m,"load()"),f=m;let M=ao(f,s);if(f.restingMood!==void 0&&(M.restingMood=Xe(f.restingMood)),f.spikiness!==void 0&&(M.spikiness=bt(f.spikiness)),f.feeling!==void 0){let S=f.feeling!==null&&typeof f.feeling=="object"&&"until"in f.feeling&&(b=f.feeling.until)!=null?b:null,T=f.hold!==void 0?Date.now()+f.hold*1e3:S;Object.assign(M,p(T!==null&&T<=Date.now()&&f.hold===void 0?null:f.feeling,T))}f.form!==void 0?(r&&clearTimeout(r),r=null,M.form=f.form,f.activity!==void 0&&(M.activity=f.activity)):f.activity!==void 0&&f.activity!==s.activity&&Object.assign(M,u(f.activity)),c(M)}};return sn.set(d,{followPointer:(v=e.followPointer)!=null?v:!0,feelings:a,live:i}),d}var Hs=1/120,xt=-1.25,Cs=-1.05,no=.02,cn=8,Ws=.1,Ee=(e,t=0)=>{let o=.35*Math.sin(e*1.7),a=Math.sqrt(1-o*o),n={x:Math.cos(e)*a,y:Math.sin(e)*a,z:o},s=Math.abs(t),l=n.x*(1-s)+.18*Math.sin(e)*s,h=n.y*(1-s)+Math.sign(t)*s,i=n.z*(1-s)+.1*s,c=Math.hypot(l,h,i)||1;return{x:l/c,y:h/c,z:i/c}};function dn(){return{amount:0,speed:0,spin:0,spinSpeed:0,spun:!1,turned:0,wobble:0,wobbleSpeed:0,waves:[{...Ee(.4),front:xt},{...Ee(.4),front:99}],heading:.4,lead:xt}}function qs(e,t,o,a,n,s){let l=2*Math.PI*a,h=t+(l*l*(o-e)-2*n*l*t)*s;return[e+h*s,h]}var $s=(e,t,o)=>{let a=Math.min(Math.max((o-e)/(t-e),0),1);return a*a*(3-2*a)},so=(e,t)=>e*(.11+1.2*t);function un(e,t,o,a){let n=so(o,a)+no;return e.front<=-1-n||e.front>=1+1.1*t+n}function fn(e,t,o,a){return un(e.waves[1],t,o,a)?1:un(e.waves[0],t,o,a)?0:-1}function pn(e,t,o,a,n,s,l=1,h=E.spikeGap){var r;for(let u of e.waves)u.front+=s*t*((r=u.fast)!=null?r:1);e.lead+=s*t;let i=Math.max(E.waveGap,.55*o+.02)+(1-n)*1.8,c=()=>(e.heading+=2.4,e.lead=xt,e.amount>=1&&(e.wobbleSpeed-=E.waveKnock),{...Ee(e.heading,a),front:xt});if(e.waves[0].fast===void 0&&e.waves[1].fast===void 0)e.waves[0].front>=i&&(e.waves=[c(),e.waves[0]]);else if(e.lead>=i){let u=fn(e,o,l,h);u>=0&&(e.waves=[c(),e.waves[1-u]])}}function mn(e,t,o,a,n,s){var c;let l=fn(e,o,a,n);if(l>=0){if(t.wait>0)return!1;let r=t.across!==0?Ee(t.across>0?0:Math.PI):Ee(e.heading,t.up);return e.waves=[{...r,front:Math.min(Cs,-1-so(a,n)-no),fast:t.fast},e.waves[1-l]],!0}if(!t.begun)return!1;let h=e.waves[0].front>=e.waves[1].front?e.waves[0]:e.waves[1],i=1+1.1*o+so(a,n)+no-h.front;return i>cn*(t.wait+Ws)||(h.front+=Math.min(t.wait>0?i*Math.min(1,s/t.wait):i,cn*s),h.fast=(c=h.fast)!=null?c:1),!1}function wn(e,t,o,a,n,s,l,h,i,c,r,u=.5,w=1,p=E.spikeGap){let d=t?1:0;if(o!==null)e.amount=o,e.spin=o,e.wobble=0;else if(a)e.amount=d,e.spin=0,e.wobble=0,e.spun=t;else{!t&&e.spun&&(e.spun=!1,e.spin=Math.min(1,Math.max(0,u)),e.spinSpeed=0);let y=Math.max(1,Math.ceil(r/Hs));for(let g=0;g<y;g++){let v=Math.max(-E.pace,Math.min(E.pace,(d-e.amount)*E.landing));e.speed+=(v-e.speed)*Math.min(1,r/y*E.ease),e.amount+=e.speed*(r/y);let m=Math.max(-E.spinPace,Math.min(E.spinPace,((e.spun?0:d)-e.spin)*E.spinLanding));e.spinSpeed+=(m-e.spinSpeed)*Math.min(1,r/y*E.ease),e.spin+=e.spinSpeed*(r/y),!t&&e.spin<0&&(e.spin=0,e.spinSpeed=0),[e.wobble,e.wobbleSpeed]=qs(e.wobble,e.wobbleSpeed,E.wobblePush*e.speed-E.stirPush*Math.min(s,4),E.wobbleHz,E.wobbleDamping,r/y)}Math.abs(e.amount-d)<.0015&&Math.abs(e.speed)<.01&&(e.amount=d,e.speed=0),t&&!e.spun&&e.spin>.9985&&(e.spun=!0,e.spin=0,e.spinSpeed=0)}e.amount=Math.min(Math.max(e.amount,0),1),e.turned=e.spin*$s(.45,.9,e.amount),a?(e.waves=[{...Ee(.4),front:.15},{...Ee(.4),front:99}],e.lead=.15):pn(e,l*(1+.6*n),h,i,c,r,w,p)}function yn(e,t,o,a,n){let s=n*t.flowPace*o*(1+_a(a));e.x+=s*t.flowX,e.y+=s*t.flowY,e.swirl+=s*(.4+t.swirl)}function gn(e,t,o){return o.x=e.x+t.flowX,o.y=e.y+t.flowY,o.swirl=e.swirl+t.swirl,o}function ro(e,t){return e.front+t.slideX*e.x+t.slideY*e.y}var io={pace:4,slowest:.2,late:.12};function bn(e,t,o){return{length:e.furLength*t/.6,rag:e.furRag,gap:E.spikeGap*o*e.furFine}}function xn(e,t,o,a,n){let s=Aa(e);if(!s)return;let l=io.pace*Math.sqrt(s.speed)/Math.max(o.furPace,io.slowest);(mn(t,{...s,fast:l},a.length,a.rag,a.gap,n)||s.wait<-io.late)&&Ta(e)}function lo(e,t,o){let a=Math.max(0,Math.min(1,(o-e)/(t-e)));return a*a*(3-2*a)}function vn(e,t,{amount:o,radius:a,feel:n,spikiness:s}){let l=Math.max(t.wide,t.half),h=lo(.48,.9,o),i=l/.73,c=i+(a/.66-i)*h,r=n.sproutTall*Math.sqrt(t.wide*t.half)/nt,u=t.half*n.headTall+2*r+(.2+.12*n.sproutUp)*l,w=lo(.2,.8,n.sprout)*Math.min(1,s/ot)*(1-lo(0,.3,o)),p=Math.max(0,u-i)*w;return{unit:Math.min(e.width,e.height)/(2*(c+.6*p)),lift:-.4*p}}var Ie=Me.length,Oe=ke.length,Mn=`
uniform vec3 uRamp[${Ie}];
uniform float uSlide;    // how far the head's bands are pushed by the flow, as a share of the ramp
uniform vec3 uFlowed;    // how far the colours have travelled across, up, and round
uniform vec3 uFlow;      // which way they travel, as a direction, and how hard they swirl
uniform vec4 uPatch[${Oe}];      // x, y, radius, unused
uniform vec3 uPatchColor[${Oe}];

// A point along the head's ramp, 0 at the crown and 1 at the chin.
vec3 rampAt(float along) {
  float t = clamp(along, 0.0, 1.0) * float(${Ie-1});
  vec3 color = uRamp[0];
  for (int i = 1; i < ${Ie}; i++) {
    color = mix(color, uRamp[i], clamp(t - float(i) + 1.0, 0.0, 1.0));
  }
  return color;
}

// Where on the ramp a point of the head sits. local.y runs from -1 at the chin
// to 1 at the crown. rim is 0 facing the viewer and 1 at the outline.
float rampPlace(vec3 local, float rim) {
  // The outline reads a little further up the ramp, so the bands curve with the head.
  // The colours never sit still. They are twisted round the middle of the head
  // by the feeling's swirl, and ripples of colour travel the way it flows.
  float twist = uFlow.z * 0.9 * sin(uFlowed.z * 1.7 - 2.4 * length(local.xy));
  float c = cos(twist), s = sin(twist);
  vec2 at = vec2(c * local.x - s * local.y, s * local.x + c * local.y);
  float slide = uSlide * (uFlow.x * sin(3.2 * at.x - 3.0 * uFlowed.x + 1.3 * at.y)
    + uFlow.y * sin(3.2 * at.y - 3.0 * uFlowed.y + 1.1 * at.x)
    + 0.35 * sin(uFlowed.z * 1.3 + 2.0 * at.x));
  return (1.0 - at.y) * 0.5 - 0.1 * rim * rim + slide;
}

vec3 headColour(vec3 local, float rim) {
  vec3 color = rampAt(rampPlace(local, rim));
  // The chin's colour runs up the jaw line.
  float jaw = 0.8 * rim * rim * rim * smoothstep(0.1, -0.8, local.y);
  return mix(color, uRamp[${Ie-1}], jaw);
}

// p is in figure units, with the head's centre at the origin.
vec3 bodyColour(vec2 p) {
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < ${Oe}; i++) {
    vec2 d = p - uPatch[i].xy;
    float w = exp(-dot(d, d) / (uPatch[i].z * uPatch[i].z));
    sum += uPatchColor[i] * w;
    total += w;
  }
  return sum / max(total, 1e-5);
}
`;var kn=e=>e.toFixed(5),Sn=72,An=`
uniform float uBall;     // 0 the figure, 1 the ball
uniform float uSpin;     // how far the forming ball has turned, in radians
uniform float uBallR;    // the ball's radius, in units
uniform float uWobble;   // the ball's jiggle. Above 0 it stands taller, below 0 it sits wider
uniform vec4 uWaveA;     // the way a wave runs across the ball, and where its front is along that way
uniform vec4 uWaveB;     // the wave before it, still leaving
uniform float uRag;      // how ragged a wave's front is. 1 is the plain ball's
uniform vec3 uSpike;     // angle between spikes in radians, the tallest spike in units, the wave's length in radii

const vec2 BALL_AT = vec2(${kn(E.centre.x)}, ${kn(E.centre.y)});
const float SPIKE_FILL = 0.92;   // how much of its place in the lattice a spike's foot fills

float hash2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// Set once a pixel in main(): how far the head has become the ball, the ball's
// turn, how far the spikes have come out, and where the eyes are on the ball.
float gShape;
mat3 gSpin;
float gGrow;
vec2 gEyeLeft;
vec2 gEyeRight;
float gEyeClear;

// A turn about an axis leaning a little off upright, so the ball's colours wobble as it spins.
mat3 spinMatrix(float angle) {
  const vec3 a = vec3(0.2873, 0.9578, 0.0);
  float c = cos(angle), s = sin(angle), k = 1.0 - c;
  return mat3(
    c + a.x * a.x * k, a.y * a.x * k + a.z * s, a.z * a.x * k - a.y * s,
    a.x * a.y * k - a.z * s, c + a.y * a.y * k, a.z * a.y * k + a.x * s,
    a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, c + a.z * a.z * k);
}

float smax(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(b, a, h) + k * h * (1.0 - h);
}

float smin(float a, float b, float k) {
  return -smax(-a, -b, k);
}

// How unsettled the ball is. Most while it is half formed, none at either end.
float doughy() {
  return 4.0 * uBall * (1.0 - uBall);
}

// Multiplying a point by this brings the jiggling ball back to a round one.
// Taller means narrower, so it keeps its volume.
vec3 ballStretch() {
  float tall = exp(0.3 * uWobble);
  return vec3(sqrt(tall), 1.0 / tall, sqrt(tall));
}

// The most the surface swells in or out.
float swellMost() {
  return uBallR * (0.035 + 0.13 * doughy());
}

// How far the liquid's surface swells beyond the radius, in a direction. Slow
// rolling lobes. Large while the ball forms, and never quite gone.
float ballSwell(vec3 dir) {
  float roll = sin(dot(dir, vec3(2.1, 1.3, -1.7)) + 1.5 * uClock + 6.0 * uBall)
    + 0.7 * sin(dot(dir, vec3(-1.6, 2.4, 1.1)) * 1.6 - 2.2 * uClock + 2.0);
  return swellMost() * roll / 1.7;
}

// The ball without its spikes, about its own middle.
float ballDistance(vec3 q) {
  vec3 stretch = ballStretch();
  vec3 s = q * stretch;
  float r = length(s);
  return (r - uBallR - ballSwell(s / max(r, 1e-4))) / max(stretch.x, stretch.y);
}

// The middle of the spike nearest a direction, and a number of its own from 0
// to 1. The spikes sit in rows round the ball, each row shifted half a step
// from the one below.
vec4 spikeNear(vec3 dir) {
  float gap = uSpike.x;
  float row = floor(asin(clamp(dir.y, -1.0, 1.0)) / gap + 0.5);
  float lat = clamp(row * gap, -1.5708, 1.5708);
  float count = max(floor(6.2832 * cos(lat) / gap + 0.5), 1.0);
  float pace = 6.2832 / count;
  float shift = mod(row, 2.0) * 0.5 * pace;
  float col = floor((atan(dir.z, dir.x) - shift) / pace + 0.5);
  float lon = col * pace + shift;
  return vec4(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon), hash2(vec2(row + 61.0, mod(col, count) + 17.0)));
}

// How far one wave has lifted a spike, 0 to 1. The front is not a straight
// line: it bends, and each spike answers a little early or late. Behind the
// front the spikes stay up for the wave's length, then drop.
float waveLift(vec3 middle, float own, vec4 wave) {
  float bend = 0.07 * sin(dot(middle, vec3(3.1, -2.3, 1.7)) * 2.0 + 1.3 * wave.w)
    + 0.04 * sin(dot(middle, vec3(-2.2, 4.1, 3.3)) * 2.6);
  float behind = wave.w - dot(middle, wave.xyz) + uRag * (bend + (own - 0.5) * 2.4 * uSpike.x);
  float len = uSpike.z * mix(0.7, 1.1, fract(own * 7.31));
  float up = smoothstep(0.0, 1.5 * uSpike.x + 0.02, behind);
  float down = 1.0 - smoothstep(0.5 * len, len, behind);
  // Tallest just behind the front.
  return up * down * (0.75 + 0.25 * exp(-behind / (0.3 * len + 0.02)));
}

// How far the waves have lifted a spike on the figure, 0 to 1, with the same floor as the ball's.
float furLift(vec3 middle, float own) {
  return 0.06 + 0.94 * max(waveLift(middle, own, uWaveA), waveLift(middle, own, uWaveB));
}

// How tall a spike stands, as a share of the tallest.
float spikeLift(vec4 near) {
  float lift = max(waveLift(near.xyz, near.w, uWaveA), waveLift(near.xyz, near.w, uWaveB));
  // Never quite flat, so the whole ball keeps its grain.
  lift = 0.06 + 0.94 * lift;
  // None over the eyes.
  if (near.z > 0.0) {
    vec2 at = near.xy * uBallR;
    lift *= smoothstep(1.0, 1.7, min(length(at - gEyeLeft), length(at - gEyeRight)) / gEyeClear);
  }
  return lift;
}

// How far a point is from the nearest spike or from the ball under it. Below 0
// it is inside. across: sideways from the spike's axis. above: height over the
// ball's surface. tall: the spike's height. A spike is a cone, so it ends in a point.
float spikeGap(float across, float above, float tall) {
  if (tall <= 1e-5) return above;
  float wide = 0.5 * SPIKE_FILL * uSpike.x * uBallR;
  float side = (across / wide + above / tall - 1.0) * wide * tall / sqrt(wide * wide + tall * tall);
  return min(above, side);
}

// One look at the ball along a ray, at one distance. Returns how far that
// point is from the surface, spikes included.
float ballGapAt(vec3 s, out vec4 near, out float tall, out float above) {
  float r = length(s);
  vec3 dir = s / max(r, 1e-4);
  above = r - uBallR - ballSwell(dir);
  tall = 0.0;
  near = vec4(0.0);
  float most = uSpike.y * gGrow;
  if (most <= 0.0 || above >= most) return above;
  near = spikeNear(dir);
  float across = length(dir - near.xyz) * uBallR;
  if (across >= 0.5 * SPIKE_FILL * uSpike.x * uBallR) return above;
  tall = most * spikeLift(near);
  return spikeGap(across, above, tall);
}

// Finds where a ray meets the ball, spikes and all. The spikes are too fine
// and too steep to be found by stepping on a distance, so the ray is walked
// through the layer they stand in, three looks to a spike, and the crossing is
// then narrowed down. o and d are the ray in the ball's own frame.
// Returns x: how solid the pixel is, 0 to 1. y: how high up a spike the point
// is, as a share of the tallest. z: how far the spike it struck has risen, 0
// to 1. foot is the point on the ball's surface under it.
vec3 ballWalk(vec3 o, vec3 d, float edge, out vec3 foot) {
  foot = vec3(0.0);
  vec3 stretch = ballStretch();
  vec3 so = o * stretch;
  vec3 sd = d * stretch;
  float aa = dot(sd, sd), bb = dot(so, sd), cc = dot(so, so);
  float most = uSpike.y * gGrow;
  float outer = uBallR + swellMost() + most + edge;
  float found = bb * bb - aa * (cc - outer * outer);
  if (found <= 0.0) return vec3(0.0);
  float from = (-bb - sqrt(found)) / aa;
  float to = (-bb + sqrt(found)) / aa;
  // Once inside this, the ray is under the surface whatever the swell.
  float inner = uBallR - swellMost() - 0.002;
  float under = bb * bb - aa * (cc - inner * inner);
  if (under > 0.0) to = (-bb - sqrt(under)) / aa;

  // How far the ray passes from the middle sets how fast it crosses spikes.
  float miss = sqrt(max(cc - bb * bb / aa, 0.0));
  float pace = min(uSpike.x / 3.0 * uBallR * uBallR / (max(miss, 1e-4) * sqrt(aa)), (to - from) / 5.0);
  pace = max(pace, (to - from) / ${Sn}.0);

  vec4 near;
  float tall;
  float above;
  float t = from;
  float before = from;
  float nearest = 1.0;
  float nearestAt = from;
  bool hit = false;
  float risen = 0.0;
  for (int i = 0; i <= ${Sn}; i++) {
    t = min(from + pace * float(i), to);
    float gap = ballGapAt(so + sd * t, near, tall, above);
    if (gap < 0.0) { hit = true; break; }
    if (gap < nearest) { nearest = gap; nearestAt = t; }
    before = t;
    if (t >= to) break;
  }
  if (hit) {
    // Narrowed down against the spike that was struck.
    vec4 struck = near;
    float struckTall = tall;
    float outside = before;
    risen = struckTall / max(most, 1e-5);
    for (int i = 0; i < 6; i++) {
      float mid = 0.5 * (outside + t);
      vec3 s = so + sd * mid;
      float r = length(s);
      vec3 dir = s / max(r, 1e-4);
      float over = r - uBallR - ballSwell(dir);
      float gap = spikeGap(length(dir - struck.xyz) * uBallR, over, struckTall);
      if (gap < 0.0) t = mid; else outside = mid;
    }
  } else {
    // A ray that skims the ball between two looks is measured where it passes closest.
    float middle = -bb / aa;
    if (middle > from && middle < to) {
      float gap = ballGapAt(so + sd * middle, near, tall, above);
      if (gap < nearest) { nearest = gap; nearestAt = middle; }
    }
    t = nearestAt;
  }
  vec3 s = so + sd * t;
  float r = length(s);
  vec3 dir = s / max(r, 1e-4);
  float ground = uBallR + ballSwell(dir);
  foot = dir * ground / stretch;
  float high = clamp((r - ground) / max(uSpike.y, 1e-4), 0.0, 1.0);
  return vec3(hit ? 1.0 : 1.0 - smoothstep(0.0, edge, nearest), high, risen);
}
`;var he=13,De={place:{hz:1.25,damping:.42},aim:{hz:3.4,damping:.35},length:{hz:3.8,damping:.32}},Ys=9,Gs=.13,Us=3,Xs=.01,js=.2,Ks=.8;function En(){return{blobs:Array.from({length:he},()=>({place:0,placeSpeed:0,aim:0,aimSpeed:0,length:0,lengthSpeed:0,root:0,tip:0}))}}var zn=e=>e-Math.floor(e),ho=(e,t)=>zn(Math.sin(e*127.1+t*311.7)*43758.5453),Ln=(e,t,o)=>{let a=Math.min(1,Math.max(0,(o-e)/(t-e)));return a*a*(3-2*a)},vt=(e,t,o)=>e+(t-e)*o,Tn=e=>e-2*Math.PI*Math.round(e/(2*Math.PI));function Rn(e,t,o){let a=e.pivot+(e.half-e.pivot)*o,n=e.pivot-(e.half+e.pivot)*o,s=gt*e.half;return{top:a,x:Qt*e.wide*t,y:.5*(a-n)-s,middle:.5*(a+n),inset:s}}var Pn=e=>Math.sqrt(e.wide*e.half)/nt;function Mt(e,t,o){let a=eo(e,o);return{x:Math.sin(o)*t.x*a,y:t.middle+Math.cos(o)*t.y*a}}function Vs(e,t,o){let a=Math.sign(o),n=Math.asin(Math.max(-.99,Math.min(.99,o/t.x)));if(eo(e,n)>=1)return n;let s=0,l=Math.PI/2;for(let h=0;h<20;h++){let i=.5*(s+l);Mt(e,t,i).x<Math.abs(o)?s=i:l=i}return a*.5*(s+l)}function Js(e,t,o,a,n,s){let l=Math.max(1,Math.round(e.sproutCount)),h=Rn(o,a,n),i=Pn(o),c=o.wide*a,u=2*Math.min(e.sproutSpread*c,.97*Mt(o,h,Math.PI/2).x*l/Math.max(l-1,1))/l,w=t*e.sproutBeat,p=[];for(let d=0;d<l;d++){let y=d-.5*(l-1),g=y*u,v=Vs(o,h,g),m=Mt(o,h,v).y,f=o.pivot+(on(o,Math.abs(g)/a)-o.pivot)*n,M=.5+.5*Math.sin(w*.6-Math.abs(y)*.9),b=.5*M*M*M+.3*Math.sin(w*1.3+y*2.4)+.2*Math.sin(w*2.9+y*5.1),S=e.sproutTall*i*(1+b),T=f+Math.min(Math.max(h.top+S-f,0),Us*S)*s,z=Math.max(T-m,0),N=Math.min(e.sproutFat*i,.48*u)*Math.min(z/Math.max(T-f,.004),4);p.push({place:v,aim:-v+.1*Math.sin(w*.5+y*1.7),length:z,root:N,tip:0})}return p}function Zs(e,t,o,a){let n=Math.max(1,Math.min(he,Math.round(e.sproutCount))),s=t*e.sproutBeat,l=Pn(o),h=Math.pow(a,.75),i=[];for(let c=0;c<n;c++){let r=c-.5*(n-1),u=s*.33+r*.37+.6*Math.sin(s*.11+r),w=vt(ho(Math.floor(u),r+9),ho(Math.floor(u)+1,r+9),Ln(0,.18,zn(u))),p=vt(Math.sin(s+r*2.1),2*w-1,e.sproutJolt),d=vt(.12*Math.sin(s*.5+r*1.9),.5*(ho(Math.floor(u+.4),r+31)-.5),e.sproutJolt),y=e.sproutAt+r*e.sproutSpread,g=e.sproutAt+r*e.sproutSpread*1.25+d,v=Math.atan2(Math.sin(g)+.9*e.sproutDroop,Math.cos(g)-.7*e.sproutDroop),m=e.sproutTall*l*a*(.85+.25*Math.sin(r*4.1+1))*(1+vt(.1,.55,e.sproutJolt)*p)+gt*o.half;i.push({place:Tn(y),aim:Tn(v-y),length:m,root:e.sproutFat*l*h,tip:e.sproutBud*l*h})}return i}function Qs(e,t,o,a,n,s){let l=(e.sproutUp>=.5?Js(e,t,o,a,n,s):Zs(e,t,o,s)).sort((c,r)=>c.place-r.place),h=[],i=l.filter(c=>Math.abs(c.place)>Math.PI-.05);for(let c of i)h.push({...c,place:-Math.PI});for(let c of l)i.includes(c)||h.push(c);for(let c of i)h.push({...c,place:Math.PI});return Array.from({length:he},(c,r)=>h[Math.min(h.length-1,Math.floor((r+.5)/he*h.length))])}function co(e,t,o,a,n,s){let l=2*Math.PI*a,h=t+(l*l*(o-e)-2*n*l*t)*s;return[e+h*s,h]}function Fn(e,t,o,a,n,s,l,h,i){let c=Ln(js,Ks,t.sprout)*Math.min(1,Math.max(0,l)),r=c>Xs,u=r?Qs(t,o,a,n,s,c):null,w=h?1:Math.max(1,Math.ceil(i*120)),p=i/w;e.blobs.forEach((d,y)=>{let g=u?u[y]:{place:d.place,aim:d.aim,length:0,root:d.root,tip:d.tip};if((h||d.length<.004&&d.lengthSpeed<=0&&r)&&(d.place=g.place,d.aim=g.aim,d.root=g.root,d.tip=g.tip,d.placeSpeed=d.aimSpeed=0,h)){d.length=g.length,d.lengthSpeed=0;return}let v=1+.22*Math.sin(y*2.4+1);for(let f=0;f<w;f++)[d.place,d.placeSpeed]=co(d.place,d.placeSpeed,g.place,De.place.hz*v,De.place.damping,p),[d.aim,d.aimSpeed]=co(d.aim,d.aimSpeed,g.aim,De.aim.hz*v,De.aim.damping,p),[d.length,d.lengthSpeed]=co(d.length,d.lengthSpeed,g.length,De.length.hz*v,De.length.damping,p),d.length<0&&(d.length=0,d.lengthSpeed=0);let m=Math.exp(-i*Ys);d.root=g.root+(d.root-g.root)*m,d.tip=g.tip+(d.tip-g.tip)*m})}function _n(e,t,o,a,n,s,l,h){let i=Rn(t,a,n),c=Math.cos(o[0]),r=-Math.sin(o[0]),u=Math.cos(o[1]),w=-Math.sin(o[1]),p=Math.cos(o[2]),d=Math.sin(o[2]),y=p*c,g=-p*r*w-d*u,v=d*c,m=-d*r*w+p*u,f=(S,T,z)=>{l[z]=S*y+(T-t.pivot)*v,l[z+1]=S*g+(T-t.pivot)*m+t.pivot},M=0,b=0;return e.blobs.forEach((S,T)=>{let z=S.length*s,{x:N,y:F}=Mt(t,i,S.place),k=S.place+S.aim-Math.max(-1.1,Math.min(1.1,Gs*S.placeSpeed));f(N,F,T*4),f(N+Math.sin(k)*z,F+Math.cos(k)*z,T*4+2);let H=Math.min(1,Math.abs(S.placeSpeed)/4),J=Math.min(1,z/i.inset);h[T*2]=S.root*J,h[T*2+1]=(S.tip+.012*H*Math.min(1,Math.max(0,z-i.inset)/.03))*J,M=Math.max(M,H),b=Math.max(b,z)}),b>.002?M:-1}var Ne=e=>e.toFixed(5),Bn=`
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`,In=`
precision highp float;
const int BLOBS = ${he};

uniform vec2 uRes;
uniform sampler2D uOutline;  // row 0: the head's half-widths squared, chin to crown. Row 1: the same head with its fullest jaw. Row 2: body half-widths, base to top
uniform vec2 uRange;     // what a stored 1 stands for: in the head's rows, in the body's row
uniform vec4 uHead;      // the head: widest half-width, half height, height of the point it turns about, depth as a share of width
uniform float uDrift;    // how far the head's slices drift back from jaw to crown, in units
uniform vec4 uEye;       // the right eye: its centre on the head, its half-width and half height. The left eye mirrors it
uniform float uPill;     // 0 oval eyes, 1 pills with round ends
uniform vec4 uBody;      // the body: heights of the top and base of its widths, half-width of the neck, widest half-width
uniform vec2 uBallEye;   // the eyes on the ball: how much smaller they are, and their height before that shrinking
uniform vec2 uShow;      // how strongly the fine spikes pale what they stand on: on the figure, on the ball
uniform float uUnit;     // pixels in one figure unit
uniform float uLift;     // head centre above the window centre, in units
uniform float uFace;     // 0 for the bust, 1 for the face alone
uniform vec3 uTurn;      // yaw, pitch, roll in radians
uniform vec2 uOpen;      // left and right eye, 0 dash to 1 open
uniform float uEyeSize;  // eye size as a share of the head's own
uniform vec4 uEyeForm;   // width and height as shares of the head's own eye, radians the outer corner is raised by, how much larger the right eye is
uniform vec4 uLids;      // upper lid: height and its rise towards the outer corner. Lower lid: depth and rise
uniform float uSag;      // how far the shoulders drop, in units
uniform float uFur;      // how tall the fine spikes on the head and body stand, in units
uniform vec4 uBlob[BLOBS];    // what grows out of the head: each one's root and tip, in units from the head's place on screen
uniform vec2 uBlobFat[BLOBS]; // each one's half-width at its root and at its tip
uniform vec2 uBlobs;          // 1 while any of them is out, and how softly neighbours run together, in units
uniform float uGlow;
uniform float uSoft;
uniform float uBreath;   // -1 to 1
uniform vec2 uGaze;      // how far the eyes have slid across the face, in units
uniform float uSway;     // sideways shift of the shoulders, in units
uniform float uZoom;     // 1 at rest, larger when it leans in
uniform vec2 uWide;      // how much wider than at rest: head, shoulders
uniform float uTall;     // how much taller than at rest the head is
uniform float uChin;     // 0 the head's own jaw, 1 its fullest
uniform vec2 uReach;     // how far the head pushes out towards what it looks at, in units

// Set once a pixel in main(): how full the jaw is. It is uChin at rest and fullest as the head becomes the ball.
float gChin;

uniform float uClock;    // seconds

${Mn}
${An}

mat3 turnMatrix(vec3 turn) {
  float cy = cos(turn.x), sy = -sin(turn.x);
  float cp = cos(turn.y), sp = -sin(turn.y);
  float cr = cos(turn.z), sr = sin(turn.z);
  mat3 yaw = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);
  mat3 pitch = mat3(1.0, 0.0, 0.0, 0.0, cp, -sp, 0.0, sp, cp);
  mat3 roll = mat3(cr, sr, 0.0, -sr, cr, 0.0, 0.0, 0.0, 1.0);
  return roll * yaw * pitch;
}

// A 16-bit value read from two channels of one row, as a share of that row's
// range. Reading between samples still gives the right value, because the
// decoding is a plain weighted sum. v picks the row.
float tableAt(float along, float v) {
  float u = mix(0.5, ${511}.5, clamp(along, 0.0, 1.0)) / ${512}.0;
  vec4 texel = texture2D(uOutline, vec2(u, v));
  return (texel.r * 65280.0 + texel.g * 255.0) / 65535.0;
}

// The head's rows hold widths squared. Near the crown and the chin the width
// goes as a square root, so its square runs straight between samples and the
// ends come out round instead of pointed. Rows 0 and 1 are the head's own jaw
// and its fullest. A feeling fills the jaw out by reading between the two
// rows, which blends them.
float headWidth(float y) {
  return sqrt(tableAt((y + uHead.y) / (2.0 * uHead.y), (0.5 + gChin) / 3.0) * uRange.x);
}

// The shoulders widen from the neck out, so the neck keeps its own width.
// Above the top of its widths the body carries on at the width of its neck.
float bodyWidth(float y) {
  float own = tableAt((y - uBody.y) / (uBody.x - uBody.y), 5.0 / 6.0) * uRange.y;
  return uBody.z + (own - uBody.z) * uWide.y;
}

// How deep each level slice is for its width, and where its middle sits front
// to back. The slices are a little deeper towards the crown.
vec2 depthAt(float y) {
  float share = y / uHead.y;
  return vec2(
    uHead.w * mix(${Ne(X.deep[0])}, ${Ne(X.deep[1])}, smoothstep(${Ne(X.deepFrom)}, ${Ne(X.deepTo)}, share)),
    uDrift * mix(1.0, -1.0, smoothstep(${Ne(X.driftFrom)}, ${Ne(X.driftTo)}, share)));
}

// How fast the width squared changes with height. The width itself turns
// straight down at the crown and the chin, where its slope has no limit. Its
// square stays smooth there, so the distance and the facing are built on it.
float headSquareSlope(float y) {
  float reach = 0.032 * uHead.y;
  float low = max(y - reach, -uHead.y);
  float high = min(y + reach, uHead.y);
  float a = headWidth(low);
  float b = headWidth(high);
  return (b * b - a * a) / (high - low);
}

// A taller head is the resting head stretched up and down from the point it
// turns about, so it stays seated on the neck. This maps a point on the
// stretched head back to the resting one.
vec3 unstretch(vec3 p) {
  return vec3(p.x, uHead.z + (p.y - uHead.z) / uTall, p.z);
}

// The head seen from the front is exactly its outline. Each level slice is an
// oval of the outline's width.
float headDistance(vec3 p) {
  p = unstretch(p);
  float y = clamp(p.y, -uHead.y, uHead.y);
  float w = headWidth(y);
  float lean = headSquareSlope(y);
  vec2 depth = depthAt(y);
  // Widening stretches each slice sideways only. Its depth stays as it was.
  float r = length(vec2(p.x / uWide.x, (p.z - depth.y) / depth.x));
  float d = (r * r - w * w) / max(sqrt(4.0 * r * r + lean * lean), 1e-4) * min(min(depth.x, uWide.x), min(uTall, 1.0));
  float past = abs(p.y) - uHead.y;
  return past > 0.0 ? length(vec2(max(d, 0.0), past)) : d;
}

// Which way the surface faces, worked out from the slice's oval and the slope
// of the width. Differencing headDistance would difference that slope a second
// time and every bump in a drawn outline would show in the shading.
vec3 headNormal(vec3 p) {
  p = unstretch(p);
  float y = clamp(p.y, -uHead.y, uHead.y);
  vec2 depth = depthAt(y);
  vec2 q = vec2(p.x / uWide.x, (p.z - depth.y) / depth.x);
  float reach = 0.054 * uHead.y;
  vec2 above = depthAt(y + reach);
  vec2 below = depthAt(y - reach);
  float drift = ((p.z - above.y) / above.x - (p.z - below.y) / below.x) / (2.0 * reach);
  return normalize(vec3(2.0 * q.x / uWide.x, (2.0 * q.y * drift - headSquareSlope(y)) / uTall, 2.0 * q.y / depth.x));
}

// Set once a pixel in main(): a bulge that travels up through the head as the
// body arrives in it, and the height it has reached.
float gSwell;
float gSwellAt;

// What grows out of the head. Each is a tapered stroke from a root inside the
// head to a tip, drawn flat behind the head and measured once a pixel.
// sprouts.ts moves them. Returns the distance to the nearest in units, and how
// far along it the pixel is from root to tip.
vec2 sproutDistance(vec2 q, vec2 centre, vec2 frame) {
  float d = 1.0;
  float along = 0.0;
  float k = uBlobs.y;
  for (int i = 0; i < BLOBS; i++) {
    vec2 pa = q - uBlob[i].xy;
    vec2 ba = uBlob[i].zw - uBlob[i].xy;
    // When a spring overshoots, ease the tip into the last tenth of the portrait.
    if (uFace > 0.5) {
      vec2 tip = uBlob[i].zw + centre;
      vec2 past = max(abs(tip) + uBlobFat[i].y - 0.9 * frame, vec2(0.0));
      ba -= sign(tip) * past * past / (past + 0.05 * frame);
    }
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-7), 0.0, 1.0);
    float one = length(pa - ba * h) - mix(uBlobFat[i].x, uBlobFat[i].y, h);
    // Neighbours run together like drops.
    float w = clamp(0.5 + 0.5 * (d - one) / k, 0.0, 1.0);
    along = mix(along, h, w);
    d = mix(d, one, w) - k * w * (1.0 - w);
  }
  return vec2(d, along);
}

// The head on its way to becoming the ball. Each is measured in its own frame and the two are blended.
float figureDistance(vec3 local) {
  float d = gShape <= 0.0 ? headDistance(local)
    : gShape >= 1.0 ? ballDistance(gSpin * local)
    : mix(headDistance(local), ballDistance(gSpin * local), gShape);
  if (gSwell <= 0.0) return d;
  float off = (local.y - gSwellAt) / (0.48 * uHead.y);
  return d - gSwell * exp(-off * off);
}

float roundBox(vec2 p, vec2 half_, float radius) {
  vec2 q = abs(p) - half_ + radius;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
}

// The neck and shoulders, from the body's widths. The neck carries on up
// behind the head, so no gap opens under the jaw.
// The neck ends in a round cap centred at the height given, the point the head
// turns about. That point is deep inside the head, further from its surface
// than the cap is wide, so the head covers the neck's end at every turn.
float bodyDistance(vec2 p, float top) {
  float past = p.y - top;
  if (past > 0.0) return length(vec2(p.x, past)) - bodyWidth(top);
  float w = bodyWidth(p.y);
  float slope = (bodyWidth(p.y + 0.004) - bodyWidth(p.y - 0.004)) / 0.008;
  return (abs(p.x) - w) / sqrt(1.0 + slope * slope);
}

// Where a point of the figure is for the waves: the whole figure bent round as
// if it were part of a ball, so one wave runs through the body and the head.
vec3 waveAt(vec2 fig) {
  return normalize(vec3(fig.x * 1.7, (fig.y - uBody.x + 0.05) * 2.3, 0.5));
}

// One eye. Returns the solid core in x and the glow round it in y.
// side is -1 for the left eye and 1 for the right. An open eye is the head's
// own eye, an oval or a pill, turned about its middle and cut flat by
// a lid above and a lid below when the feeling brings them in. A shut one is a
// level dash.
vec2 eye(vec2 at, float side, float open, float aa) {
  // With an uneven pair the right eye grows and the left shrinks a little.
  vec2 own = uEye.zw * uEyeSize * (1.0 + uEyeForm.w * (side > 0.0 ? 1.0 : -0.4));
  // One length for the eye's size whatever its shape.
  float mean = sqrt(own.x * own.y);
  float lean = -side * uEyeForm.z * open;
  float c = cos(lean), s = sin(lean);
  at = mat2(c, s, -s, c) * at;
  vec2 half_ = vec2(mix(max(own.x, 1.2 * mean), own.x * uEyeForm.x, open), mix(0.16 * mean, own.y * uEyeForm.y, open));
  float box = roundBox(at, half_, min(half_.x, half_.y));
  float oval = (length(at / half_) - 1.0) * min(half_.x, half_.y);
  float awake = smoothstep(0.2, 0.8, open);
  float d = mix(box, mix(oval, box, uPill), awake);
  // The lids, measured on the eye's own size. out_ runs from -1 at the inner corner to 1 at the outer.
  float out_ = side * at.x / own.x;
  float rise = own.y / 1.22;
  float upper = at.y - rise * (mix(2.0, uLids.x, awake) + uLids.y * out_);
  float lower = rise * (uLids.w * out_ - mix(2.0, uLids.z, awake)) - at.y;
  float blend = 0.25 * min(own.x, rise);
  d = smax(smax(d, upper, blend), lower, blend);
  return vec2(1.0 - smoothstep(-aa, aa, d), exp(-max(d, 0.0) / (0.6 * mean)));
}

vec4 bodyLayer(vec2 p, vec3 headAt, vec3 pivot, float soft, float needles, float px) {
  if (uFace > 0.5) return vec4(0.0);
  float top = uBody.x;
  float rise = smoothstep(0.0, 0.62, uBall);
  // The flat body. The neck bends from the shoulders to the point the head
  // turns about, which moves as the head pushes out towards what it looks at.
  vec2 bp = p;
  bp.x -= uSway * smoothstep(top - 0.58, top - 0.13, p.y);
  vec2 nape = pivot.xy + headAt.xy;
  float bend = top - 0.19;
  float up = clamp((p.y - bend) / (nape.y - bend), 0.0, 1.0);
  bp.x -= (nape.x - uSway) * up * up * (3.0 - 2.0 * up);
  bp.y -= uBreath * 0.004 * smoothstep(top - 0.03, top - 0.33, p.y);
  // The shoulders drop or hunch, from just inside the neck's width out to the body's widest. The neck stays where it is.
  bp.y += uSag * smoothstep(0.7 * uBody.z, max(0.85 * uBody.w, uBody.z + 0.05), abs(bp.x));
  // The body's top stays below the point the head turns about. A head that sinks further pushes the body down with it, so the neck's cap never takes a shoulder's width.
  bp.y += max(top - nape.y, 0.0);
  float capY = max(nape.y, top);
  float bd = bodyDistance(bp, capY);
  // Where the body's colour is read. It runs upwards as the body does.
  vec2 cp = bp;
  // How far the rim that gathers the body starts from the head: past the bottom of the bust.
  float reach0 = 0.57 - top;
  if (rise > 0.0) {
    // What is left of the body lies inside a rim that closes in on the head
    // from below, so the base lifts first. The rim wobbles as it comes.
    vec2 off = p - headAt.xy;
    float away = length(off);
    float round_ = atan(off.x, -off.y);
    float reach = mix(reach0, 0.0, rise);
    float rim = reach * (1.0 + smoothstep(0.0, 0.2, rise) * (0.07 * sin(3.0 * round_ + 9.0 * uBall) + 0.04 * sin(5.0 * round_ - 14.0 * uBall + 1.0)));
    // The shoulders draw in towards the neck as the body runs up it.
    float slim = mix(1.0, 0.5, smoothstep(0.15, 0.9, rise));
    cp = vec2(bp.x / slim, bp.y - 0.3 * rise);
    bd = bodyDistance(vec2(bp.x / slim, bp.y), capY) * slim;
    // Joined softly, so there is no corner where the rim meets the sides.
    bd = smax(bd, away - rim, 0.07);
    // A bead hangs where the rim is lowest and rides up with it.
    float fat = 0.08 * sin(3.1416 * smoothstep(0.1, 1.0, rise));
    if (fat > 0.0) bd = smin(bd, length(off - vec2(0.04 * sin(7.0 * uBall), fat - reach)) - fat, 0.06);
  }
  // The soft edge lies inside the outline, so the figure fades out by the line.
  float bodyAlpha = 1.0 - smoothstep(-soft, soft * 0.25, bd);
  // The bust fades out at the bottom. The fade goes as the rim comes up through it, and the rim is its bottom edge from then on.
  float fade = smoothstep(top - 0.45, top - 0.23, p.y);
  bodyAlpha *= mix(fade, 1.0, 1.0 - smoothstep(reach0 - 0.32, reach0 - 0.08, mix(reach0, 0.0, rise))) * (1.0 - smoothstep(0.85, 1.0, rise));
  // The body's colours are pushed along the way the feeling flows and round its middle.
  {
    vec2 middle = vec2(0.0, top - 0.23);
    float twist = uFlow.z * 0.5 * sin(uFlowed.z * 1.7 - 5.0 * length(cp - middle));
    cp += 0.07 * vec2(
      uFlow.x * sin(7.0 * cp.x - 3.0 * uFlowed.x + 3.0 * cp.y) - twist * (cp.y - middle.y),
      uFlow.y * sin(7.0 * cp.y - 3.0 * uFlowed.y + 3.0 * cp.x) + twist * cp.x);
  }
  vec3 bodyColor = bodyColour(cp);
  // The ball's fine spikes, on the body too. The body is flat, so they are
  // drawn flat: a lattice of pale dots across it, and spikes along its outline
  // that stand out square to it. The same waves lift them.
  float fur = uFur * (1.0 - smoothstep(0.0, 0.25, rise));
  if (fur > 0.0 && bd < fur + 2.0 * px) {
    float pitch = uSpike.x * uBallR;
    vec3 round_ = waveAt(p);
    if (needles > 0.0 && bd > -min(soft, 0.0025)) {
      const float e = 0.003;
      vec2 out_ = normalize(vec2(
        bodyDistance(bp + vec2(e, 0.0), capY) - bodyDistance(bp - vec2(e, 0.0), capY),
        bodyDistance(bp + vec2(0.0, e), capY) - bodyDistance(bp - vec2(0.0, e), capY)) + 1e-6);
      float along = dot(bp, vec2(-out_.y, out_.x)) / pitch;
      float nearest_ = floor(along + 0.5);
      float tall = fur * furLift(round_, hash2(vec2(nearest_, floor(bp.y * 9.0) + 40.0)));
      float gap = spikeGap(abs(along - nearest_) * pitch, max(bd, 0.0), tall);
      // A spike only a pixel or two tall reads as a rough edge, so it is left out until it is tall enough to read as a point.
      float spike = needles * (1.0 - smoothstep(0.0, 1.2 * px, gap)) * fade * smoothstep(2.0 * px, 5.0 * px, tall);
      bodyColor = mix(bodyColor, vec3(1.0), 0.6 * spike * clamp(bd / max(fur, 1e-4), 0.0, 1.0));
      bodyAlpha = max(bodyAlpha, spike);
    }
    if (bd < 0.0) {
      vec2 q = bp / pitch;
      float row = floor(q.y / 0.866 + 0.5);
      q.x -= 0.5 * mod(row, 2.0);
      vec2 middle = vec2(floor(q.x + 0.5), row);
      float off = length(vec2(q.x - middle.x, q.y - row * 0.866)) / (0.5 * SPIKE_FILL);
      float lift = furLift(round_, hash2(middle + 23.0));
      bodyColor = mix(bodyColor, vec3(1.0), 0.6 * uShow.x * (fur / max(uFur, 1e-4)) * lift * max(1.0 - off, 0.0) * smoothstep(0.0, -2.0 * pitch, bd));
    }
  }
  return vec4(bodyColor * bodyAlpha, bodyAlpha);
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uUnit * vec2(0.78, 1.0) - vec2(0.0, uLift);
  // A close portrait leans in about its centre. The bust leans in about the neck.
  vec2 root = uFace > 0.5 ? vec2(0.0) : vec2(0.0, uBody.x - 0.13);
  float zoom = uFace > 0.5 ? mix(1.0, uZoom, 0.25) : uZoom;
  p = (p - root) / zoom + root;
  float px = 1.0 / (uUnit * zoom);
  // The fade grows faster than the setting, so its top end is a wide haze. At 0.5 it is 0.0025 units.
  float soft = 0.0025 * pow(2.0 * uSoft, 1.5);
  // The fine spikes along the outline are hard-edged. They thin away as the edge is made softer, or they would fill the fade in.
  float needles = 1.0 - smoothstep(0.0025, 0.012, soft);
  // How far past 0.5 the edge has been softened, 0 to 1.
  float hazy = smoothstep(0.0025, 0.037, soft);

  mat3 turn = turnMatrix(uTurn);
  // Gathering into the ball. The base of the body lifts first and the body
  // runs up into the head. The head swells as it arrives, then rounds off into
  // the ball where it is. The spikes come out last.
  // The jaw fills out once the body has gone in, so the blend into the ball has no point at the bottom.
  gChin = clamp(mix(uChin, 1.0, smoothstep(0.56, 0.76, uBall)), 0.0, 1.0);
  gShape = smoothstep(0.48, 0.9, uBall);
  gSpin = spinMatrix(uSpin);
  gGrow = smoothstep(0.9, 1.0, uBall);
  // Only the bust has a body to gather into the head.
  gSwell = uFace > 0.5 ? 0.0 : 0.23 * uHead.x * smoothstep(0.36, 0.56, uBall) * (1.0 - smoothstep(0.6, 0.88, uBall));
  gSwellAt = uHead.y * mix(-1.07, 0.75, smoothstep(0.36, 0.8, uBall));
  // The eyes shrink to fit the ball's face and sit near its middle.
  float eyeScale = mix(1.0, uBallEye.x, gShape);
  float eyeY = mix(uHead.z + (uEye.y - uHead.z) * uTall, uBallEye.y, gShape);
  vec2 eyeLeft = uGaze + vec2(-uEye.x * uWide.x, eyeY);
  vec2 eyeRight = uGaze + vec2(uEye.x * uWide.x, eyeY);
  gEyeLeft = eyeLeft * eyeScale;
  gEyeRight = eyeRight * eyeScale;
  gEyeClear = (1.1 * max(uEye.z * uEyeForm.x, uEye.w * uEyeForm.y) * uEyeSize + 0.012) * eyeScale;
  vec3 headAt = mix(vec3(uSway + uReach.x, uReach.y, 0.0), vec3(BALL_AT, 0.0), smoothstep(0.0, 0.9, uBall));
  // The ball bobs with its jiggle.
  headAt.y += 0.022 * uWobble * gShape;
  // The head turns about a point low in the skull. The ball turns about its own middle.
  vec3 pivot = vec3(0.0, uHead.z, 0.0) * (1.0 - gShape);

  // In a portrait the camera follows the middle of the turning head.
  if (uFace > 0.5) headAt.xy = (pivot * turn - pivot).xy;
  vec4 body = bodyLayer(p, headAt, pivot, soft, needles, px);
  vec3 paint = body.rgb;
  float bodyAlpha = body.a;
  float alpha = bodyAlpha;

  // The head.
  // Each step is at least STRIDE long, so a ray that skims the head still gets
  // past it within the loop and its closest pass is measured, which is what
  // draws the soft edge.
  const float START = 0.38;
  const float STRIDE = 0.008;
  // The solid head stops this far inside its outline and fades out by the line.
  float EDGE = min(soft * 0.6, 0.004);
  vec3 ro = vec3(p - headAt.xy, START);
  float t = 0.0;
  float nearest = 1.0;
  bool hit = false;
  vec3 local = vec3(0.0);
  vec3 closest = vec3(0.0);
  float headAlpha = 0.0;
  // How much of its own light a spike gives off at this pixel, 0 to 1.
  float lifted = 0.0;
  // How far the pixel is from what grows out of the head, and how far along it.
  vec2 sprout = vec2(1.0, 0.0);
  // The head's size on screen, as one length.
  float headR = sqrt(uHead.x * uHead.y);
  // Nothing of the head reaches a pixel this far from it, so the walk is skipped there.
  float headReach = 1.2 * length(vec2(uHead.x * max(uWide.x, 1.04 * uHead.w), uHead.y * max(uTall, 1.0))) + 0.4 * abs(uHead.z) + uFur + 0.04;
  bool nearHead = dot(ro.xy, ro.xy) < headReach * headReach;
  // What grows out of the head can reach further than the head's own walk is run for.
  if (uBlobs.x > 0.0 && dot(ro.xy, ro.xy) < (headReach + 0.3) * (headReach + 0.3)) {
    sprout = sproutDistance(ro.xy, headAt.xy + vec2(0.0, uLift / zoom), 0.5 * uRes * px);
  }
  if (gShape >= 1.0) {
    // The finished ball, spikes and all.
    vec3 foot;
    vec3 found = ballWalk(gSpin * (turn * ro), gSpin * (turn * vec3(0.0, 0.0, -1.0)), max(EDGE, 1.2 * px), foot);
    headAlpha = found.x;
    hit = found.x >= 1.0;
    // A risen spike glows along its whole length, most at its point.
    lifted = uShow.y * (0.3 * found.z + 0.7 * found.y);
    // Its colour is that of the ball under it, so a spike is made of the same stuff.
    local = foot * gSpin;
  } else if (nearHead) {
    for (int i = 0; i < 160; i++) {
      local = turn * (ro - vec3(0.0, 0.0, t) - pivot) + pivot;
      float d = figureDistance(local) + EDGE;
      if (d < nearest) { nearest = d; closest = local; }
      if (d < 0.0004) { hit = true; break; }
      t += max(d * 0.6, STRIDE);
      if (t > 2.0 * START) break;
    }
    // A long step can land inside the head. Walk back out to the surface.
    if (hit) {
      for (int i = 0; i < 3; i++) {
        t += figureDistance(local) + EDGE;
        local = turn * (ro - vec3(0.0, 0.0, t) - pivot) + pivot;
      }
    }
    // A ray that misses takes its colour from where it passed closest to the head.
    if (!hit) local = closest;
    headAlpha = hit ? 1.0 : 1.0 - smoothstep(0.0, EDGE, nearest);
    // The fine spikes on the head. Seen end on they are pale dots. Past the
    // outline they stand out from the point the ray passed closest to.
    float fur = uFur * (1.0 - smoothstep(0.0, 0.25, uBall));
    if (fur > 0.0 && (hit || nearest < fur + EDGE + 2.0 * px)) {
      vec3 dir = normalize(unstretch(local) + 1e-5);
      vec4 near = spikeNear(dir);
      float across = length(dir - near.xyz) / (0.5 * SPIKE_FILL * uSpike.x);
      vec3 where = waveAt(p);
      float lift = furLift(where, near.w);
      // None over the eyes.
      lift *= hit ? smoothstep(1.0, 1.7, min(length(local.xy - eyeLeft), length(local.xy - eyeRight)) / gEyeClear) : 1.0;
      if (hit) {
        lifted = uShow.x * (fur / max(uFur, 1e-4)) * lift * max(1.0 - across, 0.0);
      } else {
        // Along the outline the spikes are counted round the head's middle, so each one is a clean needle pointing outwards.
        float pitch = uSpike.x * uBallR;
        float round_ = atan(ro.x, ro.y) * headR / pitch;
        float one = floor(round_ + 0.5);
        float above = max(nearest - EDGE, 0.0);
        float tall = fur * furLift(where, hash2(vec2(one, 77.0)));
        float gap = spikeGap(abs(round_ - one) * pitch * length(ro.xy) / headR, above, tall);
        // None where the neck is behind, and none round a sprout.
        float spike = needles * (1.0 - smoothstep(0.0, 1.2 * px, gap)) * (1.0 - bodyAlpha) * smoothstep(2.0 * px, 5.0 * px, tall);
        spike *= smoothstep(0.0, 0.008, sprout.x);
        if (spike > headAlpha) {
          headAlpha = spike;
          lifted = clamp(above / fur, 0.0, 1.0);
        }
      }
    }
  }
  // What grows out of the head lies behind it and over the body. It runs softly into the head's outline.
  float joined = hit ? sprout.x : smin(sprout.x, nearest - EDGE, uBlobs.y + 0.004);
  float edge = max(EDGE, 1.2 * px);
  float sproutAlpha = uBlobs.x * (1.0 - smoothstep(-edge, 0.0, joined));
  // The head's half sizes, for placing colour.
  vec3 headHalf = vec3(uHead.x, uHead.y, 1.16 * uHead.x);
  if (sproutAlpha > 0.0) {
    // One flat tone of the head's colour where it stands, paler towards its tip.
    vec3 at = turn * (vec3(ro.xy, 0.0) - pivot) + pivot;
    vec3 tone = mix(headColour(unstretch(at) / headHalf, 0.0), vec3(1.0), 0.25 * sprout.y);
    paint = tone * sproutAlpha + paint * (1.0 - sproutAlpha);
    alpha = sproutAlpha + alpha * (1.0 - sproutAlpha);
  }
  if (headAlpha > 0.0) {
    // The ball's own frame, which spins. Its colours and eyes ride on it.
    vec3 spun = gSpin * local;
    vec3 share = mix(unstretch(local), spun, gShape) / headHalf;
    // The smooth facing sets the rim and the colour. The bumps are lit separately.
    vec3 normal = normalize(mix(headNormal(local), normalize(local + 1e-5), gShape));
    float facing = clamp((normal * turn).z, 0.0, 1.0);
    float rim = hit ? 1.0 - facing : 1.0;
    // The head hides the body behind it completely, even where its own edge pales.
    float cover = headAlpha;

    // Near a sprout the head keeps its full colour, so the two read as one piece.
    float rooted = uBlobs.x * (1.0 - smoothstep(0.0, 0.03, sprout.x));
    vec3 headColor = headColour(share, rim * (1.0 - rooted));
    // The crown pales towards its outline.
    headAlpha *= 1.0 - 0.45 * (1.0 - rooted) * rim * rim * smoothstep(-0.5, 0.5, share.y);
    // A softer edge fades the whole head out towards its outline, and lets what is behind show through the fade.
    headAlpha *= 1.0 - hazy * (1.0 - rooted) * pow(rim, mix(4.0, 1.3, hazy));
    cover = mix(cover, headAlpha, hazy);

    // No lamp falls on the ball. A spike gives off more of its own light the higher it stands.
    headColor = mix(headColor, vec3(1.0), 0.6 * lifted);
    if (hit && (gSpin * normal).z > 0.0) {
      float aa = 1.5 * px / eyeScale;
      vec2 left = eye(spun.xy / eyeScale - eyeLeft, -1.0, uOpen.x, aa);
      vec2 right = eye(spun.xy / eyeScale - eyeRight, 1.0, uOpen.y, aa);
      float glow = max(left.y, right.y) * uGlow * facing;
      float core = max(left.x, right.x);
      headColor = mix(headColor, vec3(1.0), clamp(glow * 0.75, 0.0, 1.0));
      headColor = mix(headColor, vec3(1.0), core);
      headAlpha = max(headAlpha, core);
    }
    paint = headColor * headAlpha + paint * (1.0 - cover);
    alpha = headAlpha + alpha * (1.0 - cover);
  }

  gl_FragColor = vec4(paint, alpha);
}
`;function On(e,t,o){var n;let a=e.createShader(t);if(!a)throw new Error("Could not create shader");if(e.shaderSource(a,o),e.compileShader(a),!e.getShaderParameter(a,e.COMPILE_STATUS))throw new Error((n=e.getShaderInfoLog(a))!=null?n:"Shader compile failed");return a}function Dn(e){var h;let t=e.createProgram();if(!t)throw new Error("Could not create program");if(e.attachShader(t,On(e,e.VERTEX_SHADER,Bn)),e.attachShader(t,On(e,e.FRAGMENT_SHADER,In)),e.linkProgram(t),!e.getProgramParameter(t,e.LINK_STATUS))throw new Error((h=e.getProgramInfoLog(t))!=null?h:"Program link failed");e.useProgram(t);let o=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,o),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);let a=e.getAttribLocation(t,"aPos");e.enableVertexAttribArray(a),e.vertexAttribPointer(a,2,e.FLOAT,!1,0,0);let n=new Map,s=i=>{var c;return n.has(i)||n.set(i,e.getUniformLocation(t,i)),(c=n.get(i))!=null?c:null},l=new Map;return{set(i,c,r,u,w){let p=s(i);r===void 0?e.uniform1f(p,c):u===void 0?e.uniform2f(p,c,r):w===void 0?e.uniform3f(p,c,r,u):e.uniform4f(p,c,r,u,w)},table(i,c,r,u,w){var p,d;e.activeTexture(e.TEXTURE0+c),l.has(c)||(l.set(c,e.createTexture()),e.bindTexture(e.TEXTURE_2D,(p=l.get(c))!=null?p:null),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.uniform1i(s(i),c)),e.bindTexture(e.TEXTURE_2D,(d=l.get(c))!=null?d:null),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,r,u,0,e.RGBA,e.UNSIGNED_BYTE,w)},setList(i,c,r){let u=s(i);c===2?e.uniform2fv(u,r):c===3?e.uniform3fv(u,r):e.uniform4fv(u,r)}}}var ce=(e,t,o)=>Math.min(o,Math.max(t,e)),ei=1/120;function fo({width:e,height:t}){return Math.min(t*Bt.height,e*Bt.width)}function Hn(e,t){return{x:e.width/2,y:e.height/2-t*fo(e)}}function Cn(e,t,o){if(!e)return null;let a=Hn(t,o),n=Math.max(1,t.width,t.height)/2;return{x:ce((e.x-a.x)/n,-1,1),y:ce((a.y-e.y)/n,-1,1)}}function Wn(e,t,o){let a=Hn(t,o),n=e.x-a.x,s=a.y-e.y,l=Math.max(t.width/2,t.height/2,Math.abs(n),Math.abs(s),1);return{x:n/l,y:s/l}}function ze(e,t,o,a){return t+(e-t)*Math.exp(-o*a)}function Nn(e,t,o,{hz:a,damping:n},s,l){let h=2*Math.PI*a*s,i=t+(h*h*(o-e)-2*n*h*t)*l;return[e+i*l,i]}function uo(e,t,o,a,n,s){[e.x,t.x]=Nn(e.x,t.x,o.x,a,n,s),[e.y,t.y]=Nn(e.y,t.y,o.y,a,n,s)}function po(){return{seen:null,drift:{x:0,y:0},interest:0,focus:{x:0,y:0},head:{x:0,y:0},headSpeed:{x:0,y:0},gaze:{x:0,y:0},gazeSpeed:{x:0,y:0},body:{x:0,y:0},bodySpeed:{x:0,y:0},tilt:0,openLeft:1,openRight:1}}function ti(e,t,o,a,n,s,l){let h=t&&e.seen?{x:(t.x-e.seen.x)/s,y:(t.y-e.seen.y)/s}:{x:0,y:0};e.drift.x=ze(e.drift.x,h.x,s,18),e.drift.y=ze(e.drift.y,h.y,s,18),e.seen=t?{...t}:null;let i=Math.min(Math.hypot(e.drift.x,e.drift.y),3),c=t||l?o.rest:0;e.interest+=(o.notice*i*(1-e.interest)-o.bore*(e.interest-c))*s,e.interest=ce(e.interest,0,1);let r=ce(e.interest/.3,0,1),u=l!=null?l:t?{x:(t.x+e.drift.x*o.lead)*r,y:(t.y+e.drift.y*o.lead)*r}:{x:0,y:0},w=o.focusRate*n*(l?2:.2+e.interest);e.focus.x=ze(e.focus.x,ce(u.x,-1.2,1.2),s,w),e.focus.y=ze(e.focus.y,ce(u.y,-1.2,1.2),s,w),uo(e.head,e.headSpeed,{x:e.focus.x*o.head.gain,y:e.focus.y*o.head.gain},o.head,n,s),uo(e.body,e.bodySpeed,{x:e.focus.x*o.body.gain,y:e.focus.y*o.body.gain},o.body,n,s);let p={x:ce((e.focus.x-e.head.x)*2.2,-1,1),y:ce((e.focus.y-e.head.y)*2.2,-1,1)};uo(e.gaze,e.gazeSpeed,p,o.eyes,n,s),e.tilt=ze(e.tilt,o.tilt*e.interest*ce(e.focus.x*3,-1,1),s,3*n),e.openLeft=ze(e.openLeft,a[0],s,a[0]<e.openLeft?qe.shut:qe.open),e.openRight=ze(e.openRight,a[1],s,a[1]<e.openRight?qe.shut:qe.open)}function qn(e,t,o,a,n,s,l=null){if(s<=0)return;let h=Math.max(1,Math.ceil(s/ei));for(let i=0;i<h;i++)ti(e,l?null:t,o,a,n,s/h,l)}function kt(e,t,o=Math.random){return{next:e+t[0]+o()*(t[1]-t[0]),until:0}}function $n(e,t,o){e.until=t+It,e.next=Math.max(e.next,t+o[0])}function Yn(e,t,o,a=Math.random){return e.next-t>o[1]&&(e.next=kt(t,o,a).next),t>=e.next&&(e.until=t+It,e.next=kt(t,o,a).next),t<e.until}var mo={notice:9,bore:.9,rest:.45,lead:.07,focusRate:22,eyes:{hz:5,damping:.95},head:{hz:2.4,damping:.9,gain:1},body:{hz:1.3,damping:.95,gain:.45},tilt:.1,blinkGap:[1.4,3.6],leanIn:.35};var oi=(e,t)=>e.pleasure===t.pleasure&&e.arousal===t.arousal&&e.dominance===t.dominance,Un=e=>e*e*(3-2*e),wo=e=>Math.min(1,Math.max(0,e));function ai(e,t,o,a){var l;if(!(e!=null&&e.isConnected)||((l=e.checkVisibility)==null?void 0:l.call(e,{checkVisibilityCSS:!0,checkOpacity:!0}))===!1)return null;let n=e.getBoundingClientRect(),s=t.getBoundingClientRect();return!n.width||!n.height||!s.width||!s.height?null:Wn({x:(n.left+n.width/2-s.left)*o.width/s.width,y:(n.top+n.height/2-s.top)*o.height/s.height},o,a)}function Gn(e,t){if(t==null)return e;let o=Date.now()-t;if(o<=0)return e;let a=1-.92*Un(wo(o/2e3));return{...e,bounce:e.bounce*a,tremble:e.tremble*a,dart:e.dart*a}}function Xn(e,t,o={}){var Ao,To,Eo;let a=e.getContext("webgl",{antialias:!1,premultipliedAlpha:!0});if(!a)throw new Error("visi: WebGL is not available");let n=Dn(a),s=rn(t),l=(Ao=s==null?void 0:s.followPointer)!=null?Ao:!0,h=(To=s==null?void 0:s.feelings)!=null?To:fe;if(h.calm.ramp.length!==Ie*3||h.calm.body.length!==Oe*3)throw new Error("visi: a feeling's colours do not match the shader");a.clearColor(0,0,0,0);let i=o,c=null,r=L=>{let q=e.getBoundingClientRect();c={x:L.clientX-q.left,y:L.clientY-q.top}},u=()=>{c=null},w=L=>{L.pointerType!=="mouse"&&(c=null)};window.addEventListener("pointermove",r),window.addEventListener("pointerdown",r),window.addEventListener("pointerup",w),document.documentElement.addEventListener("pointerleave",u),window.addEventListener("blur",u);let p=ba(),d=[],y=[],g=s==null?void 0:s.live.turn,v=()=>{g!==(s==null?void 0:s.live.turn)&&(g=s==null?void 0:s.live.turn,d.length=0,y.length=0,ut(p))},m=L=>{v(),d.push(L)};s==null||s.live.asked.add(m);let f={head:t.state.head,body:t.state.body},M=Kt(h,ie[f.head].feelings),b=to(f),S=b,T=b,z=1,N=new Uint8Array(512*3*4),F=oo(b,N);n.table("uOutline",0,F.width,F.height,F.bytes);let k=(Eo=t.state.feeling)!=null?Eo:t.state.restingMood,H=mt(k,$e(fe.calm),M),J=$e(Gn(H,s==null?void 0:s.live.settleAt)),ge={...dt[t.state.activity]},A=$e(H),R=$e(A),be=0,xe=0,C=[],ae=[],re=new Array(Oe*4).fill(0),go={x:0,y:0,swirl:0},He=Pa(),ue={x:0,y:0,swirl:0},bo=En(),xo=new Array(he*4).fill(0),vo=new Array(he*2).fill(0),I=po(),le=dn(),Mo=kt(0,mo.blinkGap),At=0,ko=0,U=0,Kn=L=>{var Xo,jo,Ko,Vo,Jo;let q=t.state,ne=(Xo=i.still)!=null?Xo:!1,Ke=i.target,Tt=i.framing==="face",j={...ea,...i.params};v();let zo=q.activity==="speaking",Lo=q.form==="figure"&&le.amount<.02;if(ne)Ra(p),y.length=0;else{if(!Lo)ut(p),y.length=0;else if(zo||q.activity==="listening"){Sa(p,y,k,L);for(let W of d){let tt=W.which==="any"?xa(p):W.which;ka(p,y,tt,k,W.lead,W.options)}}za(p,zo&&Lo?s?s.live.voice:null:0,ct(k).size),$t(p,L)}d.length=0;let Ro=Yt(p),Po=L*(1-Ro);ne||(U+=Po);let Le={width:e.clientWidth,height:e.clientHeight},Et=Math.min(window.devicePixelRatio||1,2),Ve=Math.round(Le.width*Et),Je=Math.round(Le.height*Et);(e.width!==Ve||e.height!==Je)&&(e.width=Ve,e.height=Je,a.viewport(0,0,Ve,Je)),(q.head!==f.head||q.body!==f.body)&&(f={head:q.head,body:q.body},S=b,T=to(f),z=0,M=Kt(h,ie[f.head].feelings),mt(k,H,M)),z<1&&(z=ne?1:Math.min(1,z+L/ca),b=z>=1?T:en(S,T,Un(z)),F=oo(b,N),n.table("uOutline",0,F.width,F.height,F.bytes));let Re=mo,Fo=Ke&&"current"in Ke,_o=Tt?0:Jt,ve=Fo?ai(Ke.current,e,Le,_o):Ke;if(ne||ve&&!Fo){if(I=po(),ve&&Number.isFinite(ve.x)&&Number.isFinite(ve.y)){let _=Math.min(1,Math.max(-1,ve.x)),W=Math.min(1,Math.max(-1,ve.y));I.focus={x:_,y:W},I.head={x:_,y:W},I.body={x:_*Re.body.gain,y:W*Re.body.gain}}}else{Ea(p)&&$n(Mo,U,Re.blinkGap);let W=Yn(Mo,U,Re.blinkGap)?[0,0]:[1,1];qn(I,l?Cn(c,Le,_o):null,Re,W,la,L,ve)}let Bo=b.turn*Math.PI/180,Io=Ba(p,I.head.x),Vn=Io*Bo,Oo=(jo=s==null?void 0:s.live.over)!=null?jo:Y.over,Ce=(Ko=q.feeling)!=null?Ko:q.restingMood;if(!oi(Ce,k)){let _=Math.hypot(Ce.pleasure-k.pleasure,Ce.arousal-k.arousal,Ce.dominance-k.dominance);k=Ce,mt(k,H,M),ne||(xe+=at.kick*H.pop*Math.min(1,_/ia)*Math.min(1,ra/Oo))}let Do=dt[q.activity],No=Gn(H,s==null?void 0:s.live.settleAt);if(ne)ma(J,No),wa(ge,Do),be=0,xe=0;else{pa(J,No,L,Oo),Ct(ge,Do,L,Y.over);let _=2*Math.PI*at.hz,W=Math.max(1,Math.ceil(L*120));for(let tt=0;tt<W;tt++)xe+=(-_*_*be-2*at.damping*_*xe)*(L/W),be+=xe*(L/W)}Ca(J,ge,A),ne||yn(go,A,j.flow,p,Po),Oa(A,p,R),Fa(p,He),gn(go,He,ue);let zt=A.bounce*Math.abs(Math.sin(U*5.2)),Jn=A.tremble*Math.sin(U*41)*(.6+.4*Math.sin(U*7.3)),Ho=A.dart*Math.tanh(5*Math.sin(U*2.3))*(.75+.25*Math.sin(U*.9)),Co=Math.exp(.16*be+.05*zt);n.set("uRes",Ve,Je),n.set("uRange",F.headRange,F.bodyRange),n.set("uHead",b.wide,b.half,b.pivot,b.depth),n.set("uDrift",b.drift*b.wide),n.set("uBody",b.top,b.base,b.neck,b.widest);let Wo=[Vn,I.head.y*Bo*.6-R.nod,I.tilt+R.roll];n.set("uTurn",...Wo),n.set("uOpen",I.openLeft,I.openRight);let qo=(I.gaze.x+R.gazeX+Ho)*Ot.x*b.wide,Zn=(I.gaze.y+R.gazeY+.3*Ho)*Ot.y*b.half;n.set("uGaze",qo,Zn),n.set("uSway",I.body.x*na+Ia(p)),n.set("uReach",Io*Dt.x+.0035*Jn,I.head.y*Dt.y+R.lift+.016*zt+.02*be),n.set("uZoom",1+sa*Re.leanIn*I.interest+R.lean);let Z=b.eyes,Qn=R.eyeSize*R.eyeWide*(1+Math.max(R.uneven,0));n.set("uEye",Z.x,Z.y,Z.halfWide,Z.halfTall),n.set("uPill",Z.pill),n.set("uEyeSize",R.eyeSize*Math.min(1,an(b,Math.abs(qo))/Math.max(Qn,.001))),n.set("uEyeForm",R.eyeWide,R.eyeTall,(Z.swing*R.eyeTilt-Z.tilt)*Math.PI/180,R.uneven),n.set("uLids",R.lidTop,R.lidTopLean,R.lidBottom,R.lidBottomLean);let We=wo(q.spikiness),$o=Math.min(1,We/oa);n.set("uFur",ha*j.fur*A.fur*We*He.fur),n.set("uShow",$o,$o),n.set("uRag",A.furRag);let Lt=A.headWide/Math.sqrt(Co),Rt=A.headTall*Co;n.set("uWide",Lt,A.shoulders),n.set("uChin",wo((j.chin+A.chin-_t)/(1-_t))),n.set("uTall",Rt),n.set("uSag",R.sag-.012*zt),n.set("uFlowed",ue.x,ue.y,ue.swirl);let Yo=Math.hypot(A.flowX,A.flowY)||1;n.set("uFlow",A.flowX/Yo,A.flowY/Yo,A.swirl),n.setList("uRamp",3,Wt(A.ramp,U,Fe.swing,C,A.hue)),n.setList("uPatchColor",3,Wt(A.body,U+40,Fe.swing,ae,A.hue));let es=Math.sqrt(Math.min(1.2,b.widest/aa));for(let _=0;_<ke.length;_++){let W=ke[_];re[_*4]=W.x*b.widest+Fe.wander*Math.sin(ue.x*1.3+ue.swirl*.8+_*2.1),re[_*4+1]=b.top-W.depth+Fe.wander*Math.sin(ue.y*1.3+ue.swirl*.8+_*1.7+1.57),re[_*4+2]=W.radius*es}n.setList("uPatch",4,re),n.set("uSlide",Fe.slide),n.set("uGlow",j.glow*A.glow),n.set("uSoft",j.soft),n.set("uBreath",Math.sin(U*1.3));let ts=Math.hypot(I.headSpeed.x,I.headSpeed.y),Ze=bn(A,j.waveLength,j.spikeSize),Go=Ze.length;wn(le,q.form==="ball",null,ne,I.interest,ts,A.furPace*(1-Ro),Go,A.furUp,A.furOften,L,j.spins>0?1/j.spins:0,Ze.rag,Ze.gap),ne||xn(p,le,A,Ze,L);let de=E.radius*j.ballSize,[Qe,et]=le.waves;n.set("uBall",le.amount),Fn(bo,H,U,b,Lt,Rt,Math.min(1,We/ot),ne,L);let Pt=Math.min(1,Math.max(0,le.amount/.3)),Uo=_n(bo,b,Wo,Lt,Rt,1-Pt*Pt*(3-2*Pt),xo,vo),Pe=Tt?vn(Le,b,{amount:le.amount,radius:de,feel:A,spikiness:We}):null;n.set("uFace",Tt?1:0),n.set("uUnit",((Vo=Pe==null?void 0:Pe.unit)!=null?Vo:fo(Le))*Et),n.set("uLift",(Jo=Pe==null?void 0:Pe.lift)!=null?Jo:Jt),n.setList("uBlob",4,xo),n.setList("uBlobFat",2,vo),n.set("uBlobs",Uo<0?0:1,.003+.02*Math.max(Uo,0)),n.set("uSpin",le.turned*j.spins*2*Math.PI),n.set("uBallR",de);let Ft=Math.min(1,E.eyeReach*de/(Z.x+Z.halfWide),E.eyeReach*de/(E.eyeRise*de+Z.halfTall)),os=Math.min(E.eyeRise*de,Math.max(-E.eyeRise*de,Z.y*Ft));n.set("uBallEye",Ft,os/Ft),n.set("uWobble",le.wobble),n.set("uClock",U),n.set("uWaveA",Qe.x,Qe.y,Qe.z,ro(Qe,He)),n.set("uWaveB",et.x,et.y,et.z,ro(et,He)),n.set("uSpike",E.spikeGap*j.spikeSize*A.furFine,de*E.spikeHeight*We*(.8+.2*I.interest)*(.6+.4*Math.min(A.fur,1.5)),Go),a.clear(a.COLOR_BUFFER_BIT),a.drawArrays(a.TRIANGLES,0,3)},So=L=>{let q=Math.min((L-(ko||L))/1e3,.1);ko=L,Kn(q),At=requestAnimationFrame(So)};return At=requestAnimationFrame(So),{update(L){i=L},destroy(){cancelAnimationFrame(At),s==null||s.live.asked.delete(m),window.removeEventListener("pointermove",r),window.removeEventListener("pointerdown",r),window.removeEventListener("pointerup",w),document.documentElement.removeEventListener("pointerleave",u),window.removeEventListener("blur",u)}}}var ni={calm:"at rest",warm:"fond or friendly",curious:"interested and wanting to know more",unsure:"doubtful or hesitant",delighted:"very pleased",startled:"caught by a sudden surprise",angry:"cross or frustrated",deflated:"let down or sorry",docile:"meek and willing",disdainful:"cool and unimpressed",neutral:"plain, with no feeling in particular"},si={"up-nod":"a lift of the head, bright or asking","hard-nod":"a firm nod on the word that matters most","soft-nod":"a gentle nod, agreeing or thoughtful","small-beat":"a small nod on a lesser stress","eye-lead":"the eyes drop and the head follows, a new thought","body-lift":"a breath in before an excited word",reverse:"a lean to one side, a change of mind",gap:"a short stop before the most important word",hold:"stillness after a line that matters",take:"a start of surprise",shake:"a shake of the head, no or not at all",tilt:"a tilt of the head, a question, doubt or fondness","look-away":"a look away while thinking",glance:"a glance to one side, this one or that one","lean-in":"a lean towards the user, interest or care"},yo={pleasure:"How pleasant the feeling is, from -1 (unhappy) to 1 (happy).",arousal:"How stirred up it is, from -1 (still and slow) to 1 (alert and excited).",dominance:"How in command it is, from -1 (yielding, overwhelmed) to 1 (sure, in control)."},ii=["pleasure","arousal","dominance"],St={least:.3,most:60};function jn(e){let t=O.map(h=>`${h} (${ni[h]}) at ${te[h].pleasure}, ${te[h].arousal}, ${te[h].dominance}`).join("; "),o='"pleasure", "arousal" and "dominance" must each be a number from -1 to 1.',a=[...se],n=`While listening, choose from ${lt.join(", ")}.`,s=a.map(h=>`${h} (${si[h]})`).join(", "),l=h=>a.includes(h);return{name:"express",description:`Shows how you feel on your face in the interface, and a gesture with it if you give one. The user sees it at once. Call it when your feeling changes. Keep writing your reply as usual. You give the feeling as three numbers, each from -1 to 1: pleasure, arousal and dominance, in that order. These feelings sit at these points, and a point between them shows a blend: ${t}.`,schema:{type:"object",properties:{pleasure:{type:"number",description:yo.pleasure},arousal:{type:"number",description:yo.arousal},dominance:{type:"number",description:yo.dominance},hold:{type:"number",description:`Seconds to show it before the face returns to its resting mood, from ${St.least} to ${St.most}. Leave it out to keep the feeling until the next call.`},gesture:{type:"string",enum:a,description:`One small movement made now. While speaking, choose any gesture. ${n} Leave it out in other activities, in ball form or for no gesture. The gestures are ${s}.`}},required:["pleasure","arousal","dominance"],additionalProperties:!1},run(h){let i=h;if(typeof i=="string")try{i=JSON.parse(i)}catch{i=null}let c=i&&typeof i=="object"?i:{},r=ii.map(v=>typeof c[v]=="string"&&c[v].trim()!==""?Number(c[v]):c[v]);if(!r.every(v=>typeof v=="number"&&Number.isFinite(v)))return`No feeling was shown. ${o}`;let u=jt({pleasure:r[0],arousal:r[1],dominance:r[2]}),w=typeof c.hold=="string"?Number(c.hold):c.hold,p=typeof w=="number"&&Number.isFinite(w)?Math.min(St.most,Math.max(St.least,w)):void 0;try{e.feel(u,p===void 0?void 0:{hold:p})}catch{return"No feeling was shown. The face could not be changed."}let d=`pleasure ${u.pleasure}, arousal ${u.arousal}, dominance ${u.dominance}, nearest to ${Ya(u)}`,y=p===void 0?`Showing ${d}.`:`Showing ${d}, for ${p} seconds.`;if(c.gesture===void 0||c.gesture===null||c.gesture==="")return y;let g=typeof c.gesture=="string"?c.gesture.trim().toLowerCase().replace(/[\s_]+/g,"-"):c.gesture;if(!l(g)){let v=e.state.activity==="listening"?lt:a;return`${y} No gesture was made. "gesture" must be one of ${v.join(", ")}.`}if(e.state.form!=="figure")return`${y} No gesture was made. The ball cannot gesture.`;if(!ht(e.state.activity,g)){let v=e.state.activity==="listening"?n:"Gestures show only while speaking or listening.";return`${y} No gesture was made. ${v}`}try{e.accent(g)}catch{return`${y} No gesture was made.`}return`${y} Made the gesture ${g}.`}}}window.PitayasVisi={createVisi:hn,mount:Xn,expressTool:jn,FEELING_NAMES:O,ACCENT_NAMES:se,FIGURE_NAMES:Zt,FIGURES:oe,PAIRS:Za,allowed:Be,HEAD_NAMES:wt,BODY_NAMES:yt,ACTIVITY_NAMES:Ue,version:"0.2.0"};})();
