/* Stand-in for Three.js so game LOGIC can be tested without WebGL. It draws nothing. */
(()=>{const any=()=>{const store={};const p=new Proxy(function(){},{get(_,k){if(k===Symbol.toPrimitive)return()=>0;if(k===Symbol.iterator)return function*(){};if(k==='then')return undefined;return k in store?store[k]:(store[k]=any())},set(_,k,v){store[k]=v;return true},apply:()=>p,construct:()=>any()});return p};
class V{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}set(x,y,z){this.x=x;this.y=y;this.z=z;return this}setScalar(s){return this.set(s,s,s)}copy(v){return this.set(v.x,v.y,v.z)}lerp(v,t){return this.set(this.x+(v.x-this.x)*t,this.y+(v.y-this.y)*t,this.z+(v.z-this.z)*t)}}
class O{constructor(g,m){this.geometry=g;this.material=m;this.children=[];this.position=new V;this.rotation=new V;this.scale=new V(1,1,1);this.visible=true;this.userData={};this.shadow=any();}
 add(...c){for(const o of c){o.parent=this;this.children.push(o)}return this}remove(o){this.children=this.children.filter(c=>c!==o)}clear(){this.children=[]}traverse(f){f(this);this.children.forEach(c=>c.traverse&&c.traverse(f))}
 lookAt(){}updateProjectionMatrix(){}updateMatrix(){}setMatrixAt(){}setColorAt(){}}
class Light extends O{constructor(){super();this.target=new O;this.color=any()}}
class Sprite extends O{constructor(m){super(undefined,m||any())}}
const real={Vector3:V,Object3D:O,Group:O,Scene:O,Mesh:O,Sprite,InstancedMesh:O,LineSegments:O,Points:O,PerspectiveCamera:O,DirectionalLight:Light,HemisphereLight:Light,AmbientLight:O};
window.THREE=new Proxy(real,{get:(t,k)=>t[k]||(t[k]=any())});})();
