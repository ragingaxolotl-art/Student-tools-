import * as T from 'three';
export function createSimpleBird(gradientMap){
  const root=new T.Group(),body=new T.Group(),wings=new T.Group();root.add(body,wings);
  const materials=[],wingPivots=[];
  function material(color){const m=new T.MeshToonMaterial({color,gradientMap,side:T.DoubleSide});materials.push(m);return m}
  const red=material('#f24c57'),yellow=material('#ffd459'),cream=material('#fff7dc'),black=material('#172234'),wingMat=material('#ff9770');
  function add(geometry,mat,parent,position=[0,0,0],scale=[1,1,1]){const m=new T.Mesh(geometry,mat);m.position.set(...position);m.scale.set(...scale);parent.add(m);return m}
  add(new T.SphereGeometry(1,24,16),red,body,[0,0,0],[1.03,.88,.66]).name='Round body';
  const beak=add(new T.ConeGeometry(.29,.65,4),yellow,body,[1.2,.02,0]);beak.rotation.z=-Math.PI/2;
  for(const sign of [-1,1]){add(new T.SphereGeometry(1,16,12),cream,body,[.57,.33,sign*.54],[.18,.22,.085]);add(new T.SphereGeometry(1,12,8),black,body,[.63,.34,sign*.61],[.075,.115,.035]);
    const pivot=new T.Group();pivot.position.set(-.06,0,sign*.60);wings.add(pivot);wingPivots.push({pivot,sign});
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([-.58,0,0,.40,0,0,-.47,0,sign*1.35],3));geo.setIndex(sign===1?[0,2,1]:[0,1,2]);geo.computeVertexNormals();add(geo,wingMat,pivot).name='Triangular wing';
    const edges=new T.LineLoop(new T.BufferGeometry().setFromPoints([new T.Vector3(-.58,0,0),new T.Vector3(.40,0,0),new T.Vector3(-.47,0,sign*1.35)]),new T.LineBasicMaterial({color:'#713a42'}));pivot.add(edges);
    const hinge=add(new T.SphereGeometry(.075,12,8),yellow,pivot);hinge.name='Wing joint';
  }
  const tail=add(new T.ConeGeometry(.30,.60,3),red,body,[-1.06,-.10,0]);tail.rotation.z=Math.PI/2;tail.scale.z=.45;
  return {root,body,wings,materials,setAngle(degrees){for(const {pivot,sign} of wingPivots)pivot.rotation.x=-sign*T.MathUtils.degToRad(degrees)}};
}
