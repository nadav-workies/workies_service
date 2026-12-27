// Schematic seating plans, seen from above. Returns SVG markup built only from the constants below.
export const plan=k=>{let s='';const c=(x,y)=>s+=`<circle cx="${x}" cy="${y}" r="3.6" fill="#7960C5"/>`,t=(x,y,w,h)=>s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#2D204E"/>`;
 const ring=(x,y,r,n)=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" fill="#2D204E"/>`;for(let i=0;i<n;i++)c(x+(r+6)*Math.cos(i*6.283/n),y+(r+6)*Math.sin(i*6.283/n))};
 const board=n=>{const side=Math.floor((n-1)/2),w=side*13+4,x=(140-w)/2;t(x,42,w,20);for(let i=0;i<side;i++){c(x+8.5+i*13,35);c(x+8.5+i*13,69)}if(n-2*side>0)c(x+w+7,52);if(n-2*side>1)c(x-7,52)};
 if(k!='sofa'&&k!='r5')s+='<rect x="45" y="5" width="50" height="4" rx="2" fill="#F3C829"/>';
 if(k=='round')[[30,34],[70,48],[110,34],[42,76],[98,76]].forEach(p=>ring(p[0],p[1],8,5));
 if(k=='rows')for(let r=0;r<5;r++)for(let i=0;i<9;i++)c(26+i*11,26+r*14);
 if(k=='uc'){for(let i=0;i<6;i++){c(30,24+i*11);c(110,24+i*11)}for(let i=1;i<7;i++)c(30+i*11.4,86)}
 if(k=='ut'){t(34,22,10,52);t(96,22,10,52);t(34,74,72,10);for(let i=0;i<5;i++){c(27,27+i*11);c(113,27+i*11)}for(let i=0;i<6;i++)c(42+i*11.2,91)}
 if(k=='class')for(let r=0;r<3;r++)[22,78].forEach(x=>{t(x,22+r*25,40,8);for(let i=0;i<4;i++)c(x+5+i*10,37+r*25)});
 if(k=='groups')[[28,24],[84,24],[28,64],[84,64]].forEach(([x,y])=>{t(x,y,28,14);for(let i=0;i<3;i++){c(x+4+i*10,y-6);c(x+4+i*10,y+20)}});
 if(k=='ur')[[24,26],[24,51],[34,78],[70,82],[106,78],[116,51],[116,26]].forEach(p=>ring(p[0],p[1],6,5));
 if(k[0]=='b')board(+k.slice(1));
 if(k=='r5')ring(70,50,17,5);
 if(k=='sofa'){s+='<rect x="96" y="14" width="22" height="74" rx="6" fill="#2D204E"/><rect x="30" y="18" width="24" height="24" rx="6" fill="#2D204E"/><rect x="30" y="58" width="24" height="24" rx="6" fill="#2D204E"/><rect x="66" y="42" width="16" height="16" rx="8" fill="#F3C829"/><rect x="52" y="4" width="36" height="4" rx="2" fill="#F3C829"/>';[26,51,76].forEach(y=>s+=`<circle cx="104" cy="${y}" r="3.6" fill="#E9E2FB"/>`);[30,70].forEach(y=>s+=`<circle cx="44" cy="${y}" r="3.6" fill="#E9E2FB"/>`)}
 return `<svg viewBox="0 0 140 100" aria-hidden="true">${s}</svg>`};

export default plan;
